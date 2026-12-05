import Product from "../../model/productSchema.js";
import { isValidObjectId } from "../../utility/validation.js";

const submitReview = async (req, res) => {
  try {
    const { _id, name } = req.user;
    const { productId, rating, title, message } = req.body || {};

    if (!isValidObjectId(productId)) {
      return res
        .status(400)
        .json({ success: false, message: "Valid product ID is required" });
    }

    const numericRating = Number(rating);
    const trimmedTitle = typeof title === "string" ? title.trim() : "";
    const trimmedMessage = typeof message === "string" ? message.trim() : "";

    if (
      !Number.isInteger(numericRating) ||
      numericRating < 1 ||
      numericRating > 5 ||
      !trimmedTitle ||
      trimmedTitle.length > 150 ||
      !trimmedMessage ||
      trimmedMessage.length > 2000
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid integer rating (1-5), title (<=150 chars), and review message (<=2000 chars) are required",
      });
    }

    const review = await Product.updateOne(
      { _id: productId, isHide: { $ne: true }, "review.userId": { $ne: _id } },
      {
        $push: {
          review: {
            rating: numericRating,
            title: trimmedTitle,
            message: trimmedMessage,
            userId: _id,
            userName: name,
          },
        },
      }
    );

    if (!review.matchedCount) {
      const existing = await Product.findOne({ _id: productId, isHide: { $ne: true } })
        .select("_id")
        .lean();
      if (existing) {
        return res
          .status(409)
          .json({ success: false, message: "You have already reviewed this product" });
      }
      return res
        .status(404)
        .json({ success: false, message: "Product not found" });
    }

    return res
      .status(200)
      .json({ success: true, message: "Review submitted successfully" });
  } catch (err) {
    console.error("SubmitReview Error:", err);
    return res.status(500).json({ success: false, message: "Server Error" });
  }
};

export default submitReview;
