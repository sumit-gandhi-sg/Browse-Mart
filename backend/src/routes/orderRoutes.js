import express from "express";
const router = express.Router();

import userAuthentication from "../middleware/userAuthentication.js";
import checkUserStatus from "../middleware/checkUserStatus.js";
import submitOrder from "../controllers/orderController/submitOrder.js";
import getAllOrderByUserId from "../controllers/orderController/getAllOrderByUserId.js";
import getOrderById from "../controllers/orderController/getOrderById.js";

router.use(userAuthentication, checkUserStatus);

router.route("/submit-order").post(submitOrder);
router.route("/get-all-order").post(getAllOrderByUserId);
router.route("/get-order-details-by-id").post(getOrderById);

export default router;
