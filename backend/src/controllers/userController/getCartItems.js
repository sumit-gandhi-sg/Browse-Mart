import Product from "../../model/productSchema.js";

const getCartItems = async (req, res) => {
  try {
    const cartItem = req?.user?.cart || [];
    const productIds = cartItem
      .map((entry) => entry?.productId)
      .filter(Boolean);

    if (productIds.length === 0) {
      return res.status(200).json({
        success: true,
        cartProduct: [],
        message: "Data Fetch Successfully!",
        cartCount: 0,
      });
    }

    const products = await Product.find({
      _id: { $in: productIds },
      isHide: { $ne: true },
    });
    const productMap = new Map(
      products.map((product) => [product._id.toString(), product])
    );

    const cartProduct = [];
    const validCartEntries = [];
    for (const entry of cartItem) {
      const product = productMap.get(entry?.productId?.toString());
      if (!product) continue;

      validCartEntries.push(entry);
      const availableStock =
        typeof product.stock === "number" ? product.stock : 0;

      cartProduct.push({
        id: product._id,
        name: product.name,
        price: product.price,
        description: product.description,
        image: product.image?.[0] ? [product.image[0]] : [],
        category: product.category,
        sellerId: product.sellerId || product.userID || null,
        sellingPrice: product.sellingPrice ?? null,
        mrpPrice: product.mrpPrice ?? null,
        stock: availableStock,
        inStock: product.inStock ?? availableStock > 0,
        quantity: entry?.quantity,
      });
    }

    if (
      validCartEntries.length !== cartItem.length &&
      req?.user &&
      typeof req.user.save === "function"
    ) {
      req.user.cart = validCartEntries;
      await req.user.save();
    }

    return res.status(200).json({
      success: true,
      cartProduct,
      message: "Data Fetch Successfully!",
      cartCount: cartProduct.length,
    });
  } catch (error) {
    console.error("GetCartItems Error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to fetch cart items right now.",
    });
  }
};

export default getCartItems;
