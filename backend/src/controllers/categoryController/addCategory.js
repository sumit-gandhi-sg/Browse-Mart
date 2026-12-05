import Category from "../../model/categorySchema.js";
import { isValidObjectId } from "../../utility/validation.js";

const addCategory = async (req, res) => {
  try {
    const { name, description, parentCategory } = req.body || {};

    const trimmedName = typeof name === "string" ? name.trim() : "";
    if (!trimmedName) {
      return res
        .status(400)
        .json({ success: false, message: "Category name is required" });
    }

    const existingCategory = await Category.findOne({
      name: trimmedName.toLowerCase(),
    });
    if (existingCategory) {
      return res
        .status(400)
        .json({ success: false, message: "Category name already exists" });
    }

    if (parentCategory) {
      if (!isValidObjectId(parentCategory)) {
        return res
          .status(400)
          .json({ success: false, message: "Invalid parent category ID" });
      }
      const parent = await Category.findById(parentCategory);
      if (!parent) {
        return res
          .status(404)
          .json({ success: false, message: "Parent category not found" });
      }
      if (parent.parentCategory) {
        return res.status(400).json({
          success: false,
          message: "Subcategories cannot be nested more than two levels deep",
        });
      }
    }

    const newCategory = new Category({
      name: trimmedName,
      description: typeof description === "string" ? description.trim() : "",
      parentCategory: parentCategory || null,
    });

    await newCategory.save();

    return res.status(201).json({
      success: true,
      message: "Category created successfully",
      category: newCategory,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res
        .status(400)
        .json({ success: false, message: "Category name already exists" });
    }
    console.error("Error in addCategory Controller", error);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error" });
  }
};

export default addCategory;
