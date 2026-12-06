-- ROBO Ecosystem — Phase 1 Baseline Infrastructure Migration
-- Establishes shared database utilities without introducing speculative business tables.

-- Reusable trigger function to keep `updated_at` accurate on every UPDATE,
-- including raw SQL updates performed outside Prisma Client.
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;
