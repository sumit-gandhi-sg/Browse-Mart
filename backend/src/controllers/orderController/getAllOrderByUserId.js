import Order from "../../model/orderSchema.js";
import Product from "../../model/productSchema.js";
import { parsePagination } from "../../utility/validation.js";

const getAllOrderByUserId = async (req, res) => {
  try {
    const activeUser = req?.user;

    if (!activeUser) {
      return res.status(400).json({ message: "Invalid user or order data" });
    }

    const { page: parsedPage, limit: parsedLimit, skip } = parsePagination(
      req?.query?.page ?? req?.body?.page,
      req?.query?.limit ?? req?.body?.limit,
      5,
      50
    );

    const query = { customerId: activeUser?._id };
    const totalCount = await Order.countDocuments(query);
    const totalPages = Math.ceil(totalCount / parsedLimit) || 1;

    const paginatedOrders = await Order.find(query)
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(parsedLimit)
      .lean();

    const productIds = Array.from(
      new Set(
        paginatedOrders.flatMap((order) =>
          (order?.orderItems || [])
            .map((item) => item?.productId?.toString())
            .filter(Boolean)
        )
      )
    );
    const products =
      productIds.length > 0
        ? await Product.find({ _id: { $in: productIds } })
            .select("image description")
            .lean()
        : [];
    const productMap = new Map(
      products.map((product) => [product._id.toString(), product])
    );

    const ordersArr = paginatedOrders.map((filteredOrderArr) => ({
      orderStatus: filteredOrderArr?.orderStatus,
      id: filteredOrderArr?._id,
      orderId: filteredOrderArr?.orderId,
      orderDate: filteredOrderArr?.orderDate,
      orderItems: (filteredOrderArr?.orderItems || []).map((item) => {
        const productData = productMap.get(item?.productId?.toString());
        const resolvedPrice = Number(
          item?.sellingPrice ?? item?.price ?? item?.mrpPrice ?? 0
        );
        const resolvedQuantity = Number(item?.quantity ?? 0);

        return {
          ...item,
          quantity: resolvedQuantity,
          price: resolvedPrice,
          sellingPrice: Number(item?.sellingPrice ?? resolvedPrice),
          mrpPrice: Number(item?.mrpPrice ?? resolvedPrice),
          productImage: productData?.image?.[0],
          productDescription: productData?.description,
        };
      }),
      totalAmount:
        filteredOrderArr?.totalAmount || filteredOrderArr?.grandTotal || 0,
    }));

    const validOrders = ordersArr;
    const start = totalCount === 0 ? 0 : skip + 1;
    const end = Math.min(skip + validOrders.length, totalCount);

    // Return the processed orders
    res.status(200).json({
      message: "All orders fetched successfully!",
      ordersArr: validOrders,
      totalOrders: totalCount,
      page: parsedPage,
      totalPages,
      startOrderIndex: start,
      endOrderIndex: end,
    });
  } catch (err) {
    console.error("Error fetching all orders:", err);
    res.status(500).json({ message: "Server error while fetching orders" });
  }
};

export default getAllOrderByUserId;
