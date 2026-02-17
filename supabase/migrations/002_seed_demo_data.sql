
-- =================================================================
-- SEED DATA SCRIPT (RESET & POPULATE)
-- Generates 90 days of history for Analytics Verification
-- =================================================================

-- 1. EXTENSIONS
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. CLEANUP
TRUNCATE TABLE public.trials, public.behavior_logs, public.claims, public.evv_logs, public.sessions, public.authorizations, public.targets, public.programs, public.clients, public.staff, public.payers, public.offices CASCADE;

-- 3. REFERENCE DATA (Offices, Payers, Staff)

-- OFFICES
INSERT INTO public.offices (id, name, address, timezone) VALUES
(uuid_generate_v4(), 'North County Clinic', '123 Medical Center Dr', 'America/Chicago'),
(uuid_generate_v4(), 'Downtown Center', '450 Main St', 'America/Chicago');

-- PAYERS
INSERT INTO public.payers (id, name, type, filing_limit_days) VALUES
(uuid_generate_v4(), 'BlueCross BlueShield', 'COMMERCIAL', 90),
(uuid_generate_v4(), 'Medicaid', 'MEDICAID', 365),
(uuid_generate_v4(), 'UnitedHealth', 'COMMERCIAL', 180);

-- STAFF
INSERT INTO public.staff (id, name, role, burnout_score, weekly_hours_cap, email) VALUES
(uuid_generate_v4(), 'Sarah L.', 'RBT', 25, 40, 'sarah@kindred.app'),
(uuid_generate_v4(), 'Mike T.', 'RBT', 82, 35, 'mike@kindred.app'),
(uuid_generate_v4(), 'Jessica R.', 'RBT', 45, 30, 'jessica@kindred.app'),
(uuid_generate_v4(), 'Dr. Smith', 'BCBA', 60, 50, 'dr.smith@kindred.app');

-- CLIENTS
INSERT INTO public.clients (id, name, diagnosis, payer_name, status, office_ids) VALUES
(uuid_generate_v4(), 'Liam J.', 'ASD Level 2', 'BlueCross BlueShield', 'ACTIVE', ARRAY[(SELECT id FROM public.offices LIMIT 1)]),
(uuid_generate_v4(), 'Emma S.', 'ASD Level 1', 'Medicaid', 'ACTIVE', ARRAY[(SELECT id FROM public.offices LIMIT 1)]),
(uuid_generate_v4(), 'Noah B.', 'ASD Level 3', 'UnitedHealth', 'ACTIVE', ARRAY[(SELECT id FROM public.offices LIMIT 1)]);

-- 4. CLINICAL STRUCTURE (Programs & Targets)

INSERT INTO public.programs (id, client_id, name, domain, status)
SELECT uuid_generate_v4(), id, 'Communication', 'Communication', 'ACTIVE' FROM public.clients;

INSERT INTO public.programs (id, client_id, name, domain, status)
SELECT uuid_generate_v4(), id, 'Behavior Reduction', 'Maladaptive', 'ACTIVE' FROM public.clients;

-- Targets for each program
INSERT INTO public.targets (id, program_id, name, type, status)
SELECT uuid_generate_v4(), id, 'Mand for Item', 'DTT', 'IN_PROGRESS' FROM public.programs WHERE name = 'Communication';

INSERT INTO public.targets (id, program_id, name, type, status)
SELECT uuid_generate_v4(), id, 'Non-Compliance', 'FREQUENCY', 'IN_PROGRESS' FROM public.programs WHERE name = 'Behavior Reduction';

-- 5. HISTORICAL SESSION GENERATION (Last 90 Days)
-- This block generates ~200 sessions spread across the last 90 days
INSERT INTO public.sessions (id, client_id, staff_id, start_time, duration_minutes, status, service_code, signed_by_bcba)
SELECT
    uuid_generate_v4(),
    c.id,
    s.id,
    -- Random date in last 90 days at 9AM or 2PM
    (CURRENT_DATE - (random() * 90)::int * INTERVAL '1 day') + (CASE WHEN random() > 0.5 THEN INTERVAL '9 hours' ELSE INTERVAL '14 hours' END),
    120, -- 2 hours
    'COMPLETED',
    '97153',
    (random() > 0.1) -- 90% signed
FROM public.clients c
CROSS JOIN public.staff s
WHERE s.role = 'RBT' -- Only assign RBTs
LIMIT 200;

-- 6. CLAIMS GENERATION
-- One claim per session
INSERT INTO public.claims (id, session_id, amount, status, payer_name, created_at, date_of_service)
SELECT 
    uuid_generate_v4(),
    id,
    (duration_minutes / 15) * 20, -- Rough calc $80/hr
    CASE 
        WHEN random() < 0.7 THEN 'PAID'
        WHEN random() < 0.9 THEN 'SUBMITTED'
        ELSE 'DENIED'
    END,
    'BlueCross BlueShield', -- Simplified
    created_at,
    start_time::date
FROM public.sessions;

-- 7. TRIALS & LOGS (For Charts)
-- Generate 5-10 trials per session
INSERT INTO public.trials (id, session_id, target_id, response, timestamp, recorded_by)
SELECT
    uuid_generate_v4(),
    sess.id,
    t.id,
    CASE WHEN random() > 0.3 THEN 'CORRECT' ELSE 'INCORRECT' END,
    -- FIX: Explicit cast to BIGINT for the timestamp column
    (extract(epoch from sess.start_time) + (random() * 7200))::bigint,
    sess.staff_id
FROM public.sessions sess
JOIN public.programs p ON p.client_id = sess.client_id
JOIN public.targets t ON t.program_id = p.id
WHERE t.type = 'DTT';

-- Stalled Targets Simulation (Failures for specific client)
-- Force 'INCORRECT' for Emma's targets recently
UPDATE public.trials 
SET response = 'INCORRECT' 
FROM public.sessions s, public.clients c
WHERE trials.session_id = s.id 
AND s.client_id = c.id 
AND c.name = 'Emma S.'
AND s.start_time > (NOW() - INTERVAL '14 days');

-- 8. AUTHORIZATIONS
INSERT INTO public.authorizations (id, client_id, payer, service_code, total_hours, used_hours, start_date, end_date, status)
SELECT 
    uuid_generate_v4(),
    id,
    payer_name,
    '97153',
    1000,
    floor(random() * 800),
    '2024-01-01',
    '2024-12-31',
    'ACTIVE'
FROM public.clients;
