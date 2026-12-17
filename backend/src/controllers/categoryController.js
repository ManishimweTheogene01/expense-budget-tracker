
import { supabase } from "../config/supabase.js";

export async function getCategories(req, res, next) {
  try {
    const { data, error } = await req.supabase
      .from("categories")
      .select("id, name, monthly_budget, created_at")
      .order("name", { ascending: true });

    if (error) throw error;

    res.json({
      success: true,
      message: "Categories retrieved successfully.",
      data,
    });
  } catch (error) {
    next(error);
  }
}

export async function createCategory(req, res, next) {
  try {
    const { name, monthly_budget } = req.body;

    if (typeof name !== "string" || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: "Category name is required.",
        code: "VALIDATION_ERROR",
      });
    }

    const budget = Number(monthly_budget);

    if (!Number.isFinite(budget) || budget <= 0) {
      return res.status(400).json({
        success: false,
        message: "Monthly budget must be greater than zero.",
        code: "VALIDATION_ERROR",
      });
    }

    const { data, error } = await req.supabase
      .from("categories")
      .insert({
        user_id: req.user.id,
        name: name.trim(),
        monthly_budget: budget,
      })
      .select()
      .single();

    if (error) {
      if (error.code === "23505") {
        return res.status(409).json({
          success: false,
          message: "You already have a category with this name.",
          code: "CATEGORY_EXISTS",
        });
      }

      throw error;
    }

    res.status(201).json({
      success: true,
      message: "Category created successfully.",
      data,
    });
  } catch (error) {
    next(error);
  }
}

export async function updateCategory(req, res, next) {
  try {
    const { id } = req.params;
    const { name, monthly_budget } = req.body;

    if (typeof name !== "string" || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: "Category name is required.",
        code: "VALIDATION_ERROR",
      });
    }

    const budget = Number(monthly_budget);

    if (!Number.isFinite(budget) || budget <= 0) {
      return res.status(400).json({
        success: false,
        message: "Monthly budget must be greater than zero.",
        code: "VALIDATION_ERROR",
      });
    }

    const { data, error } = await req.supabase
      .from("categories")
      .update({
        name: name.trim(),
        monthly_budget: budget,
      })
      .eq("id", id)
      .select()
      .single();

    if (error) {
      if (error.code === "23505") {
        return res.status(409).json({
          success: false,
          message: "A category with this name already exists.",
          code: "CATEGORY_EXISTS",
        });
      }

      throw error;
    }

    if (!data) {
      return res.status(404).json({
        success: false,
        message: "Category not found.",
        code: "CATEGORY_NOT_FOUND",
      });
    }

    res.json({
      success: true,
      message: "Category updated successfully.",
      data,
    });
  } catch (error) {
    next(error);
  }
}

export async function deleteCategory(req, res, next) {
  try {
    const { id } = req.params;

    const { error } = await req.supabase
      .from("categories")
      .delete()
      .eq("id", id);

    if (error) {
      if (error.code === "23503") {
        return res.status(409).json({
          success: false,
          message: "Cannot delete this category because it has expenses.",
          code: "CATEGORY_HAS_EXPENSES",
        });
      }

      throw error;
    }

    res.json({
      success: true,
      message: "Category deleted successfully.",
    });
  } catch (error) {
    next(error);
  }
}
