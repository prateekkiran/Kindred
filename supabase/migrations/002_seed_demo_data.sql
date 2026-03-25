
-- =================================================================
-- SEED DATA SCRIPT (RESET & POPULATE)
-- =================================================================

-- 1. Enable extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. TEARDOWN (Drop existing tables to ensure clean schema)
DROP TABLE IF EXISTS public.behavior_logs CASCADE;
DROP TABLE IF EXISTS public.claims CASCADE;
DROP TABLE IF EXISTS public.evv_logs CASCADE;
DROP TABLE IF EXISTS public.sessions CASCADE;
DROP TABLE IF EXISTS public.authorizations CASCADE;
DROP TABLE IF EXISTS public.clients CASCADE;
DROP TABLE IF EXISTS public.staff CASCADE;
DROP TABLE IF EXISTS public.payers CASCADE;
DROP TABLE IF EXISTS public.offices CASCADE;
-- Also drop these if they were created manually to ensure clean slate, though we won't re-seed them here as they aren't in original seed logic
DROP TABLE IF EXISTS public.programs CASCADE;
DROP TABLE IF EXISTS public.targets CASCADE;
DROP TABLE IF EXISTS public.trials CASCADE;
DROP TABLE IF EXISTS public.audit_logs CASCADE;

-- 3. SCHEMA CREATION (Fresh copy with all required columns)

CREATE TABLE public.offices (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    address TEXT,
    phone TEXT,
    email TEXT,
    timezone TEXT DEFAULT 'America/New_York',
    status TEXT DEFAULT 'ACTIVE',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now())
);
ALTER TABLE public.offices ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users full access" ON public.offices FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE TABLE public.payers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    type TEXT CHECK (type IN ('COMMERCIAL', 'MEDICAID', 'SCHOOL', 'PRIVATE')),
    payer_id TEXT,
    filing_limit_days INTEGER DEFAULT 90,
    rates JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now())
);
ALTER TABLE public.payers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users full access" ON public.payers FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE TABLE public.staff (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    role TEXT CHECK (role IN ('RBT', 'BCBA', 'ADMIN')),
    burnout_score INTEGER DEFAULT 0,
    weekly_hours_cap INTEGER DEFAULT 40,
    cancellation_rate NUMERIC DEFAULT 0,
    email TEXT,
    office_ids TEXT[] DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now())
);
ALTER TABLE public.staff ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users full access" ON public.staff FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE TABLE public.clients (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    alias TEXT,
    dob DATE,
    guardian_name TEXT,
    guardian_relationship TEXT,
    phone TEXT,
    email TEXT,
    address TEXT,
    diagnosis TEXT,
    icd10 TEXT,
    payer_name TEXT,
    primary_payer_id UUID REFERENCES public.payers(id),
    status TEXT DEFAULT 'ACTIVE',
    office_ids TEXT[] DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now()),
    authorized_hours NUMERIC DEFAULT 0,
    used_hours NUMERIC DEFAULT 0,
    intake_date DATE DEFAULT CURRENT_DATE,
    avatar_url TEXT,
    policies JSONB DEFAULT '[]'::jsonb
);
ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users full access" ON public.clients FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE TABLE public.authorizations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    client_id UUID REFERENCES public.clients(id),
    auth_number TEXT,
    service_code TEXT,
    total_hours NUMERIC,
    used_hours NUMERIC DEFAULT 0,
    start_date DATE,
    end_date DATE,
    status TEXT DEFAULT 'ACTIVE',
    payer TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now())
);
ALTER TABLE public.authorizations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users full access" ON public.authorizations FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE TABLE public.sessions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    client_id UUID REFERENCES public.clients(id),
    staff_id UUID REFERENCES public.staff(id),
    start_time TIMESTAMP WITH TIME ZONE,
    duration_minutes INTEGER,
    status TEXT CHECK (status IN ('SCHEDULED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED')),
    service_code TEXT,
    notes TEXT,
    signed_by_bcba BOOLEAN DEFAULT FALSE,
    travel_minutes INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now())
);
ALTER TABLE public.sessions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users full access" ON public.sessions FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE TABLE public.behavior_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    session_id UUID REFERENCES public.sessions(id),
    behavior_id TEXT,
    value NUMERIC,
    intensity INTEGER,
    timestamp TIMESTAMP WITH TIME ZONE,
    logged_by UUID REFERENCES public.staff(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now())
);
ALTER TABLE public.behavior_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users full access" ON public.behavior_logs FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE TABLE public.claims (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    session_id UUID REFERENCES public.sessions(id),
    amount NUMERIC,
    status TEXT DEFAULT 'DRAFT',
    payer_name TEXT,
    submitted_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now())
);
ALTER TABLE public.claims ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users full access" ON public.claims FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE TABLE public.evv_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    session_id UUID REFERENCES public.sessions(id),
    staff_name TEXT,
    client_name TEXT,
    check_in_time TIMESTAMP WITH TIME ZONE,
    check_out_time TIMESTAMP WITH TIME ZONE,
    gps_match BOOLEAN DEFAULT FALSE,
    signature_captured BOOLEAN DEFAULT FALSE,
    status TEXT,
    location_name TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now())
);
ALTER TABLE public.evv_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users full access" ON public.evv_logs FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- 4. INSERT DATA

