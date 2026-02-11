
-- =================================================================
-- PERFORMANCE OPTIMIZATION: FOREIGN KEY INDEXES
-- Fixes: unindexed_foreign_keys
-- =================================================================

-- 1. Audit Logs
CREATE INDEX IF NOT EXISTS idx_audit_logs_user_id ON public.audit_logs(user_id);

-- 2. Authorizations
CREATE INDEX IF NOT EXISTS idx_authorizations_client_id ON public.authorizations(client_id);

-- 3. Behavior Logs
CREATE INDEX IF NOT EXISTS idx_behavior_logs_session_id ON public.behavior_logs(session_id);
CREATE INDEX IF NOT EXISTS idx_behavior_logs_logged_by ON public.behavior_logs(logged_by);

-- 4. Claims
CREATE INDEX IF NOT EXISTS idx_claims_session_id ON public.claims(session_id);

-- 5. Clients
CREATE INDEX IF NOT EXISTS idx_clients_primary_payer_id ON public.clients(primary_payer_id);

-- 6. EVV Logs
CREATE INDEX IF NOT EXISTS idx_evv_logs_session_id ON public.evv_logs(session_id);

-- 7. Sessions
CREATE INDEX IF NOT EXISTS idx_sessions_client_id ON public.sessions(client_id);
CREATE INDEX IF NOT EXISTS idx_sessions_staff_id ON public.sessions(staff_id);

-- 8. Targets (Schema assumed from linter report)
CREATE INDEX IF NOT EXISTS idx_targets_program_id ON public.targets(program_id);

-- 9. Trials (Schema assumed from linter report)
CREATE INDEX IF NOT EXISTS idx_trials_target_id ON public.trials(target_id);
CREATE INDEX IF NOT EXISTS idx_trials_recorded_by ON public.trials(recorded_by);
