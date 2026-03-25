-- Add notes column to authorizations table
ALTER TABLE public.authorizations ADD COLUMN IF NOT EXISTS notes TEXT;
