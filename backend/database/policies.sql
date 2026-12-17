
-- Row Level Security policies
-- Each authenticated user can access only their own records.

CREATE POLICY "Users can view own categories"
ON public.categories
FOR SELECT TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Users can create own categories"
ON public.categories
FOR INSERT TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own categories"
ON public.categories
FOR UPDATE TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own categories"
ON public.categories
FOR DELETE TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Users can view own expenses"
ON public.expenses
FOR SELECT TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Users can create own expenses"
ON public.expenses
FOR INSERT TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own expenses"
ON public.expenses
FOR UPDATE TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own expenses"
ON public.expenses
FOR DELETE TO authenticated
USING (auth.uid() = user_id);
