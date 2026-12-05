import Product from "../../model/productSchema.js";
import SellerUser from "../../model/sellerUserSchema.js";
import { escapeRegex, parsePagination } from "../../utility/validation.js";

const getProducts = async (req, res) => {
  try {
    const { page, limit, skip } = parsePagination(
      req.query.page,
      req.query.limit,
      10,
      100
    );

    const query = {};
    if (typeof req.query.search === "string" && req.query.search.trim()) {
      const safeSearch = escapeRegex(req.query.search.trim());
      query.$or = [
        { name: { $regex: safeSearch, $options: "i" } },
        { description: { $regex: safeSearch, $options: "i" } },
      ];
    }

    const totalProducts = await Product.countDocuments(query);
    const products = await Product.find(query)
      .populate("category subCategory")
      .populate({
        path: "sellerId",
        model: SellerUser,
        select: "businessName emailAddress",
      })
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit);

    return res.status(200).json({
      success: true,
      products,
      totalPages: Math.ceil(totalProducts / limit) || 1,
      currentPage: page,
      totalProducts,
    });
  } catch (error) {
    console.error("Admin GetProducts Error:", error);
    return res
      .status(500)
      .json({ success: false, message: "Server error" });
  }
};

export default getProducts;
