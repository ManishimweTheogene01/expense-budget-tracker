
export function getMonthRange(dateString) {
  const date = new Date(`${dateString}T00:00:00`);

  if (Number.isNaN(date.getTime())) {
    throw new Error("Invalid expense date.");
  }

  const year = date.getFullYear();
  const month = date.getMonth();

  const start = `${year}-${String(month + 1).padStart(2, "0")}-01`;

  const lastDay = new Date(year, month + 1, 0).getDate();

  const end = `${year}-${String(month + 1).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`;

  return { start, end };
}

export async function calculateMonthlySpending(
  supabase,
  userId,
  categoryId,
  dateString,
  excludeExpenseId = null
) {
  const { start, end } = getMonthRange(dateString);

  let query = supabase
    .from("expenses")
    .select("amount")
    .eq("user_id", userId)
    .eq("category_id", categoryId)
    .gte("spent_on", start)
    .lte("spent_on", end);

  if (excludeExpenseId) {
    query = query.neq("id", excludeExpenseId);
  }

  const { data, error } = await query;

  if (error) throw error;

  return (data || []).reduce(
    (total, expense) => total + Number(expense.amount),
    0
  );
}

export function evaluateBudget(currentSpending, newAmount, monthlyBudget) {
  const projectedSpending = currentSpending + newAmount;
  const usagePercentage = (projectedSpending / monthlyBudget) * 100;

  if (usagePercentage >= 100) {
    return {
      allowed: false,
      warning: true,
      currentSpending,
      projectedSpending,
      monthlyBudget,
      usagePercentage,
      message: "Expense rejected. This would reach or exceed your monthly budget.",
    };
  }

  if (usagePercentage >= 80) {
    return {
      allowed: true,
      warning: true,
      currentSpending,
      projectedSpending,
      monthlyBudget,
      usagePercentage,
      message: "Warning: You have used at least 80% of your monthly budget.",
    };
  }

  return {
    allowed: true,
    warning: false,
    currentSpending,
    projectedSpending,
    monthlyBudget,
    usagePercentage,
    message: "Expense accepted. Budget is within a safe range.",
  };
}
