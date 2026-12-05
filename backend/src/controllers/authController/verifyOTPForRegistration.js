const verifyOTPForRegistration = async (req, res) => {
  try {
    const foundedUser = req?.user;
    if (!foundedUser || !foundedUser.isVerified) {
      return res.status(400).json({
        success: false,
        message: "Account verification failed.",
      });
    }

    const authToken = foundedUser.generateToken();

    return res.status(201).json({
      success: true,
      message: "Account successfully registered",
      authToken,
      AuthToken: authToken,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

export default verifyOTPForRegistration;
