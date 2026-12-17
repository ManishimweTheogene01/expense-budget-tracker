
export async function getMonthlyAnalytics(req, res, next) {
  try {
    const month = req.query.month;

    // If no month is provided, use the current month.
    const selectedMonth =
      month || new Date().toISOString().slice(0, 7);

    // Validate the month format.
    if (!/^\d{4}-\d{2}$/.test(selectedMonth)) {
      return res.status(400).json({
        success: false,
        message: "Month must be in YYYY-MM format.",
        code: "INVALID_MONTH",
      });
    }

    const [year, monthNumber] = selectedMonth.split("-").map(Number);

    if (monthNumber < 1 || monthNumber > 12) {
      return res.status(400).json({
        success: false,
        message: "Invalid month.",
        code: "INVALID_MONTH",
      });
    }

    const startDate = `${selectedMonth}-01`;

    const lastDay = new Date(year, monthNumber, 0).getDate();

    const endDate =
      `${selectedMonth}-${String(lastDay).padStart(2, "0")}`;

    const { data: expenses, error } = await req.supabase
      .from("expenses")
      .select(`
        category_id,
        amount,
        categories (
          name,
          monthly_budget
        )
      `)
      .eq("user_id", req.user.id)
      .gte("spent_on", startDate)
      .lte("spent_on", endDate);

    if (error) throw error;

    // Group spending by category.
    const grouped = {};

    for (const expense of expenses || []) {
      const categoryId = expense.category_id;
      const category = expense.categories;

      if (!grouped[categoryId]) {
        grouped[categoryId] = {
          category_id: categoryId,
          category_name: category?.name || "Unknown",
          monthly_budget: Number(category?.monthly_budget || 0),
          total_spent: 0,
          expense_count: 0,
        };
      }

      grouped[categoryId].total_spent += Number(expense.amount);
      grouped[categoryId].expense_count += 1;
    }

    const categories = Object.values(grouped).map((item) => ({
      ...item,
      remaining_budget: item.monthly_budget - item.total_spent,
      usage_percentage:
        item.monthly_budget > 0
          ? Number(
              ((item.total_spent / item.monthly_budget) * 100).toFixed(2)
            )
          : 0,
    }));

    const totalSpent = categories.reduce(
      (total, item) => total + item.total_spent,
      0
    );

    res.json({
      success: true,
      message: "Monthly analytics retrieved successfully.",
      data: {
        month: selectedMonth,
        total_spent: totalSpent,
        categories,
      },
    });
  } catch (error) {
    next(error);
  }
}
