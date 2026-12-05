import Order from "../../model/orderSchema.js";
import Product from "../../model/productSchema.js";
import User from "../../model/userSchema.js";

const getOrderById = async (req, res) => {
  try {
    const orderId = req?.body?.orderId;
    if (typeof orderId !== "string" || !orderId.trim()) {
      return res
        .status(400)
        .json({ success: false, message: "No orderId provided" });
    }

    const orderDetails = await Order.findOne({ orderId: orderId.trim() }).lean();

    if (!orderDetails) {
      return res
        .status(404)
        .json({ success: false, message: "Order not found" });
    }

    if (orderDetails.customerId?.toString() !== req?.user?._id?.toString()) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to view this order",
      });
    }

    const orderItemsList = orderDetails.orderItems || [];
    const productIds = Array.from(
      new Set(
        orderItemsList
          .map((item) =>
            (item?.productId || item?.id || item?._id)?.toString()
          )
          .filter(Boolean)
      )
    );

    const [customerDetails, products] = await Promise.all([
      User.findById(orderDetails.customerId)
        .select("name email phoneNumber address")
        .lean(),
      productIds.length > 0
        ? Product.find({ _id: { $in: productIds } })
            .select("image description")
            .lean()
        : Promise.resolve([]),
    ]);

    const productMap = new Map(
      products.map((product) => [product._id.toString(), product])
    );

    const resolvedOrderItems = orderItemsList.map((orderItem) => {
      const pid = (
        orderItem?.productId ||
        orderItem?.id ||
        orderItem?._id
      )?.toString();
      const itemDetails = productMap.get(pid);

      return {
        ...orderItem,
        productImage: itemDetails?.image?.[0] || "",
        productDescription: itemDetails?.description || "",
      };
    });

    const filteredOrderDetails = {
      ...orderDetails,
      orderItems: resolvedOrderItems,
      customerDetail: {
        customerName: customerDetails?.name || "",
        customerEmail: customerDetails?.email || "",
        customerPhoneNumber: customerDetails?.phoneNumber || "",
        customerAddress: customerDetails?.address || "",
      },
    };

    return res.status(200).json({
      success: true,
      message: "Order fetched successfully!",
      filteredOrderDetails,
    });
  } catch (err) {
    console.error("GetOrderById Error:", err);
    return res.status(500).json({ success: false, message: "Server Error" });
  }
};

export default getOrderById;
