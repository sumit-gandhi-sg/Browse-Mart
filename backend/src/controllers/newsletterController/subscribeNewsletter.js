import Newsletter from "../../model/newsLetter.js";
import { sendWelcomeEmail } from "../../services/newsletterEmailService.js";
import { normalizeEmail } from "../../utility/validation.js";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const subscribeNewsletter = async (req, res) => {
  try {
    const normalizedEmail = normalizeEmail(req.body?.email);

    if (!normalizedEmail || !EMAIL_REGEX.test(normalizedEmail)) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid email address.",
      });
    }

    const existing = await Newsletter.findOne({ email: normalizedEmail });

    if (existing) {
      if (!existing.isSubscribed) {
        existing.isSubscribed = true;
        await existing.save();
        await sendWelcomeEmail(normalizedEmail, existing.unsubscribeToken).catch(
          console.error
        );
        return res.status(200).json({
          success: true,
          message:
            "Welcome back! You have been re-subscribed to our newsletter.",
        });
      }
      return res.status(200).json({
        success: false,
        already: true,
        message: "This email is already subscribed to our newsletter.",
      });
    }

    const subscriber = await Newsletter.create({ email: normalizedEmail });

    await sendWelcomeEmail(normalizedEmail, subscriber.unsubscribeToken).catch(
      console.error
    );

    return res.status(201).json({
      success: true,
      message: "Successfully subscribed! Check your inbox for a welcome email.",
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(200).json({
        success: false,
        already: true,
        message: "This email is already subscribed to our newsletter.",
      });
    }
    console.error("Subscribe newsletter error:", error);
    return res.status(500).json({
      success: false,
      message: "Server error. Please try again later.",
    });
  }
};

export default subscribeNewsletter;
