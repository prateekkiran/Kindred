
-- =================================================================
-- PERFORMANCE OPTIMIZATION MIGRATION
-- Fixes: auth_rls_initplan, multiple_permissive_policies
-- =================================================================

DO $$
DECLARE
    t text;
    -- List includes tables from previous migrations plus 'profiles' identified in linter report
    tables text[] := ARRAY[
        'trials', 'programs', 'targets', 'audit_logs', 
        'offices', 'sessions', 'payers', 'clients', 
        'authorizations', 'staff', 'behavior_logs', 
        'claims', 'evv_logs', 'profiles'
    ];
BEGIN
    FOREACH t IN ARRAY tables LOOP
        -- Only proceed if the table actually exists in the database
        IF EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = t) THEN
            
            -- 1. DROP REDUNDANT/SPECIFIC POLICIES (Fixes: multiple_permissive_policies)
            -- We drop specific named policies flagged by the linter that overlap with our general access policy.
            -- Using dynamic SQL with exception handling to avoid errors if they don't exist.
            
            BEGIN
                EXECUTE format('DROP POLICY IF EXISTS "Staff can view/edit trials" ON public.%I;', t);
            EXCEPTION WHEN OTHERS THEN NULL; END;
            
            BEGIN
                EXECUTE format('DROP POLICY IF EXISTS "Staff can view their own profile" ON public.%I;', t);
            EXCEPTION WHEN OTHERS THEN NULL; END;

            BEGIN
                EXECUTE format('DROP POLICY IF EXISTS "Staff can view profiles of colleagues" ON public.%I;', t);
            EXCEPTION WHEN OTHERS THEN NULL; END;

            -- 2. RE-CREATE OPTIMIZED GENERAL POLICY (Fixes: auth_rls_initplan)
            -- We first drop the un-optimized version created in previous steps.
            EXECUTE format('DROP POLICY IF EXISTS "Authenticated users full access" ON public.%I;', t);

            -- We create the new policy using `(select auth.role())`. 
            -- The parentheses force Postgres to execute the auth check ONCE per query (InitPlan),
            -- rather than once per row, drastically improving performance on larger datasets.
            EXECUTE format('
                CREATE POLICY "Authenticated users full access" 
                ON public.%I 
                FOR ALL 
                TO authenticated 
                USING ((select auth.role()) = ''authenticated'') 
                WITH CHECK ((select auth.role()) = ''authenticated'');
            ', t);
            
            RAISE NOTICE 'Applied performance optimizations to table: %', t;
        END IF;
    END LOOP;
END $$;
