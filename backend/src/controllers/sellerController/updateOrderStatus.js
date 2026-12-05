import Order from "../../model/orderSchema.js";
import Product from "../../model/productSchema.js";
import { isValidObjectId } from "../../utility/validation.js";

const validOrderStatuses = [
  "order placed",
  "order confirmed",
  "processing",
  "shipped",
  "out for delivery",
  "delivered",
  "cancelled",
];

const progressionOrder = [
  "order placed",
  "order confirmed",
  "processing",
  "shipped",
  "out for delivery",
  "delivered",
];

const lockedOrderStatuses = ["delivered", "cancelled"];

const updateOrderStatus = async (req, res) => {
  try {
    const orderId = req?.params?.id;
    const sellerId = req?.user?.sellerId?.toString();
    const { orderStatus } = req?.body || {};

    if (!isValidObjectId(orderId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID",
      });
    }

    if (!validOrderStatuses.includes(orderStatus)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order status",
      });
    }

    const order = await Order.findById(orderId);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    if (order?.sellerId?.toString() !== sellerId) {
      return res.status(403).json({
        success: false,
        message: "Unauthorized access",
      });
    }

    if (lockedOrderStatuses.includes(order.orderStatus)) {
      return res.status(400).json({
        success: false,
        message: `Order status cannot be changed after ${order.orderStatus}`,
      });
    }

    // Prevent backwards transitions unless cancelling before delivery
    if (orderStatus !== "cancelled") {
      const currentIdx = progressionOrder.indexOf(order.orderStatus);
      const nextIdx = progressionOrder.indexOf(orderStatus);
      if (nextIdx < currentIdx) {
        return res.status(400).json({
          success: false,
          message: `Cannot revert order status from "${order.orderStatus}" to "${orderStatus}"`,
        });
      }
    }

    order.orderStatus = orderStatus;
    await order.save();

    if (orderStatus === "cancelled" && Array.isArray(order.orderItems)) {
      await Promise.allSettled(
        order.orderItems.map(async (item) => {
          const qty = Number(item?.quantity || 0);
          if (item?.productId && qty > 0) {
            const updatedProduct = await Product.findByIdAndUpdate(
              item.productId,
              { $inc: { stock: qty } },
              { new: true }
            );
            if (updatedProduct && updatedProduct.stock > 0 && !updatedProduct.inStock) {
              updatedProduct.inStock = true;
              await updatedProduct.save();
            }
          }
        })
      );
    }

    return res.status(200).json({
      success: true,
      message: "Order status updated successfully",
      order,
    });
  } catch (error) {
    console.error("UpdateOrderStatus Error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to update order status right now",
    });
  }
};

export default updateOrderStatus;
