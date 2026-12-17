
import {
  calculateMonthlySpending,
  evaluateBudget,
} from "../services/budgetService.js";

// Get all expenses belonging to the authenticated user.
export async function getExpenses(req, res, next) {
  try {
    const { data, error } = await req.supabase
      .from("expenses")
      .select(`
        id,
        category_id,
        amount,
        spent_on,
        note,
        created_at,
        updated_at,
        categories (
          name,
          monthly_budget
        )
      `)
      .eq("user_id", req.user.id)
      .order("spent_on", { ascending: false });

    if (error) throw error;

    res.json({
      success: true,
      message: "Expenses retrieved successfully.",
      data,
    });
  } catch (error) {
    next(error);
  }
}

// Create a new expense with server-side budget enforcement.
export async function createExpense(req, res, next) {
  try {
    const { category_id, amount, spent_on, note } = req.body;

    const expenseAmount = Number(amount);

    if (
      !category_id ||
      !Number.isFinite(expenseAmount) ||
      expenseAmount <= 0 ||
      !/^\d{4}-\d{2}-\d{2}$/.test(spent_on || "")
    ) {
      return res.status(400).json({
        success: false,
        message: "A valid category, positive amount, and date are required.",
        code: "VALIDATION_ERROR",
      });
    }

    // Find the category belonging to the authenticated user.
    const { data: category, error: categoryError } = await req.supabase
      .from("categories")
      .select("id, name, monthly_budget")
      .eq("id", category_id)
      .eq("user_id", req.user.id)
      .single();

    if (categoryError || !category) {
      return res.status(404).json({
        success: false,
        message: "Category not found.",
        code: "CATEGORY_NOT_FOUND",
      });
    }

    // Calculate the user's current monthly spending in this category.
    const currentSpending = await calculateMonthlySpending(
      req.supabase,
      req.user.id,
      category_id,
      spent_on
    );

    // Enforce the monthly budget.
    const budgetResult = evaluateBudget(
      currentSpending,
      expenseAmount,
      Number(category.monthly_budget)
    );

    if (!budgetResult.allowed) {
      return res.status(422).json({
        success: false,
        message: budgetResult.message,
        code: "BUDGET_LIMIT_REACHED",
        budget: budgetResult,
      });
    }

    // Create the expense only after budget validation succeeds.
    const { data: expense, error } = await req.supabase
      .from("expenses")
      .insert({
        user_id: req.user.id,
        category_id,
        amount: expenseAmount,
        spent_on,
        note: note || null,
      })
      .select(`
        id,
        category_id,
        amount,
        spent_on,
        note,
        created_at,
        categories (
          name,
          monthly_budget
        )
      `)
      .single();

    if (error) throw error;

    res.status(201).json({
      success: true,
      message: budgetResult.message,
      warning: budgetResult.warning,
      budget: budgetResult,
      data: expense,
    });
  } catch (error) {
    next(error);
  }
}

// Update an expense and re-check the destination category's budget.
export async function updateExpense(req, res, next) {
  try {
    const { id } = req.params;
    const { category_id, amount, spent_on, note } = req.body;

    const expenseAmount = Number(amount);

    if (
      !category_id ||
      !Number.isFinite(expenseAmount) ||
      expenseAmount <= 0 ||
      !/^\d{4}-\d{2}-\d{2}$/.test(spent_on || "")
    ) {
      return res.status(400).json({
        success: false,
        message: "A valid category, positive amount, and date are required.",
        code: "VALIDATION_ERROR",
      });
    }

    // Find the existing expense owned by the user.
    const { data: oldExpense, error: oldError } = await req.supabase
      .from("expenses")
      .select("id, category_id, amount, spent_on")
      .eq("id", id)
      .eq("user_id", req.user.id)
      .single();

    if (oldError || !oldExpense) {
      return res.status(404).json({
        success: false,
        message: "Expense not found.",
        code: "EXPENSE_NOT_FOUND",
      });
    }

    // Find the destination category.
    const { data: category, error: categoryError } = await req.supabase
      .from("categories")
      .select("id, name, monthly_budget")
      .eq("id", category_id)
      .eq("user_id", req.user.id)
      .single();

    if (categoryError || !category) {
      return res.status(404).json({
        success: false,
        message: "Category not found.",
        code: "CATEGORY_NOT_FOUND",
      });
    }

    // Calculate spending in the destination category/month,
    // excluding this expense to avoid counting it twice.
    const currentSpending = await calculateMonthlySpending(
      req.supabase,
      req.user.id,
      category_id,
      spent_on,
      id
    );

    const budgetResult = evaluateBudget(
      currentSpending,
      expenseAmount,
      Number(category.monthly_budget)
    );

    if (!budgetResult.allowed) {
      return res.status(422).json({
        success: false,
        message: budgetResult.message,
        code: "BUDGET_LIMIT_REACHED",
        budget: budgetResult,
      });
    }

    const { data: updatedExpense, error } = await req.supabase
      .from("expenses")
      .update({
        category_id,
        amount: expenseAmount,
        spent_on,
        note: note || null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .eq("user_id", req.user.id)
      .select(`
        id,
        category_id,
        amount,
        spent_on,
        note,
        updated_at,
        categories (
          name,
          monthly_budget
        )
      `)
      .single();

    if (error) throw error;

    res.json({
      success: true,
      message: budgetResult.message,
      warning: budgetResult.warning,
      budget: budgetResult,
      data: updatedExpense,
    });
  } catch (error) {
    next(error);
  }
}

// Delete an expense belonging to the authenticated user.
export async function deleteExpense(req, res, next) {
  try {
    const { id } = req.params;

    const { data, error } = await req.supabase
      .from("expenses")
      .delete()
      .eq("id", id)
      .eq("user_id", req.user.id)
      .select("id")
      .maybeSingle();

    if (error) throw error;

    if (!data) {
      return res.status(404).json({
        success: false,
        message: "Expense not found.",
        code: "EXPENSE_NOT_FOUND",
      });
    }

    res.json({
      success: true,
      message: "Expense deleted successfully.",
    });
  } catch (error) {
    next(error);
  }
}
