import Product from "../../model/productSchema.js";
import User from "../../model/userSchema.js";
import Category from "../../model/categorySchema.js";
import mongoose from "mongoose";
import jwt from "jsonwebtoken";
import {
  escapeRegex,
  isValidObjectId,
  parsePagination,
} from "../../utility/validation.js";

const getAllProduct = async (req, res) => {
  try {
    const { searchQuery, searchCategory } = req?.query || {};
    const { page: parsedPage, limit: parsedLimit, skip } = parsePagination(
      req?.query?.page,
      req?.query?.limit,
      24,
      100
    );

    let verifiedUserId = null;
    const authHeader = req?.headers?.authorization;
    const token =
      typeof authHeader === "string" && authHeader.startsWith("Bearer ")
        ? authHeader.split(" ")[1]
        : null;
    if (token) {
      try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET_KEY);
        if (decoded?.userId && (!decoded.purpose || decoded.purpose === "session")) {
          verifiedUserId = decoded.userId;
        }
      } catch {
        // Public endpoint: ignore invalid/expired optional tokens
      }
    }

    const activeUser = isValidObjectId(verifiedUserId)
      ? await User.findById(verifiedUserId).select("wishlist").lean()
      : null;

    const conditions = [{ isHide: { $ne: true } }];

    if (typeof searchQuery === "string" && searchQuery.trim()) {
      const safeSearch = escapeRegex(searchQuery.trim());
      conditions.push({
        $or: [
          { name: { $regex: safeSearch, $options: "i" } },
          { description: { $regex: safeSearch, $options: "i" } },
        ],
      });
    }

    if (typeof searchCategory === "string" && searchCategory.trim()) {
      const trimmedCategory = searchCategory.trim();
      if (isValidObjectId(trimmedCategory)) {
        conditions.push({
          $or: [
            { category: trimmedCategory },
            { subCategory: trimmedCategory },
          ],
        });
      } else {
        const safeCategory = escapeRegex(trimmedCategory);
        const matchedCategories = await Category.find({
          name: { $regex: safeCategory, $options: "i" },
        }).select("_id");

        const categoryIds = matchedCategories.map((c) => c._id);

        if (categoryIds.length > 0) {
          conditions.push({
            $or: [
              { category: { $in: categoryIds } },
              { subCategory: { $in: categoryIds } },
            ],
          });
        } else {
          conditions.push({ category: new mongoose.Types.ObjectId() });
        }
      }
    }

    const query = conditions.length === 1 ? conditions[0] : { $and: conditions };

    const totalCount = await Product.countDocuments(query);
    const totalPages = Math.ceil(totalCount / parsedLimit) || 1;

    const products = await Product.find(query)
      .select("name price mrpPrice sellingPrice description image category subCategory stock review.rating")
      .populate("category subCategory")
      .sort({ _id: -1 })
      .skip(skip)
      .limit(parsedLimit)
      .lean();

    const modifiedProducts = products.map((product) => {
      let totalStarRating = 0;
      const reviewCount = product?.review?.length || 0;
      product?.review?.forEach((review) => {
        totalStarRating += review?.rating || 0;
      });
      return {
        id: product._id,
        name: product.name,
        price: product.price,
        description: product.description,
        image: product.image?.[0],
        category: product.category,
        subCategory: product.subCategory,
        stock: product.stock,
        rating: reviewCount > 0 ? Number(totalStarRating / reviewCount) : 0,
        ratingNumber: reviewCount || null,
        mrpPrice: product.mrpPrice,
        sellingPrice: product.sellingPrice,
        isAddedToWislist: activeUser
          ? activeUser.wishlist?.some(
              (item) => item?.productId?.toString() === product._id.toString()
            )
          : false,
      };
    });

    const start = totalCount === 0 ? 0 : skip + 1;
    const end = Math.min(skip + modifiedProducts.length, totalCount);

    return res.status(200).json({
      message:
        modifiedProducts.length > 0 ? "data fetched" : "Product not found",
      success: true,
      sucess: true,
      products: modifiedProducts,
      totalProducts: totalCount,
      page: parsedPage,
      totalPages,
      startProductIndex: start,
      endProductIndex: end,
    });
  } catch (error) {
    console.error("GetAllProduct Error:", error);
    return res.status(500).json({ message: "Internal Server Error" });
  }
};

export default getAllProduct;
