const trimStr = (val) =>
  typeof val === "string" || typeof val === "number"
    ? val.toString().trim()
    : "";

const normalizeAddress = (shippingAddress = {}) => ({
  addressLine1: trimStr(shippingAddress?.addressLine1),
  addressLine2:
    trimStr(shippingAddress?.addressLine2) ||
    trimStr(shippingAddress?.adressLine2),
  state: trimStr(shippingAddress?.state),
  city: trimStr(shippingAddress?.city),
  pinCode: trimStr(shippingAddress?.pinCode),
  country: trimStr(shippingAddress?.country),
});

const isAddressValid = (shippingAddress = {}) =>
  Boolean(
    shippingAddress?.addressLine1 &&
      shippingAddress?.state &&
      shippingAddress?.city &&
      shippingAddress?.pinCode &&
      shippingAddress?.country
  );

const updateShippingAddress = async (req, res) => {
  try {
    const activeUser = req.user;
    const { shippingAddress } = req.body || {};

    if (!shippingAddress || typeof shippingAddress !== "object") {
      return res
        .status(400)
        .json({ message: "Shipping address object is required" });
    }

    const normalizedAddress = normalizeAddress(shippingAddress);

    if (!isAddressValid(normalizedAddress)) {
      return res
        .status(400)
        .json({ message: "Complete shipping address is required" });
    }

    activeUser.shippingAddress = normalizedAddress;
    await activeUser.save();

    return res.status(200).json({
      message: "Shipping address updated successfully",
      shippingAddress: activeUser.shippingAddress,
    });
  } catch (error) {
    console.error("Failed to update shipping address", error);
    return res.status(500).json({ message: "Internal Server Error" });
  }
};

export default updateShippingAddress;
