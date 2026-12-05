import Product from "../../model/productSchema.js";
import { isValidObjectId } from "../../utility/validation.js";

const updateCart = async (req, res) => {
  try {
    const { productId, quantity } = req.body || {};
    const foundedUser = req.user;

    if (!isValidObjectId(productId)) {
      return res.status(400).json({ message: "Valid productId is required" });
    }

    const parsedQuantity = Number(quantity);
    if (
      quantity === undefined ||
      quantity === null ||
      quantity === "" ||
      !Number.isInteger(parsedQuantity) ||
      parsedQuantity < 0
    ) {
      return res.status(400).json({ message: "Invalid quantity" });
    }

    const item = foundedUser?.cart?.find(
      (item) => item.productId?.toString() === productId.toString()
    );

    if (!item) {
      return res.status(404).json({ message: "Item not found" });
    }

    if (parsedQuantity === 0) {
      foundedUser.cart = foundedUser.cart.filter(
        (cartItem) => cartItem?.productId?.toString() !== productId.toString()
      );
      await foundedUser.save();

      return res.status(200).json({
        message: "Item removed from cart",
        cartCount: foundedUser?.cart?.length || 0,
        removedProductId: productId,
      });
    }

    const product = await Product.findOne({
      _id: productId,
      isHide: { $ne: true },
    });

    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    const availableStock = typeof product.stock === "number" ? product.stock : null;
    if (availableStock !== null && availableStock <= 0) {
      return res.status(409).json({
        message: `"${product.name}" is currently out of stock.`,
        availableStock: 0,
      });
    }
    if (availableStock !== null && parsedQuantity > availableStock) {
      return res.status(409).json({
        message: `Only ${availableStock} unit(s) available for "${product.name}".`,
        availableStock,
      });
    }

    item.quantity = parsedQuantity;
    await foundedUser.save();

    const updatedCartItem = {
      id: product._id,
      name: product.name,
      price: product.price,
      description: product.description,
      image: product.image?.[0] ? [product.image[0]] : [],
      category: product.category,
      sellerId: product.sellerId || product.userID || null,
      sellingPrice: product.sellingPrice ?? null,
      mrpPrice: product.mrpPrice ?? null,
      stock: availableStock ?? 0,
      inStock: product.inStock ?? (availableStock !== null ? availableStock > 0 : true),
      quantity: item.quantity,
    };

    return res.status(200).json({
      message: "Cart updated successfully",
      cartCount: foundedUser?.cart?.length || 0,
      updatedCartItem,
    });
  } catch (error) {
    console.error("UpdateCart Error:", error);
    return res.status(500).json({
      message: "Unable to update cart right now",
    });
  }
};

export default updateCart;
