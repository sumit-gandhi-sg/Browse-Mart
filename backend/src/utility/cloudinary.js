import { v2 as cloudinary } from "cloudinary";
import dotenv from "dotenv";
dotenv.config();

cloudinary.config({
  cloud_name:
    process.env.VITE_CLOUDINARY_CLOUD_NAME || process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

/**
 * Uploads a memory buffer (from multer) directly to Cloudinary via stream.
 */
export const uploadImageToCloudinary = (
  fileBuffer,
  folderName = "browsemart-products"
) => {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      { folder: folderName },
      (error, result) => {
        if (error) {
          console.error("Cloudinary Upload Error:", error);
          reject(error);
        } else {
          resolve(result.secure_url);
        }
      }
    );

    uploadStream.end(fileBuffer);
  });
};

/**
 * Extracts public_id from a Cloudinary secure URL and deletes the asset.
 */
export const deleteImageFromCloudinary = async (secureUrl) => {
  try {
    if (typeof secureUrl !== "string" || !secureUrl.includes("/upload/")) {
      return null;
    }

    const afterUpload = secureUrl.split("/upload/")[1];
    if (!afterUpload) return null;

    // Strip optional version segment (e.g., v1234567890/) and query params
    const cleanPath = afterUpload.split("?")[0].replace(/^v\d+\//, "");
    const lastDotIndex = cleanPath.lastIndexOf(".");
    const publicId =
      lastDotIndex > 0 ? cleanPath.slice(0, lastDotIndex) : cleanPath;

    if (!publicId) return null;

    const result = await cloudinary.uploader.destroy(publicId);
    return result;
  } catch (error) {
    console.error("Cloudinary Destroy Error:", error);
    return null;
  }
};
