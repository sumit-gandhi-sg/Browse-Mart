import express from "express";
import rateLimit from "express-rate-limit";
import userAuthentication from "../middleware/userAuthentication.js";
import checkUserStatus from "../middleware/checkUserStatus.js";
import adminAuthentication from "../middleware/adminAuthentication.js";

import subscribeNewsletter from "../controllers/newsletterController/subscribeNewsletter.js";
import unsubscribeNewsletter from "../controllers/newsletterController/unsubscribeNewsletter.js";
import sendNewsletter from "../controllers/newsletterController/sendNewsletter.js";
import getSubscribers from "../controllers/newsletterController/getSubscribers.js";

const router = express.Router();

const subscribeLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many subscription requests. Please try again later.",
  },
});

// Public Routes
router.post("/subscribe", subscribeLimiter, subscribeNewsletter);
router.get("/unsubscribe", unsubscribeNewsletter);

// Admin Protected Routes
router.use(userAuthentication);
router.use(checkUserStatus);
router.use(adminAuthentication);

router.post("/send", sendNewsletter);
router.get("/subscribers", getSubscribers);

export default router;
