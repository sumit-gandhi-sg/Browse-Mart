import Product from "../../model/productSchema.js";
import { isValidObjectId } from "../../utility/validation.js";

const productVisibilityToggle = async (req, res) => {
  try {
    const productId = req?.params?.id;
    const sellerId = req?.user?.sellerId?.toString();

    if (!isValidObjectId(productId)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid product ID" });
    }

    const product = await Product.findById(productId);

    if (!product) {
      return res
        .status(404)
        .json({ success: false, message: "Product not found" });
    }

    if (product?.sellerId?.toString() !== sellerId) {
      return res
        .status(403)
        .json({ success: false, message: "Unauthorized access" });
    }

    if (typeof req?.body?.state === "boolean") {
      product.isHide = !req.body.state;
    } else {
      product.isHide = !product.isHide;
    }

    const updatedProduct = await product.save();

    return res.status(200).json({
      success: true,
      message: "Product visibility toggled successfully",
      product: updatedProduct,
    });
  } catch (error) {
    console.error("ProductVisibilityToggle Error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to toggle product visibility right now",
    });
  }
};

export default productVisibilityToggle;
