import Product from "../../model/productSchema.js";
import { deleteImageFromCloudinary } from "../../utility/cloudinary.js";
import { isValidObjectId } from "../../utility/validation.js";

const deleteProduct = async (req, res) => {
  try {
    const productId = req?.params?.id;
    const sellerId = req?.user?.sellerId?.toString();

    if (!isValidObjectId(productId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID",
      });
    }

    const product = await Product.findById(productId);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    if (product?.sellerId?.toString() !== sellerId) {
      return res.status(403).json({
        success: false,
        message: "Unauthorized access",
      });
    }

    await Product.findByIdAndDelete(productId);

    if (Array.isArray(product.image) && product.image.length > 0) {
      await Promise.allSettled(
        product.image.map((url) => deleteImageFromCloudinary(url))
      );
    }

    return res.status(200).json({
      success: true,
      message: "Product deleted successfully",
    });
  } catch (error) {
    console.error("DeleteProduct Error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to delete product right now",
    });
  }
};

export default deleteProduct;
