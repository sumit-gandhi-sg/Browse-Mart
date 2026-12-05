import Product from "../../model/productSchema.js";
import Category from "../../model/categorySchema.js";
import mongoose from "mongoose";
import {
  escapeRegex,
  isValidObjectId,
  parsePagination,
} from "../../utility/validation.js";

const getAllProductUsingSellerId = async (req, res) => {
  try {
    const { filters = {}, search = "" } = req?.query || {};
    const parsedFilters =
      typeof filters === "object" && filters !== null ? filters : {};
    const category = parsedFilters.category ?? req?.query?.category;
    const productStockStatus =
      parsedFilters.productStockStatus ?? req?.query?.productStockStatus;
    const sellerId = req?.user?.sellerId;

    const { page: parsedPage, limit: parsedLimit, skip } = parsePagination(
      req?.query?.page,
      req?.query?.limit,
      10,
      100
    );

    const query = { sellerId };

    if (productStockStatus === "in stock") {
      query.stock = { $gt: 20 };
    } else if (productStockStatus === "low stock") {
      query.stock = { $gt: 0, $lte: 20 };
    } else if (productStockStatus === "out of stock") {
      query.stock = 0;
    }

    if (typeof category === "string" && category.trim()) {
      const trimmedCategory = category.trim();
      if (isValidObjectId(trimmedCategory)) {
        query.category = trimmedCategory;
      } else {
        const matchedCategory = await Category.findOne({
          name: { $regex: escapeRegex(trimmedCategory), $options: "i" },
        }).select("_id");
        query.category = matchedCategory
          ? matchedCategory._id
          : new mongoose.Types.ObjectId();
      }
    }

    if (typeof search === "string" && search.trim()) {
      const trimmedSearch = search.trim();
      const orConditions = [
        { name: { $regex: escapeRegex(trimmedSearch), $options: "i" } },
        { description: { $regex: escapeRegex(trimmedSearch), $options: "i" } },
      ];
      if (isValidObjectId(trimmedSearch)) {
        orConditions.push({ _id: trimmedSearch });
      }
      query.$or = orConditions;
    }

    const totalCount = await Product.countDocuments(query);
    const totalPages = Math.ceil(totalCount / parsedLimit) || 1;
    const allProduct = await Product.find(query)
      .populate("category subCategory")
      .sort({ _id: -1 })
      .skip(skip)
      .limit(parsedLimit)
      .select("-review -__v");

    const start = totalCount === 0 ? 0 : skip + 1;
    const end = Math.min(skip + allProduct.length, totalCount);

    return res.status(200).json({
      success: true,
      sucess: true,
      message:
        allProduct.length > 0
          ? "All products fetched successfully"
          : "No Product found",
      allProduct,
      totalProducts: totalCount,
      page: parsedPage,
      totalPages,
      startProductIndex: start,
      endProductIndex: end,
    });
  } catch (error) {
    console.error("GetAllProductUsingSellerId Error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to fetch products right now",
    });
  }
};

export default getAllProductUsingSellerId;
