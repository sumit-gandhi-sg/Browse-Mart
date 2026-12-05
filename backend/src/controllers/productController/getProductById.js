import Product from "../../model/productSchema.js";
import { isValidObjectId } from "../../utility/validation.js";

const getProductById = async (req, res) => {
  try {
    const id = req?.params?.id;
    if (!id) {
      return res
        .status(400)
        .json({ success: false, message: "Product ID is required" });
    }

    if (!isValidObjectId(id)) {
      return res
        .status(404)
        .json({ success: false, message: "Product not found" });
    }

    const product = await Product.findById(id).populate("category subCategory");
    if (!product || product.isHide) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    return res
      .status(200)
      .json({ success: true, message: "data returned", product });
  } catch (error) {
    console.error("GetProductById Error:", error);
    return res.status(500).json({ success: false, message: "Server Error" });
  }
};

export default getProductById;
