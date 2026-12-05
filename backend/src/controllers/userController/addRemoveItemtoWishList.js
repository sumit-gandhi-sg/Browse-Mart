import Product from "../../model/productSchema.js";
import mongoose from "mongoose";
import { isValidObjectId } from "../../utility/validation.js";

const addRemoveItemToWishList = async (req, res) => {
  try {
    const activeUser = req?.user;
    const { productId } = req?.body || {};

    if (!isValidObjectId(productId)) {
      return res.status(400).json({
        success: false,
        message: "Valid product ID is required.",
      });
    }

    const isProductExist = await Product.findOne({
      _id: new mongoose.Types.ObjectId(productId),
      isHide: { $ne: true },
    });

    if (!isProductExist) {
      return res.status(404).json({
        success: false,
        message: "Product Not Found",
      });
    }

    const isAlreadyExist = activeUser?.wishlist?.some(
      (item) => item?.productId?.toString() === productId.toString()
    );

    if (isAlreadyExist) {
      activeUser.wishlist = activeUser.wishlist.filter(
        (item) => item?.productId?.toString() !== productId.toString()
      );
      await activeUser.save();
      return res.status(200).json({
        success: true,
        isRemoved: true,
        message: "Item Removed from Shopping List!",
      });
    }

    activeUser.wishlist.push({ productId });
    await activeUser.save();

    return res.status(201).json({
      success: true,
      isItem: true,
      isRemoved: false,
      message: "Added Successfully!",
    });
  } catch (error) {
    console.error("Wishlist Error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

export default addRemoveItemToWishList;
