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

// Merge duplicate product lines so total quantity per product is validated atomically
const mergeItemQuantities = (items) => {
  const merged = new Map();
  for (const item of items) {
    const productId = (item?.productId || item?.id || item?._id)?.toString();
    const quantity = Number(item?.quantity);

    if (!isValidObjectId(productId) || !Number.isInteger(quantity) || quantity < 1) {
      return null;
    }

    merged.set(productId, (merged.get(productId) || 0) + quantity);
  }
  return merged;
};

const submitOrder = async (req, res) => {
  const decrementedItems = [];
  const createdOrderIds = [];
  let activeUser = null;
  let cleanCheckoutKey = null;

  const rollbackChanges = async () => {
    if (decrementedItems.length > 0) {
      await Promise.allSettled(
        decrementedItems.map(({ productId, quantity }) =>
          Product.updateOne({ _id: productId }, [
            {
              $set: {
                stock: { $add: [{ $ifNull: ["$stock", 0] }, quantity] },
                inStock: {
                  $gt: [{ $add: [{ $ifNull: ["$stock", 0] }, quantity] }, 0],
                },
              },
            },
          ])
        )
      );
    }
    if (createdOrderIds.length > 0) {
      await Order.deleteMany({ _id: { $in: createdOrderIds } }).catch(() => {});
    }
  };

  try {
    activeUser = req.user;
    const {
      cartProduct,
      shippingAddress,
      paymentData,
      fromCart,
      checkoutKey,
    } = req.body || {};

    if (!activeUser) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }

    cleanCheckoutKey =
      typeof checkoutKey === "string" && checkoutKey.trim()
        ? checkoutKey.trim().slice(0, 128)
        : null;

    if (cleanCheckoutKey) {
      const existingOrders = await Order.find({
        customerId: activeUser._id,
        checkoutKey: cleanCheckoutKey,
      }).select("orderId");

      if (existingOrders.length > 0) {
        return res.status(200).json({
          success: true,
          message: "Order already submitted.",
          orderIds: existingOrders.map((o) => o.orderId),
          cartCount: activeUser.cart?.length || 0,
          idempotent: true,
        });
      }
    }

    const isCartCheckout = Boolean(fromCart);

    if (!isCartCheckout && (!Array.isArray(cartProduct) || cartProduct.length === 0)) {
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

    if (methodName === "creditcard" || methodName === "debitcard") {
      if (
        !sanitizeString(methodDetail?.cardNumber) ||
        !sanitizeString(methodDetail?.cardHolderName) ||
        !sanitizeString(methodDetail?.expiryMonth) ||
        !sanitizeString(methodDetail?.expiryYear) ||
        !sanitizeString(methodDetail?.cvv)
      ) {
        return res.status(400).json({
          success: false,
          message: "Complete card details are required.",
        });
      }
    } else if (methodName === "upi") {
      const upiId = sanitizeString(methodDetail?.upiId);
      if (!upiId || !upiId.includes("@")) {
        return res.status(400).json({
          success: false,
          message: "Valid UPI ID is required.",
        });
      }
    }

    let sourceItems = cartProduct;
    let clientQuantities = null;

    if (isCartCheckout) {
      const dbCart = Array.isArray(activeUser.cart) ? activeUser.cart : [];
      if (dbCart.length === 0) {
        return res.status(400).json({
          success: false,
          message: "Your cart is empty.",
        });
      }
      sourceItems = dbCart;

      if (Array.isArray(cartProduct) && cartProduct.length > 0) {
        clientQuantities = mergeItemQuantities(cartProduct);
        if (!clientQuantities) {
          return res.status(400).json({
            success: false,
            message: "Invalid product or quantity in order.",
          });
        }
      }
    }

    const mergedQuantities = mergeItemQuantities(sourceItems);
    if (!mergedQuantities || mergedQuantities.size === 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid product or quantity in order.",
      });
    }

    const requestedEntries = Array.from(mergedQuantities.entries());
    const uniqueProductIds = requestedEntries.map(([id]) => id);

    // Single batch read to validate availability & pre-check stock before mutating any inventory
    const catalogProducts = await Product.find({
      _id: { $in: uniqueProductIds },
      isHide: { $ne: true },
    });
    const catalogMap = new Map(
      catalogProducts.map((product) => [product._id.toString(), product])
    );

    if (catalogMap.size !== uniqueProductIds.length) {
      return res.status(404).json({
        success: false,
        message: "One or more ordered products are unavailable.",
      });
    }

    if (clientQuantities) {
      const isMatchingCart =
        clientQuantities.size === mergedQuantities.size &&
        requestedEntries.every(
          ([id, qty]) => clientQuantities.get(id) === qty
        );
      if (!isMatchingCart) {
        return res.status(409).json({
          success: false,
          code: "CART_UPDATED",
          message:
            "Your cart has changed. Please review your updated cart before placing your order.",
        });
      }
    }

    for (const [productId, quantity] of requestedEntries) {
      const product = catalogMap.get(productId);
      const currentStock = typeof product.stock === "number" ? product.stock : 0;
      if (currentStock < quantity) {
        return res.status(409).json({
          success: false,
          code: "INSUFFICIENT_STOCK",
          message:
            currentStock <= 0
              ? `"${product.name}" is out of stock.`
              : `Only ${currentStock} unit(s) left for "${product.name}".`,
          unavailableItems: [
            {
              productId,
              productName: product.name,
              availableStock: currentStock,
              requestedQuantity: quantity,
            },
          ],
        });
      }
    }

    // Atomically claim stock for each item; if another buyer claims the last unit first, roll back cleanly
    const resolvedItems = [];
    for (const [productId, quantity] of requestedEntries) {
      const preloadedProduct = catalogMap.get(productId);

      const updatedProduct = await Product.findOneAndUpdate(
        {
          _id: productId,
          isHide: { $ne: true },
          stock: { $gte: quantity },
        },
        [
          {
            $set: {
              stock: { $subtract: ["$stock", quantity] },
              inStock: { $gt: [{ $subtract: ["$stock", quantity] }, 0] },
            },
          },
        ],
        { new: true }
      );

      if (!updatedProduct) {
        await rollbackChanges();
        const latest = await Product.findById(productId).select("stock name");
        const availableStock =
          typeof latest?.stock === "number" ? Math.max(0, latest.stock) : 0;
        const productName = latest?.name || preloadedProduct.name;

        return res.status(409).json({
          success: false,
          code: "INSUFFICIENT_STOCK",
          message:
            availableStock <= 0
              ? `"${productName}" just went out of stock.`
              : `Only ${availableStock} unit(s) remaining for "${productName}".`,
          unavailableItems: [
            {
              productId,
              productName,
              availableStock,
              requestedQuantity: quantity,
            },
          ],
        });
      }

      decrementedItems.push({ productId, quantity });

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
    const sanitizedPaymentDetail =
      methodDetail && typeof methodDetail === "object"
        ? {
            ...(methodDetail.upiId ? { upiId: String(methodDetail.upiId) } : {}),
            ...(methodDetail.cardNumber
              ? { last4: String(methodDetail.cardNumber).slice(-4) }
              : {}),
          }
        : {};

    const ordersToInsert = Object.keys(groupedBySeller).map((sellerKey) => {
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

      return {
        orderId: generateOrderId(orderDate),
        ...(cleanCheckoutKey ? { checkoutKey: cleanCheckoutKey } : {}),
        customerId: activeUser._id,
        orderItems: sellerItems.map(({ sellerId: _s, ...orderItem }) => orderItem),
        shippingAddress: normalizedAddress,
        paymentMethod: methodName,
        paymentStatus: "pending",
        paymentMethodDetail: sanitizedPaymentDetail,
        orderDate,
        ...(sellerKey !== "no-seller" ? { sellerId: sellerKey } : {}),
        totalMrpPrice,
        totalSellingPrice,
        totalDiscount,
        shippingCharge: shippingCharges,
        grandTotal: totalSellingPrice + shippingCharges,
      };
    });

    if (ordersToInsert.length === 0) {
      await rollbackChanges();
      return res
        .status(400)
        .json({ success: false, message: "Failed to submit order" });
    }

    const savedOrders = await Order.insertMany(ordersToInsert);
    savedOrders.forEach((order) => createdOrderIds.push(order._id));
    const orderIds = savedOrders.map((order) => order.orderId);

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
    if (error?.code === 11000 && cleanCheckoutKey && activeUser) {
      const existingOrders = await Order.find({
        customerId: activeUser._id,
        checkoutKey: cleanCheckoutKey,
      }).select("orderId");
      if (existingOrders.length > 0) {
        return res.status(200).json({
          success: true,
          message: "Order already submitted.",
          orderIds: existingOrders.map((o) => o.orderId),
          cartCount: activeUser.cart?.length || 0,
          idempotent: true,
        });
      }
    }
    console.error("Submit Order Error:", error);
    return res.status(500).json({ success: false, message: "Server Error" });
  }
};

export default submitOrder;
