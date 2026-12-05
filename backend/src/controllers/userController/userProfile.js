const userProfile = async (req, res) => {
  try {
    const foundedUser = req.user;
    const userDetail = {
      id: foundedUser?._id,
      name: foundedUser?.name,
      email: foundedUser?.email,
      phoneNumber: foundedUser?.phoneNumber,
      profilePic: foundedUser?.profilePic,
      userType: foundedUser?.userType,
      sellerId: foundedUser?.sellerId || null,
      address: foundedUser?.address,
      shippingAddress: foundedUser?.shippingAddress,
      cartCount: foundedUser?.cart?.length || 0,
      hasPassword: foundedUser?.hasPassword ?? true,
      googleId: foundedUser?.googleId || null,
    };
    return res.status(200).json({ message: "data Found", userDetail });
  } catch (error) {
    console.error("Can't get user Detail", error);
    return res.status(500).json({ message: "Internal Server Error" });
  }
};

export default userProfile;
