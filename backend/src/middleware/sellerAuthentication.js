const sellerAuthentication = (req, res, next) => {
  const foundedUser = req?.user;
  if (foundedUser?.userType !== "seller" || !foundedUser?.sellerId) {
    return res.status(403).json({
      success: false,
      message: "You don't have access to seller features. Kindly register as a Seller.",
    });
  }
  next();
};

export default sellerAuthentication;
