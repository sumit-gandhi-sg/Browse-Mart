import Product from "../../model/productSchema.js";
import { isValidObjectId } from "../../utility/validation.js";

const addToCart = async (req, res) => {
  try {
    const { productId, quantity = 1 } = req.body || {};
    const user = req.user;

    if (!isValidObjectId(productId)) {
      return res.status(400).json({ message: "Valid productId is required." });
    }

    const parsedQuantity = Number(quantity);
    if (!Number.isInteger(parsedQuantity) || parsedQuantity < 1) {
      return res
        .status(400)
        .json({ message: "Quantity must be a positive integer." });
    }

    const product = await Product.findOne({
      _id: productId,
      isHide: { $ne: true },
    });
    if (!product) {
      return res.status(404).json({ message: "Product not found." });
    }

    if (typeof product.stock === "number" && product.stock <= 0) {
      return res.status(409).json({
        message: "Product is out of stock.",
        availableStock: 0,
      });
    }

    const existingProduct = user.cart.find(
      (item) => item?.productId?.toString() === productId.toString()
    );
    const nextQuantity = (existingProduct?.quantity || 0) + parsedQuantity;

    if (typeof product.stock === "number" && nextQuantity > product.stock) {
      return res.status(409).json({
        message: `Only ${product.stock} unit(s) available in stock.`,
        availableStock: product.stock,
      });
    }

    if (existingProduct) {
      existingProduct.quantity = nextQuantity;
    } else {
      user.cart.push({ productId, quantity: parsedQuantity });
    }
    await user.save();

    return res
      .status(200)
      .json({ message: "Product Added!", cartCount: user?.cart?.length || 0 });
  } catch (error) {
    console.error("AddToCart Error:", error);
    return res.status(500).json({ message: "Internal Server Error" });
  }
};

export default addToCart;
