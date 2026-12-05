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
      !Number.isFinite(numericRating) ||
      numericRating < 1 ||
      numericRating > 5 ||
      !trimmedTitle ||
      !trimmedMessage
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid rating (1-5), title, and review message are required",
      });
    }

    const review = await Product.updateOne(
      { _id: productId, isHide: { $ne: true } },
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
