import Category from "../../model/categorySchema.js";
import Product from "../../model/productSchema.js";
import { isValidObjectId } from "../../utility/validation.js";

const updateCategory = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, parentCategory } = req.body || {};

    if (!isValidObjectId(id)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid category ID" });
    }

    const categoryToUpdate = await Category.findById(id);
    if (!categoryToUpdate) {
      return res
        .status(404)
        .json({ success: false, message: "Category not found" });
    }

    const trimmedName =
      typeof name === "string" ? name.trim() : categoryToUpdate.name;
    if (!trimmedName) {
      return res
        .status(400)
        .json({ success: false, message: "Category name cannot be empty" });
    }

    if (trimmedName.toLowerCase() !== categoryToUpdate.name) {
      const existingCategory = await Category.findOne({
        name: trimmedName.toLowerCase(),
      });
      if (existingCategory) {
        return res
          .status(400)
          .json({ success: false, message: "Category name already exists" });
      }
    }

    let nextParentCategory = categoryToUpdate.parentCategory;
    if (parentCategory !== undefined) {
      if (parentCategory === null || parentCategory === "") {
        if (categoryToUpdate.parentCategory) {
          return res.status(400).json({
            success: false,
            message:
              "Relationship restriction: Parent category cannot be removed once established.",
          });
        }
        nextParentCategory = null;
      } else {
        if (!isValidObjectId(parentCategory)) {
          return res
            .status(400)
            .json({ success: false, message: "Invalid parent category ID" });
        }
        if (parentCategory === id) {
          return res.status(400).json({
            success: false,
            message: "A category cannot be its own parent.",
          });
        }
        if (
          categoryToUpdate.parentCategory &&
          categoryToUpdate.parentCategory.toString() !== parentCategory.toString()
        ) {
          return res.status(400).json({
            success: false,
            message:
              "Relationship restriction: Parent category cannot be changed once established.",
          });
        }
        if (!categoryToUpdate.parentCategory) {
          const [hasChildren, hasProducts, parentDoc] = await Promise.all([
            Category.exists({ parentCategory: id }),
            Product.exists({ category: id }),
            Category.findById(parentCategory),
          ]);
          if (hasChildren || hasProducts) {
            return res.status(400).json({
              success: false,
              message:
                "Cannot convert a main category with subcategories or products into a subcategory.",
            });
          }
          if (!parentDoc) {
            return res.status(404).json({
              success: false,
              message: "Parent category not found",
            });
          }
          if (parentDoc.parentCategory) {
            return res.status(400).json({
              success: false,
              message:
                "Subcategories cannot be nested more than two levels deep.",
            });
          }
        }
        nextParentCategory = parentCategory;
      }
    }

    const updatedCategory = await Category.findByIdAndUpdate(
      id,
      {
        name: trimmedName,
        description:
          typeof description === "string"
            ? description.trim()
            : categoryToUpdate.description,
        parentCategory: nextParentCategory,
      },
      { new: true, runValidators: true }
    );

    return res.status(200).json({
      success: true,
      message: "Category updated successfully",
      category: updatedCategory,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res
        .status(400)
        .json({ success: false, message: "Category name already exists" });
    }
    console.error("Error in updateCategory Controller", error);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error" });
  }
};

export default updateCategory;
