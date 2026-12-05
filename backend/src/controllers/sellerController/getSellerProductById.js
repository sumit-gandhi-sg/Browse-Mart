import Product from "../../model/productSchema.js";
import { isValidObjectId } from "../../utility/validation.js";

const getSellerProductById = async (req, res) => {
  try {
    const { id } = req.params;
    const sellerId = req.user?.sellerId?.toString();

    if (!isValidObjectId(id)) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    const product = await Product.findById(id).populate("category subCategory");
    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    if (product.sellerId?.toString() !== sellerId) {
      return res.status(403).json({
        success: false,
        message: "Unauthorized access",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Product fetched successfully",
      product,
    });
  } catch (error) {
    console.error("GetSellerProductById Error:", error);
    return res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
};

export default getSellerProductById;