-- OFFICES (5)
INSERT INTO public.offices (id, name, address, timezone, status) VALUES
(uuid_generate_v4(), 'Sunrise Autism Center', '100 Sunshine Blvd, Miami, FL', 'America/New_York', 'ACTIVE'),
(uuid_generate_v4(), 'Evergreen Therapy', '200 Pine St, Seattle, WA', 'America/Los_Angeles', 'ACTIVE'),
(uuid_generate_v4(), 'Blue Ridge ABA', '300 Mountain Rd, Asheville, NC', 'America/New_York', 'ACTIVE'),
(uuid_generate_v4(), 'Golden Gate Behavioral', '400 Bridge Ln, San Francisco, CA', 'America/Los_Angeles', 'ACTIVE'),
(uuid_generate_v4(), 'Lone Star Learning', '500 Cowboy Way, Austin, TX', 'America/Chicago', 'ACTIVE');

-- PAYERS (5)
INSERT INTO public.payers (id, name, type, payer_id, filing_limit_days) VALUES
(uuid_generate_v4(), 'BlueCross BlueShield', 'COMMERCIAL', 'BCBS-001', 90),
(uuid_generate_v4(), 'Aetna Better Health', 'COMMERCIAL', 'AET-002', 90),
(uuid_generate_v4(), 'Cigna Behavioral', 'COMMERCIAL', 'CIG-003', 90),
(uuid_generate_v4(), 'UnitedHealthcare', 'COMMERCIAL', 'UHC-004', 180),
(uuid_generate_v4(), 'State Medicaid', 'MEDICAID', 'MED-005', 365);

-- STAFF (5)
INSERT INTO public.staff (id, name, role, email, burnout_score, weekly_hours_cap, cancellation_rate) VALUES
(uuid_generate_v4(), 'Dr. Emily Carter', 'BCBA', 'emily@kindred.app', 45, 40, 0),
(uuid_generate_v4(), 'James Wilson', 'RBT', 'james@kindred.app', 20, 30, 2),
(uuid_generate_v4(), 'Sarah Martinez', 'RBT', 'sarah@kindred.app', 65, 35, 5),
(uuid_generate_v4(), 'Michael Chen', 'BCBA', 'michael@kindred.app', 30, 40, 1),
(uuid_generate_v4(), 'Jessica Taylor', 'RBT', 'jessica@kindred.app', 10, 25, 0);

