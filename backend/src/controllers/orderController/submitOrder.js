import Order from "../../model/orderSchema.js";
import Product from "../../model/productSchema.js";
import { generateOrderId } from "../../utility/constraint.js";
import sendOrderConfirmationEmail from "../../services/sendOrderConfirmationEmail.js";
import { isValidObjectId } from "../../utility/validation.js";

const VALID_PAYMENT_METHODS = [
  "cod",
  "creditcard",
  "debitcard",
  "netBanking",
  "upi",
  "payPal",
];

const sanitizeString = (value) =>
  typeof value === "string" ? value.trim() : "";

const submitOrder = async (req, res) => {
  const decrementedItems = [];
  const createdOrderIds = [];

  const rollbackChanges = async () => {
    await Promise.allSettled(
      decrementedItems.map(async ({ productId, quantity }) => {
        const restored = await Product.findByIdAndUpdate(
          productId,
          { $inc: { stock: quantity } },
          { new: true }
        );
        if (restored && restored.stock > 0 && !restored.inStock) {
          restored.inStock = true;
          await restored.save();
        }
      })
    );
    if (createdOrderIds.length > 0) {
      await Order.deleteMany({ _id: { $in: createdOrderIds } }).catch(() => {});
    }
  };

  try {
    const activeUser = req.user;
    const { cartProduct, shippingAddress, paymentData, fromCart } = req.body || {};

    if (!activeUser) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }

    if (!Array.isArray(cartProduct) || cartProduct.length === 0) {
      return res
        .status(400)
        .json({ success: false, message: "Cart products are required." });
    }

    if (!shippingAddress || typeof shippingAddress !== "object") {
      return res
        .status(400)
        .json({ success: false, message: "Shipping address is required." });
    }

    const normalizedAddress = {
      customerName:
        sanitizeString(shippingAddress.customerName) ||
        sanitizeString(activeUser.name),
      customerPhoneNumber:
        sanitizeString(shippingAddress.customerPhoneNumber) ||
        sanitizeString(activeUser.phoneNumber),
      addressLine1: sanitizeString(shippingAddress.addressLine1),
      addressLine2:
        sanitizeString(shippingAddress.addressLine2) ||
        sanitizeString(shippingAddress.adressLine2),
      state: sanitizeString(shippingAddress.state),
      city: sanitizeString(shippingAddress.city),
      pinCode: sanitizeString(shippingAddress.pinCode),
      country: sanitizeString(shippingAddress.country),
    };

    if (
      !normalizedAddress.addressLine1 ||
      !normalizedAddress.state ||
      !normalizedAddress.city ||
      !normalizedAddress.pinCode ||
      !normalizedAddress.country
    ) {
      return res.status(400).json({
        success: false,
        message: "Complete shipping address is required.",
      });
    }

    if (
      !paymentData ||
      typeof paymentData !== "object" ||
      !VALID_PAYMENT_METHODS.includes(paymentData.methodName)
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid payment method is required.",
      });
    }

    const { methodName, methodDetail } = paymentData;

    // Validate all requested items and atomically decrement stock using authoritative DB pricing
    const resolvedItems = [];
    for (const item of cartProduct) {
      const productId = (item?.productId || item?.id || item?._id)?.toString();
      const quantity = Number(item?.quantity);

      if (!isValidObjectId(productId) || !Number.isInteger(quantity) || quantity < 1) {
        await rollbackChanges();
        return res.status(400).json({
          success: false,
          message: "Invalid product or quantity in order.",
        });
      }

      const existingProduct = await Product.findOne({
        _id: productId,
        isHide: { $ne: true },
      });

      if (!existingProduct) {
        await rollbackChanges();
        return res.status(404).json({
          success: false,
          message: "One or more ordered products are unavailable.",
        });
      }

      const updatedProduct = await Product.findOneAndUpdate(
        {
          _id: productId,
          isHide: { $ne: true },
          stock: { $gte: quantity },
        },
        { $inc: { stock: -quantity } },
        { new: true }
      );

      if (!updatedProduct) {
        await rollbackChanges();
        return res.status(400).json({
          success: false,
          message: `Insufficient stock for "${existingProduct.name}".`,
        });
      }

      decrementedItems.push({ productId, quantity });

      if (updatedProduct.stock <= 0 && updatedProduct.inStock !== false) {
        updatedProduct.inStock = false;
        await updatedProduct.save();
      }

      const authoritativeSelling = Number(
        updatedProduct.sellingPrice ?? updatedProduct.price ?? updatedProduct.mrpPrice ?? 0
      );
      const authoritativeMrp = Number(
        updatedProduct.mrpPrice ?? authoritativeSelling
      );

      resolvedItems.push({
        productId: updatedProduct._id,
        productName: updatedProduct.name,
        price: authoritativeSelling,
        mrpPrice: authoritativeMrp,
        sellingPrice: authoritativeSelling,
        sellerId: updatedProduct.sellerId || null,
        quantity,
      });
    }

    const groupedBySeller = resolvedItems.reduce((acc, item) => {
      const key = item.sellerId ? item.sellerId.toString() : "no-seller";
      if (!acc[key]) acc[key] = [];
      acc[key].push(item);
      return acc;
    }, {});

    const orderDate = new Date();
    const orderIds = [];
    const savedOrders = [];

    for (const sellerKey of Object.keys(groupedBySeller)) {
      const sellerItems = groupedBySeller[sellerKey];
      const totalMrpPrice = sellerItems.reduce(
        (total, p) => total + p.mrpPrice * p.quantity,
        0
      );
      const totalSellingPrice = sellerItems.reduce(
        (total, p) => total + p.sellingPrice * p.quantity,
        0
      );
      const totalDiscount = Math.max(0, totalMrpPrice - totalSellingPrice);
      const shippingCharges =
        totalSellingPrice < 1000 ? Math.round(totalSellingPrice * 0.1) : 0;

      const order = new Order({
        orderId: generateOrderId(orderDate),
        customerId: activeUser._id,
        orderItems: sellerItems.map(({ sellerId: _s, ...orderItem }) => orderItem),
        shippingAddress: normalizedAddress,
        paymentMethod: methodName,
        paymentStatus: "pending",
        paymentMethodDetail:
          methodDetail && typeof methodDetail === "object"
            ? {
                ...(methodDetail.upiId ? { upiId: String(methodDetail.upiId) } : {}),
                ...(methodDetail.cardNumber
                  ? { last4: String(methodDetail.cardNumber).slice(-4) }
                  : {}),
              }
            : {},
        orderDate,
        ...(sellerKey !== "no-seller" ? { sellerId: sellerKey } : {}),
        totalMrpPrice,
        totalSellingPrice,
        totalDiscount,
        shippingCharge: shippingCharges,
        grandTotal: totalSellingPrice + shippingCharges,
      });

      await order.save();
      createdOrderIds.push(order._id);
      orderIds.push(order.orderId);
      savedOrders.push(order);
    }

    if (orderIds.length === 0) {
      await rollbackChanges();
      return res
        .status(400)
        .json({ success: false, message: "Failed to submit order" });
    }

    const isDefaultSaved = Boolean(shippingAddress.isDefaultShippingAddress);
    if (isDefaultSaved) {
      activeUser.shippingAddress = {
        addressLine1: normalizedAddress.addressLine1,
        addressLine2: normalizedAddress.addressLine2,
        state: normalizedAddress.state,
        city: normalizedAddress.city,
        pinCode: normalizedAddress.pinCode,
        country: normalizedAddress.country,
      };
    }

    savedOrders.forEach((order) => {
      activeUser.order.push({ orderId: order._id });
    });

    if (fromCart) {
      const orderedSet = new Set(
        resolvedItems.map((i) => i.productId.toString())
      );
      activeUser.cart = activeUser.cart.filter(
        (c) => !orderedSet.has(c.productId?.toString())
      );
    }

    await activeUser.save();

    await Promise.allSettled(
      savedOrders.map((order) =>
        sendOrderConfirmationEmail(activeUser.email, order)
      )
    );

    return res.status(201).json({
      success: true,
      message: "Order submitted successfully",
      orderIds,
      cartCount: activeUser.cart?.length || 0,
      ...(isDefaultSaved && {
        updatedShippingAddress: activeUser.shippingAddress,
      }),
    });
  } catch (error) {
    await rollbackChanges();
    console.error("Submit Order Error:", error);
    return res.status(500).json({ success: false, message: "Server Error" });
  }
};

export default submitOrder;
