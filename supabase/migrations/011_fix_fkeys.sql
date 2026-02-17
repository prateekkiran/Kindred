
-- =================================================================
-- FIX: Foreign Keys referencing 'profiles' instead of 'staff'
-- =================================================================

DO $$
BEGIN
    -- 1. Fix TRIALS table
    -- Drop existing constraint if it exists (regardless of what it points to)
    IF EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'trials_recorded_by_fkey' 
        AND table_name = 'trials'
    ) THEN
        ALTER TABLE public.trials DROP CONSTRAINT trials_recorded_by_fkey;
    END IF;

    -- Add correct constraint referencing public.staff
    ALTER TABLE public.trials 
    ADD CONSTRAINT trials_recorded_by_fkey 
    FOREIGN KEY (recorded_by) 
    REFERENCES public.staff(id) 
    ON DELETE SET NULL;

    -- 2. Fix BEHAVIOR_LOGS table (Proactive fix)
    -- Ensure behavior logs also point to staff, avoiding similar errors
    IF EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'behavior_logs_logged_by_fkey' 
        AND table_name = 'behavior_logs'
    ) THEN
        ALTER TABLE public.behavior_logs DROP CONSTRAINT behavior_logs_logged_by_fkey;
    END IF;

    ALTER TABLE public.behavior_logs 
    ADD CONSTRAINT behavior_logs_logged_by_fkey 
    FOREIGN KEY (logged_by) 
    REFERENCES public.staff(id) 
    ON DELETE SET NULL;

END $$;
