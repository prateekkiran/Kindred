-- Update existing clients with fictitious guardian info if missing
UPDATE public.clients
SET 
    guardian_name = CASE 
        WHEN guardian_name IS NULL OR guardian_name = 'Unknown' THEN 
            CASE ABS(hashtext(id::text) % 5)
                WHEN 0 THEN 'Robert Miller'
                WHEN 1 THEN 'Linda Garcia'
                WHEN 2 THEN 'William Davis'
                WHEN 3 THEN 'Barbara Rodriguez'
                ELSE 'Jennifer Martinez'
            END
        ELSE guardian_name
    END,
    guardian_relationship = CASE 
        WHEN guardian_relationship IS NULL OR guardian_relationship = 'Unknown' THEN 
            CASE ABS(hashtext(id::text) % 2)
                WHEN 0 THEN 'Father'
                ELSE 'Mother'
            END
        ELSE guardian_relationship
    END,
    phone = CASE 
        WHEN phone IS NULL OR phone = '--' THEN 
            '555-01' || LPAD(ABS(hashtext(id::text) % 100)::text, 2, '0')
        ELSE phone
    END,
    email = CASE 
        WHEN email IS NULL OR email = '--' THEN 
            LOWER(REPLACE(COALESCE(guardian_name, 'guardian'), ' ', '.')) || '@example.com'
        ELSE email
    END
WHERE guardian_name IS NULL OR guardian_name = 'Unknown' OR phone IS NULL OR phone = '--';

-- Fix Authorizations utilization distribution
-- We'll delete existing ones and re-insert to ensure clean distribution for demo
DELETE FROM public.authorizations;

INSERT INTO public.authorizations (id, client_id, payer, service_code, total_hours, used_hours, start_date, end_date, status)
SELECT 
    uuid_generate_v4(),
    id,
    COALESCE(payer_name, 'BlueCross BlueShield'),
    '97153',
    400, -- Fixed total for demo
    CASE (row_number() OVER (ORDER BY name)) % 3
        WHEN 0 THEN 0 -- 0%
        WHEN 1 THEN 200 -- 50%
        WHEN 2 THEN 400 -- 100%
        ELSE 200
    END,
    CURRENT_DATE - INTERVAL '3 months',
    CURRENT_DATE + INTERVAL '3 months',
    'ACTIVE'
FROM public.clients;
