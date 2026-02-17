
-- =================================================================
-- RCM ENHANCEMENTS MIGRATION
-- Adds support for Predictive Denials and Autonomous Coding
-- =================================================================

-- 1. ENHANCE CLAIMS TABLE
-- Store AI analysis results to prevent re-running expensive queries
ALTER TABLE public.claims
ADD COLUMN IF NOT EXISTS ai_risk_score INTEGER,
ADD COLUMN IF NOT EXISTS ai_risk_reason TEXT,
ADD COLUMN IF NOT EXISTS denial_prediction JSONB; -- Stores { reason, suggestedAction, confidenceScore, rootCauseCategory }

-- 2. ENHANCE SESSIONS TABLE
-- Support for sophisticated coding (modifiers) and AI reasoning logs
ALTER TABLE public.sessions
ADD COLUMN IF NOT EXISTS modifiers TEXT[] DEFAULT '{}',
ADD COLUMN IF NOT EXISTS coding_reasoning TEXT;

-- 3. INDEXES FOR ANALYTICS
-- Allow filtering claims by risk score for "At Risk" worklists
CREATE INDEX IF NOT EXISTS idx_claims_ai_risk_score ON public.claims(ai_risk_score);
-- Allow filtering by status to quickly find DENIED claims for AI processing
CREATE INDEX IF NOT EXISTS idx_claims_status ON public.claims(status);

-- 4. PERMISSIONS (Explicitly refresh permissions for new columns)
GRANT ALL ON public.claims TO authenticated;
GRANT ALL ON public.sessions TO authenticated;
