import Product from "../../model/productSchema.js";
import Category from "../../model/categorySchema.js";
import {
  uploadImageToCloudinary,
  deleteImageFromCloudinary,
} from "../../utility/cloudinary.js";
import { isValidObjectId } from "../../utility/validation.js";

const updateProduct = async (req, res) => {
  let newImageUrls = [];
  try {
    const productId = req.params.id;
    const sellerId = req.user?.sellerId?.toString();

    if (!isValidObjectId(productId)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid product ID." });
    }

    const product = await Product.findById(productId);
    if (!product) {
      return res
        .status(404)
        .json({ success: false, message: "Product not found" });
    }

    if (product.sellerId?.toString() !== sellerId) {
      return res
        .status(403)
        .json({ success: false, message: "Unauthorized access" });
    }

    const {
      name,
      sellingPrice,
      mrpPrice,
      description,
      category,
      stock,
      brand,
      subCategory,
      existingImages,
    } = req.body || {};

    const trimmedName = typeof name === "string" ? name.trim() : "";
    const trimmedDesc =
      typeof description === "string" ? description.trim() : "";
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
      parsedStock < 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide valid product details (integer stock and selling price <= MRP).",
      });
    }

    const resolvedSubCategory =
      typeof subCategory === "string" && subCategory.trim()
        ? subCategory.trim()
        : null;

    if (resolvedSubCategory !== null && !isValidObjectId(resolvedSubCategory)) {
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

    // Parse existingImages safely and ensure kept URLs actually belong to this product
    let parsedExisting = [];
    if (existingImages) {
      if (Array.isArray(existingImages)) {
        parsedExisting = existingImages;
      } else if (typeof existingImages === "string") {
        try {
          const parsed = JSON.parse(existingImages);
          parsedExisting = Array.isArray(parsed) ? parsed : [existingImages];
        } catch {
          parsedExisting = [existingImages];
        }
      }
    }

    const currentDbImages = Array.isArray(product.image) ? product.image : [];
    const keptImages = parsedExisting.filter(
      (url) => typeof url === "string" && currentDbImages.includes(url)
    );

    const newFiles = req.files || [];
    if (keptImages.length === 0 && newFiles.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Product must have at least one image.",
      });
    }

    if (newFiles.length > 0) {
      const uploadPromises = newFiles.map((file) =>
        uploadImageToCloudinary(file.buffer)
      );
      newImageUrls = await Promise.all(uploadPromises);
    }

    const finalImagesArray = [...keptImages, ...newImageUrls];

    const updatedProduct = await Product.findByIdAndUpdate(
      productId,
      {
        name: trimmedName,
        mrpPrice: parsedMrp,
        sellingPrice: parsedSelling,
        description: trimmedDesc,
        image: finalImagesArray,
        category,
        stock: parsedStock,
        inStock: parsedStock > 0,
        brand: trimmedBrand,
        subCategory: resolvedSubCategory,
      },
      { new: true }
    );

    // Destroy removed images only AFTER DB update succeeds
    const imagesToDestroy = currentDbImages.filter(
      (dbUrl) => !keptImages.includes(dbUrl)
    );
    if (imagesToDestroy.length > 0) {
      await Promise.allSettled(
        imagesToDestroy.map((url) => deleteImageFromCloudinary(url))
      );
    }

    return res.status(200).json({
      success: true,
      message: "Product updated successfully!",
      product: updatedProduct,
    });
  } catch (error) {
    if (newImageUrls.length > 0) {
      await Promise.allSettled(
        newImageUrls.map((url) => deleteImageFromCloudinary(url))
      );
    }
    console.error("Update Product Error:", error);
    return res.status(500).json({
      success: false,
      message: "Error in updating product, Please try again later.",
    });
  }
};

export default updateProduct;
