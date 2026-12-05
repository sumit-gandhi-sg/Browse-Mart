import Product from "../../model/productSchema.js";

const getCartItems = async (req, res) => {
  try {
    const cartProduct = [];
    const cartItem = req?.user?.cart || [];
    for (let i = 0; i < cartItem.length; i++) {
      const product = await Product.findOne({
        _id: cartItem[i]?.productId,
        isHide: { $ne: true },
      });
      if (!product) continue;

      const filteredProductData = {
        id: product._id,
        name: product.name,
        price: product.price,
        description: product.description,
        image: product.image?.[0] ? [product.image[0]] : [],
        category: product.category,
        sellerId: product.sellerId || product.userID || null,
        sellingPrice: product.sellingPrice ?? null,
        mrpPrice: product.mrpPrice ?? null,
      };

      cartProduct.push({
        ...filteredProductData,
        quantity: cartItem[i]?.quantity,
      });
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
