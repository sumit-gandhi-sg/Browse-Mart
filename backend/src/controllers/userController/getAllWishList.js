import Product from "../../model/productSchema.js";
import { parsePagination } from "../../utility/validation.js";

const getAllWishList = async (req, res) => {
  try {
    const { page: currentPage, limit } = parsePagination(
      req?.body?.page ?? req?.query?.page,
      req?.body?.limit ?? req?.query?.limit,
      10,
      50
    );

    const wishList = req.user?.wishlist || [];

    if (wishList.length === 0) {
      return res.status(200).json({
        success: true,
        message: "WishList is empty",
        wishListProducts: [],
        totalWishListProducts: 0,
        totalPages: 1,
        currentPage: 1,
        startProductIndex: 0,
        endProductIndex: 0,
      });
    }

    const rawIds = wishList.map((item) => item?.productId).filter(Boolean);
    const activeProducts = await Product.find({
      _id: { $in: rawIds },
      isHide: { $ne: true },
    }).populate("category", "name");

    const productMap = new Map(
      activeProducts.map((product) => [product._id.toString(), product])
    );

    const validWishlistEntries = wishList.filter((item) =>
      productMap.has(item?.productId?.toString())
    );

    const totalWishListProducts = validWishlistEntries.length;
    const totalPages = Math.max(1, Math.ceil(totalWishListProducts / limit));
    const safePage = Math.min(currentPage, totalPages);
    const skip = (safePage - 1) * limit;
    const paginatedWishList = validWishlistEntries.slice(skip, skip + limit);

    const wishListProducts = paginatedWishList.map((item) => {
      const product = productMap.get(item.productId.toString());
      return {
        id: product._id,
        name: product.name,
        price: product.price,
        description: product.description,
        image: product.image?.[0],
        category: product.category,
        stock: product.stock,
        mrpPrice: product.mrpPrice,
        sellingPrice: product.sellingPrice,
      };
    });

    return res.status(200).json({
      success: true,
      message: "WishList Products",
      wishListProducts,
      totalWishListProducts,
      totalPages,
      currentPage: safePage,
      startProductIndex: totalWishListProducts > 0 ? skip + 1 : 0,
      endProductIndex: Math.min(
        skip + paginatedWishList.length,
        totalWishListProducts
      ),
    });
  } catch (error) {
    console.error("GetAllWishList Error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

export default getAllWishList;