-- CLIENTS (5)
INSERT INTO public.clients (id, name, diagnosis, payer_name, status, office_ids, authorized_hours, used_hours, dob, guardian_name, guardian_relationship, phone, email, address) VALUES
(uuid_generate_v4(), 'Liam Johnson', 'ASD Level 2', 'BlueCross BlueShield', 'ACTIVE', 
    ARRAY[(SELECT id FROM public.offices WHERE name = 'Sunrise Autism Center' LIMIT 1)], 20, 18, '2016-05-14', 'Sarah Johnson', 'Mother', '555-0101', 'sarah.j@example.com', '123 Sunrise Blvd, Miami, FL'),
(uuid_generate_v4(), 'Olivia Smith', 'ASD Level 1', 'Aetna Better Health', 'ACTIVE', 
    ARRAY[(SELECT id FROM public.offices WHERE name = 'Evergreen Therapy' LIMIT 1)], 15, 14, '2018-02-20', 'Michael Smith', 'Father', '555-0102', 'mike.s@example.com', '456 Pine St, Seattle, WA'),
(uuid_generate_v4(), 'Noah Williams', 'ASD Level 3', 'Cigna Behavioral', 'ACTIVE', 
    ARRAY[(SELECT id FROM public.offices WHERE name = 'Blue Ridge ABA' LIMIT 1)], 30, 10, '2015-11-10', 'Emily Williams', 'Mother', '555-0103', 'emily.w@example.com', '789 Mountain Rd, Asheville, NC'),
(uuid_generate_v4(), 'Emma Brown', 'ASD Level 2', 'UnitedHealthcare', 'ACTIVE', 
    ARRAY[(SELECT id FROM public.offices WHERE name = 'Golden Gate Behavioral' LIMIT 1)], 25, 22, '2017-07-07', 'David Brown', 'Father', '555-0104', 'david.b@example.com', '321 Bridge Ln, San Francisco, CA'),
(uuid_generate_v4(), 'Ava Jones', 'ASD Level 1', 'State Medicaid', 'ACTIVE', 
    ARRAY[(SELECT id FROM public.offices WHERE name = 'Lone Star Learning' LIMIT 1)], 10, 5, '2019-01-01', 'Jessica Jones', 'Mother', '555-0105', 'jessica.j@example.com', '654 Cowboy Way, Austin, TX');

-- SESSIONS (15)
-- Generating 15 sessions by crossing staff and clients.
INSERT INTO public.sessions (id, client_id, staff_id, start_time, duration_minutes, status, service_code, notes, created_at)
SELECT 
    uuid_generate_v4(),
    c.id,
    s.id,
    -- Spread sessions over the next 5 days
    NOW() + (interval '1 day' * (row_number() OVER (ORDER BY c.id) % 5)) + (interval '1 hour' * (row_number() OVER (ORDER BY s.id) % 8)),
    CASE WHEN (row_number() OVER (ORDER BY c.id) % 2) = 0 THEN 120 ELSE 60 END, -- Mix of 1hr and 2hr
    'SCHEDULED',
    '97153',
    'Session generated by seed script.',
    NOW()
FROM public.clients c
CROSS JOIN public.staff s
LIMIT 15;

-- AUTHORIZATIONS (5)
INSERT INTO public.authorizations (id, client_id, payer, service_code, total_hours, used_hours, start_date, end_date, status)
SELECT 
    uuid_generate_v4(),
    id,
    payer_name,
    '97153',
    authorized_hours * 26, -- 6 months roughly
    -- Generate varied utilization: 0%, 50%, 100%
    FLOOR((authorized_hours * 26) * (
        CASE (row_number() OVER (ORDER BY name)) % 3
            WHEN 0 THEN 0.00 -- 0%
            WHEN 1 THEN 0.50 -- 50%
            WHEN 2 THEN 1.00 -- 100%
            ELSE 0.50
        END
    )),
    CURRENT_DATE - INTERVAL '3 months',
    CURRENT_DATE + INTERVAL '3 months',
    'ACTIVE'
FROM public.clients;
