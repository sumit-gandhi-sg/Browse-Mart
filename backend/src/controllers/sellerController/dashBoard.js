import Order from "../../model/orderSchema.js";
import Product from "../../model/productSchema.js";

const dashBoard = async (req, res) => {
  try {
    const sellerId = req?.user?.sellerId;

    const [
      totalSales,
      totalOrder,
      totalCustomer,
      totalProducts,
      recentOrders,
      topProducts,
    ] = await Promise.all([
      Order.aggregate([
        { $match: { sellerId, orderStatus: { $ne: "cancelled" } } },
        { $group: { _id: null, total: { $sum: "$grandTotal" } } },
      ]),
      Order.countDocuments({ sellerId }),
      Order.distinct("customerId", { sellerId }),
      Product.countDocuments({ sellerId }),
      Order.find({ sellerId })
        .sort({ createdAt: -1, _id: -1 })
        .limit(5)
        .select("orderStatus grandTotal orderId customerId")
        .populate("customerId", "email name"),
      Product.find({ sellerId })
        .sort({ createdAt: -1, _id: -1 })
        .limit(5)
        .select("name image sellingPrice mrpPrice price stock"),
    ]);

    return res.status(200).json({
      success: true,
      sucess: true,
      message: "data fetched successfully!",
      totalOrder,
      totalProducts,
      totalCustomer: totalCustomer.length,
      recentOrders,
      totalSales,
      topProducts,
    });
  } catch (error) {
    console.error("Seller Dashboard Error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to fetch dashboard details right now",
    });
  }
};

export default dashBoard;
