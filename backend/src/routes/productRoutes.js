import express from "express";
import multer from "multer";

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() });

import addProduct from "../controllers/productController/addProduct.js";
import getAllProduct from "../controllers/productController/getAllProduct.js";
import getProductById from "../controllers/productController/getProductById.js";
import getRelatedProduct from "../controllers/productController/getRelatedProduct.js";
import submitReview from "../controllers/reviewController/submitReview.js";
import userAuthentication from "../middleware/userAuthentication.js";
import checkUserStatus from "../middleware/checkUserStatus.js";
import sellerAuthentication from "../middleware/sellerAuthentication.js";

router
  .route("/add-product")
  .post(userAuthentication, checkUserStatus, sellerAuthentication, upload.array("image"), addProduct);

router.route("/get-all-products").get(getAllProduct);
router.route("/get-related-product").get(getRelatedProduct);
router.route("/:id").get(getProductById);

router
  .route("/submit-review")
  .post(userAuthentication, checkUserStatus, submitReview);

export default router;
