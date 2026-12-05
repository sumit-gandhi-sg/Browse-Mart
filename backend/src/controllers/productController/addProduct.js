import Product from "../../model/productSchema.js";
import Category from "../../model/categorySchema.js";
import {
  uploadImageToCloudinary,
  deleteImageFromCloudinary,
} from "../../utility/cloudinary.js";
import { isValidObjectId } from "../../utility/validation.js";

const addProduct = async (req, res) => {
  let imageUrls = [];
  try {
    const {
      name,
      sellingPrice,
      mrpPrice,
      description,
      category,
      stock,
      brand,
      subCategory,
    } = req.body || {};

    const foundedUser = req.user;
    if (foundedUser?.userType !== "seller" || !foundedUser?.sellerId) {
      return res.status(403).json({
        success: false,
        message: "Unauthorized access: you don't have a seller account.",
      });
    }

    const files = req.files;
    const trimmedName = typeof name === "string" ? name.trim() : "";
    const trimmedDesc = typeof description === "string" ? description.trim() : "";
    const trimmedBrand = typeof brand === "string" ? brand.trim() : "";
    const parsedMrp = Number(mrpPrice);
    const parsedSelling = Number(sellingPrice);
    const parsedStock = Number(stock);

    if (
      !trimmedName ||
      !trimmedDesc ||
      !trimmedBrand ||
      !isValidObjectId(category) ||
      mrpPrice === undefined ||
      mrpPrice === "" ||
      sellingPrice === undefined ||
      sellingPrice === "" ||
      stock === undefined ||
      stock === "" ||
      !Number.isFinite(parsedMrp) ||
      parsedMrp <= 0 ||
      !Number.isFinite(parsedSelling) ||
      parsedSelling < 0 ||
      parsedSelling > parsedMrp ||
      !Number.isInteger(parsedStock) ||
      parsedStock < 0 ||
      !files ||
      files.length === 0
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Please fill all required fields with valid values (integer stock, selling price <= MRP) and upload at least one image.",
      });
    }

    const resolvedSubCategory =
      typeof subCategory === "string" && subCategory.trim()
        ? subCategory.trim()
        : undefined;

    if (resolvedSubCategory !== undefined && !isValidObjectId(resolvedSubCategory)) {
      return res.status(400).json({
        success: false,
        message: "Invalid subCategory ID.",
      });
    }

    const categoryDoc = await Category.findById(category).select("_id").lean();
    if (!categoryDoc) {
      return res.status(400).json({
        success: false,
        message: "Selected category does not exist.",
      });
    }

    if (resolvedSubCategory) {
      const subCategoryDoc = await Category.findById(resolvedSubCategory)
        .select("_id parentCategory")
        .lean();
      if (
        !subCategoryDoc ||
        subCategoryDoc.parentCategory?.toString() !== category.toString()
      ) {
        return res.status(400).json({
          success: false,
          message: "Selected sub-category does not belong to the chosen category.",
        });
      }
    }

    const uploadPromises = files.map((file) =>
      uploadImageToCloudinary(file.buffer)
    );
    imageUrls = await Promise.all(uploadPromises);

    const newProduct = new Product({
      name: trimmedName,
      mrpPrice: parsedMrp,
      sellingPrice: parsedSelling,
      description: trimmedDesc,
      image: imageUrls,
      category,
      stock: parsedStock,
      inStock: parsedStock > 0,
      sellerId: foundedUser.sellerId,
      userID: foundedUser._id,
      brand: trimmedBrand,
      ...(resolvedSubCategory ? { subCategory: resolvedSubCategory } : {}),
    });

    await newProduct.save();

    return res.status(201).json({
      success: true,
      message: "Data Saved and Uploaded Successfully!",
    });
  } catch (error) {
    if (imageUrls.length > 0) {
      await Promise.allSettled(
        imageUrls.map((url) => deleteImageFromCloudinary(url))
      );
    }
    console.error("Add Product Error:", error);
    return res.status(500).json({
      success: false,
      message: "Error in uploading product, Please try again later.",
    });
  }
};

export default addProduct;
