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

    // Atomically claim the status transition so concurrent cancellations cannot double-restore stock
    const filter = {
      _id: orderId,
      sellerId,
      orderStatus: { $nin: lockedOrderStatuses },
    };
    if (orderStatus !== "cancelled") {
      const nextIdx = progressionOrder.indexOf(orderStatus);
      filter.orderStatus = { $in: progressionOrder.slice(0, nextIdx + 1) };
    }

    const updatedOrder = await Order.findOneAndUpdate(
      filter,
      { $set: { orderStatus } },
      { new: true }
    );

    if (!updatedOrder) {
      if (orderStatus !== "cancelled") {
        const nextIdx = progressionOrder.indexOf(orderStatus);
        if (progressionOrder.indexOf(order.orderStatus) > nextIdx) {
          return res.status(400).json({
            success: false,
            message: `Cannot revert order status from "${order.orderStatus}" to "${orderStatus}"`,
          });
        }
      }
      return res.status(400).json({
        success: false,
        message: `Order status cannot be changed after ${order.orderStatus}`,
      });
    }

    if (orderStatus === "cancelled" && Array.isArray(updatedOrder.orderItems)) {
      await Promise.allSettled(
        updatedOrder.orderItems.map(async (item) => {
          const qty = Number(item?.quantity || 0);
          if (item?.productId && qty > 0) {
            await Product.updateOne({ _id: item.productId }, [
              {
                $set: {
                  stock: { $add: [{ $ifNull: ["$stock", 0] }, qty] },
                  inStock: {
                    $gt: [{ $add: [{ $ifNull: ["$stock", 0] }, qty] }, 0],
                  },
                },
              },
            ]);
          }
        })
      );
    }

    return res.status(200).json({
      success: true,
      message: "Order status updated successfully",
      order: updatedOrder,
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
