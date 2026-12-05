import express from "express";
import multer from "multer";

const ALLOWED_IMAGE_MIME = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

const router = express.Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 10 },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_IMAGE_MIME.has(file.mimetype)) {
      return cb(null, true);
    }
    cb(new multer.MulterError("LIMIT_UNEXPECTED_FILE", "image"));
  },
});

import userAuthentication from "../middleware/userAuthentication.js";
import checkUserStatus from "../middleware/checkUserStatus.js";
import sellerAuthentication from "../middleware/sellerAuthentication.js";

import sellerRegistration from "../controllers/sellerController/sellerRegistration.js";
import dashBoard from "../controllers/sellerController/dashBoard.js";
import getAllProductUsingSellerId from "../controllers/sellerController/getAllProductUsingSellerId.js";
import productVisibilityToggle from "../controllers/sellerController/productVisibilityToggle.js";
import deleteProduct from "../controllers/sellerController/deleteProduct.js";
import updateProduct from "../controllers/sellerController/updateProduct.js";
import getAllOrdersBySellerId from "../controllers/sellerController/getAllOrdersBySellerId.js";
import updateOrderStatus from "../controllers/sellerController/updateOrderStatus.js";
import getDistinctCustomersBySellerId from "../controllers/sellerController/getDistinctCustomersBySellerId.js";
import getSellerProductById from "../controllers/sellerController/getSellerProductById.js";

router.use(userAuthentication, checkUserStatus);

router.route("/register").post(sellerRegistration);
router.route("/seller-dashboard").get(sellerAuthentication, dashBoard);
router.route("/get-all-product").get(sellerAuthentication, getAllProductUsingSellerId);
router.route("/orders").get(sellerAuthentication, getAllOrdersBySellerId);
router.route("/customers").get(sellerAuthentication, getDistinctCustomersBySellerId);
router.patch("/orders/:id/status", sellerAuthentication, updateOrderStatus);
router.patch("/product/visibilty-toggle/:id", sellerAuthentication, productVisibilityToggle);
router.patch("/product/visibility-toggle/:id", sellerAuthentication, productVisibilityToggle);
router.get("/product/:id", sellerAuthentication, getSellerProductById);
router.delete("/product/:id", sellerAuthentication, deleteProduct);
router.put("/product/:id", sellerAuthentication, upload.array("image"), updateProduct);

export default router;
