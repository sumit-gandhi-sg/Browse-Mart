import express from "express";
import rateLimit from "express-rate-limit";
const router = express.Router();

const passwordChangeLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many password update attempts. Please try again later.",
  },
});

import userAuthentication from "../middleware/userAuthentication.js";
import checkUserStatus from "../middleware/checkUserStatus.js";

import userProfile from "../controllers/userController/userProfile.js";
import changePassword from "../controllers/userController/changePassword.js";
import updateProfile from "../controllers/userController/updateProfile.js";
import addToCart from "../controllers/userController/addToCart.js";
import getCartItems from "../controllers/userController/getCartItems.js";
import updateCart from "../controllers/userController/updateCart.js";
import addRemoveItemToWishList from "../controllers/userController/addRemoveItemtoWishList.js";
import getAllWishList from "../controllers/userController/getAllWishList.js";
import updateShippingAddress from "../controllers/userController/updateShippingAddress.js";
import setPassword from "../controllers/userController/setPassword.js";

router.use(userAuthentication, checkUserStatus);

router.route("/profile").post(userProfile);
router.route("/change-password").post(passwordChangeLimiter, changePassword);
router.route("/update-profile").post(updateProfile);
router.route("/update-shipping-address").post(updateShippingAddress);
router.route("/add-to-cart").post(addToCart);
router.route("/get-cart-items").post(getCartItems);
router.route("/update-cart").post(updateCart);
router.route("/add-to-wishlist").post(addRemoveItemToWishList);
router.route("/get-wishlist").post(getAllWishList);
router.route("/set-password").post(passwordChangeLimiter, setPassword);

export default router;
