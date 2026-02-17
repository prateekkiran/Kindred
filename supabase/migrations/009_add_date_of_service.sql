
-- =================================================================
-- FIX: Add date_of_service to claims
-- =================================================================

ALTER TABLE public.claims 
ADD COLUMN IF NOT EXISTS date_of_service DATE;

-- Index for date-based filtering (Aging Reports)
CREATE INDEX IF NOT EXISTS idx_claims_date_of_service ON public.claims(date_of_service);
