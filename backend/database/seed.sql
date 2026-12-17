
-- Sample data for Expense and Budget Tracker
-- Replace the placeholder with the real Supabase Auth user ID.
-- This script avoids inserting the same sample expenses twice.

WITH sample_user AS (
    SELECT 'dc8b82cf-8416-4d00-8259-25535ed00038'::uuid AS user_id
),
category_input (name, monthly_budget) AS (
    VALUES
        ('Groceries', 300000.00::numeric),
        ('Transport', 100000.00::numeric),
        ('Utilities', 150000.00::numeric),
        ('Education', 200000.00::numeric),
        ('Health', 100000.00::numeric)
),
saved_categories AS (
    INSERT INTO public.categories (user_id, name, monthly_budget)
    SELECT u.user_id, c.name, c.monthly_budget
    FROM category_input c
    CROSS JOIN sample_user u
    ON CONFLICT (user_id, name)
    DO UPDATE SET monthly_budget = EXCLUDED.monthly_budget
    RETURNING id, user_id, name
),
expense_input (category_name, amount, spent_on, note) AS (
    VALUES
        ('Groceries', 45000.00::numeric, DATE '2026-11-02', 'Weekly food shopping'),
        ('Groceries', 35000.00::numeric, DATE '2026-11-08', 'Market purchases'),
        ('Groceries', 25000.00::numeric, DATE '2026-11-15', 'Household food'),
        ('Transport', 15000.00::numeric, DATE '2026-11-03', 'Bus and taxi fares'),
        ('Transport', 12000.00::numeric, DATE '2026-11-10', 'Transport to university'),
        ('Utilities', 40000.00::numeric, DATE '2026-11-05', 'Electricity payment'),
        ('Utilities', 20000.00::numeric, DATE '2026-11-12', 'Water bill'),
        ('Education', 50000.00::numeric, DATE '2026-11-06', 'Learning materials'),
        ('Education', 30000.00::numeric, DATE '2026-11-16', 'Internet for studies'),
        ('Health', 25000.00::numeric, DATE '2026-11-18', 'Medical expenses')
)
INSERT INTO public.expenses (user_id, category_id, amount, spent_on, note)
SELECT
    u.user_id,
    c.id,
    e.amount,
    e.spent_on,
    e.note
FROM expense_input e
JOIN saved_categories c ON c.name = e.category_name
CROSS JOIN sample_user u
WHERE NOT EXISTS (
    SELECT 1
    FROM public.expenses existing
    WHERE existing.user_id = u.user_id
      AND existing.category_id = c.id
      AND existing.spent_on = e.spent_on
      AND existing.note = e.note
      AND existing.amount = e.amount
);
