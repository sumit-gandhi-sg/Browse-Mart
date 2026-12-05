import Product from "../../model/productSchema.js";
import { isValidObjectId } from "../../utility/validation.js";

const getRelatedProduct = async (req, res) => {
  try {
    const { category, productId } = req?.query || {};
    if (!isValidObjectId(productId)) {
      return res.status(400).json({ message: "Invalid product ID" });
    }

    if (!isValidObjectId(category)) {
      return res.status(200).json({ message: "data fetched", product: [] });
    }

    const products = await Product.find({
      category,
      _id: { $ne: productId },
      isHide: { $ne: true },
    })
      .select("name price mrpPrice sellingPrice description image category stock review.rating")
      .populate("category subCategory")
      .limit(5)
      .lean();

    const modifiedProducts = products.map((product) => {
      let totalStarRating = 0;
      const reviewCount = product?.review?.length || 0;
      product?.review?.forEach((review) => {
        totalStarRating += review?.rating || 0;
      });
      return {
        id: product._id,
        name: product.name,
        price: product.price,
        mrpPrice: product.mrpPrice,
        sellingPrice: product.sellingPrice,
        description: product.description,
        image: product.image?.[0],
        category: product.category,
        stock: product.stock,
        rating: reviewCount > 0 ? Number(totalStarRating / reviewCount) : 0,
        ratingNumber: reviewCount || null,
      };
    });

    return res.status(200).json({ message: "data fetched", product: modifiedProducts });
  } catch (error) {
    console.error("GetRelatedProduct Error:", error?.message);
    return res
      .status(500)
      .json({ message: "Internal server error" });
  }
};

export default getRelatedProduct;
