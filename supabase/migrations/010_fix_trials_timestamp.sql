
-- =================================================================
-- FIX: Convert trials.timestamp to BIGINT (Epoch)
-- =================================================================

DO $$
BEGIN
    -- Check if the column exists and is currently a timestamp with time zone
    IF EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = 'trials' 
        AND column_name = 'timestamp' 
        AND data_type = 'timestamp with time zone'
    ) THEN
        -- 1. Drop the default value (e.g., now()) to prevent casting errors
        ALTER TABLE public.trials ALTER COLUMN timestamp DROP DEFAULT;

        -- 2. Execute the conversion using EXTRACT(EPOCH FROM ...)
        ALTER TABLE public.trials
        ALTER COLUMN timestamp TYPE BIGINT
        USING extract(epoch from timestamp)::bigint;
    END IF;
END $$;
