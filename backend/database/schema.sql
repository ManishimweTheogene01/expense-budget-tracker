
-- Expense and Budget Tracker
-- Database schema

CREATE TABLE IF NOT EXISTS public.categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    monthly_budget NUMERIC(12,2) NOT NULL CHECK (monthly_budget > 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT category_name_not_blank CHECK (TRIM(name) <> ''),
    CONSTRAINT unique_category_per_user UNIQUE (user_id, name),
    CONSTRAINT unique_category_id_user UNIQUE (id, user_id)
);

CREATE TABLE IF NOT EXISTS public.expenses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    category_id UUID NOT NULL,
    amount NUMERIC(12,2) NOT NULL CHECK (amount > 0),
    spent_on DATE NOT NULL,
    note TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT expense_category_user_fk
      FOREIGN KEY (category_id, user_id)
      REFERENCES public.categories(id, user_id)
      ON DELETE RESTRICT
);

-- Indexes for faster queries
CREATE INDEX IF NOT EXISTS idx_categories_user_id
ON public.categories(user_id);

CREATE INDEX IF NOT EXISTS idx_expenses_user_id
ON public.expenses(user_id);

CREATE INDEX IF NOT EXISTS idx_expenses_category_id
ON public.expenses(category_id);

CREATE INDEX IF NOT EXISTS idx_expenses_spent_on
ON public.expenses(spent_on);

CREATE INDEX IF NOT EXISTS idx_expenses_user_date
ON public.expenses(user_id, spent_on);

-- Enable Row Level Security
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;
