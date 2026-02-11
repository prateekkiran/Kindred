
-- =================================================================
-- 1. SECURITY & CONFIGURATION
-- =================================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Fix insecure function search_path (Security Remediation E)
-- Note: Replace 'handle_new_user' with the actual trigger function name if different
CREATE OR REPLACE FUNCTION public.handle_new_user() 
RETURNS trigger 
LANGUAGE plpgsql 
SECURITY DEFINER 
SET search_path = public, pg_temp
AS $$
BEGIN
  INSERT INTO public.staff (id, name, email, role)
  VALUES (new.id, new.raw_user_meta_data->>'full_name', new.email, 'RBT');
  RETURN new;
END;
$$;

-- =================================================================
-- 2. TABLE DEFINITIONS
-- =================================================================

-- OFFICES
CREATE TABLE IF NOT EXISTS public.offices (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    address TEXT,
    phone TEXT,
    email TEXT,
    timezone TEXT DEFAULT 'America/New_York',
    status TEXT DEFAULT 'ACTIVE',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now())
);

-- PAYERS
CREATE TABLE IF NOT EXISTS public.payers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    type TEXT CHECK (type IN ('COMMERCIAL', 'MEDICAID', 'SCHOOL', 'PRIVATE')),
    payer_id TEXT,
    filing_limit_days INTEGER DEFAULT 90,
    rates JSONB DEFAULT '[]'::jsonb, -- Store rates structure
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now())
);

-- STAFF (Linked to Auth)
CREATE TABLE IF NOT EXISTS public.staff (
    id UUID PRIMARY KEY REFERENCES auth.users(id), -- Links to Supabase Auth
    name TEXT NOT NULL,
    role TEXT CHECK (role IN ('RBT', 'BCBA', 'ADMIN')),
    burnout_score INTEGER DEFAULT 0,
    weekly_hours_cap INTEGER DEFAULT 40,
    cancellation_rate NUMERIC DEFAULT 0,
    email TEXT,
    office_ids TEXT[] DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now())
);

-- CLIENTS
CREATE TABLE IF NOT EXISTS public.clients (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    alias TEXT,
    dob DATE,
    guardian_name TEXT,
    diagnosis TEXT,
    icd10 TEXT,
    payer_name TEXT, -- Denormalized for ease, strictly should use payer_id
    primary_payer_id UUID REFERENCES public.payers(id),
    status TEXT DEFAULT 'ACTIVE',
    office_ids TEXT[] DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now())
);

-- AUTHORIZATIONS
CREATE TABLE IF NOT EXISTS public.authorizations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    client_id UUID REFERENCES public.clients(id),
    auth_number TEXT,
    service_code TEXT,
    total_hours NUMERIC,
    used_hours NUMERIC DEFAULT 0,
    start_date DATE,
    end_date DATE,
    status TEXT DEFAULT 'ACTIVE',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now())
);

-- SESSIONS
CREATE TABLE IF NOT EXISTS public.sessions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    client_id UUID REFERENCES public.clients(id),
    staff_id UUID REFERENCES public.staff(id),
    start_time TIMESTAMP WITH TIME ZONE,
    duration_minutes INTEGER,
    status TEXT CHECK (status IN ('SCHEDULED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED')),
    service_code TEXT,
    notes TEXT, -- Clinical Note
    signed_by_bcba BOOLEAN DEFAULT FALSE,
    travel_minutes INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now())
);

-- BEHAVIOR LOGS (High Frequency Data)
CREATE TABLE IF NOT EXISTS public.behavior_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    session_id UUID REFERENCES public.sessions(id),
    behavior_id TEXT, -- ID from the behavior definition
    value NUMERIC,
    intensity INTEGER,
    timestamp TIMESTAMP WITH TIME ZONE,
    logged_by UUID REFERENCES public.staff(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now())
);

-- CLAIMS
CREATE TABLE IF NOT EXISTS public.claims (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    session_id UUID REFERENCES public.sessions(id),
    amount NUMERIC,
    status TEXT DEFAULT 'DRAFT',
    payer_name TEXT,
    submitted_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now())
);

-- =================================================================
-- 3. ROW LEVEL SECURITY (RLS) POLICIES
-- =================================================================

-- Enable RLS on ALL tables (Security Remediation A)
ALTER TABLE public.offices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.authorizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.behavior_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.claims ENABLE ROW LEVEL SECURITY;

-- POLICIES (Simplified for recovery, can be tightened later)

-- Offices/Payers: Readable by authenticated users
CREATE POLICY "Enable read access for authenticated users" ON public.offices FOR SELECT TO authenticated USING (auth.role() = 'authenticated');
CREATE POLICY "Enable read access for authenticated users" ON public.payers FOR SELECT TO authenticated USING (auth.role() = 'authenticated');

-- Staff: Users can read all staff profiles (for scheduling)
CREATE POLICY "Staff visible to authenticated" ON public.staff FOR SELECT TO authenticated USING (auth.role() = 'authenticated');
-- Staff: Users can only update their own profile
CREATE POLICY "Users update own profile" ON public.staff FOR UPDATE USING (auth.uid() = id);

-- Clients: Authenticated users can read (HIPAA: strictly should be assignment based)
CREATE POLICY "Clients visible to staff" ON public.clients FOR SELECT TO authenticated USING (auth.role() = 'authenticated');

-- Sessions: Staff can view all sessions
CREATE POLICY "Sessions visible to staff" ON public.sessions FOR SELECT TO authenticated USING (auth.role() = 'authenticated');
CREATE POLICY "Staff can create sessions" ON public.sessions FOR INSERT TO authenticated WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "Staff can update sessions" ON public.sessions FOR UPDATE TO authenticated USING (auth.role() = 'authenticated');

-- Sensitive Data Policies (Remediation D)
-- Only allow access to logs if the user is authenticated
CREATE POLICY "Logs visible to staff" ON public.behavior_logs FOR SELECT TO authenticated USING (auth.role() = 'authenticated');
CREATE POLICY "Staff can log behavior" ON public.behavior_logs FOR INSERT TO authenticated WITH CHECK (auth.uid() = logged_by);

-- Claims: Admins and Billing only (Implementation placeholder)
CREATE POLICY "Claims visible to staff" ON public.claims FOR SELECT TO authenticated USING (auth.role() = 'authenticated');

-- =================================================================
-- 4. DATA SEEDING
-- =================================================================

-- Seed Offices
INSERT INTO public.offices (name, address, timezone) VALUES
('North County Clinic', '123 Medical Center Dr', 'America/Chicago'),
('Downtown Center', '450 Main St', 'America/Chicago');

-- Seed Payers
INSERT INTO public.payers (name, type, filing_limit_days) VALUES
('BlueCross BlueShield', 'COMMERCIAL', 90),
('Medicaid', 'MEDICAID', 365),
('UnitedHealth', 'COMMERCIAL', 180);

-- Seed Clients
INSERT INTO public.clients (name, diagnosis, payer_name, status) VALUES
('Liam J.', 'ASD Level 2', 'BlueCross BlueShield', 'ACTIVE'),
('Emma S.', 'ASD Level 1', 'Medicaid', 'ACTIVE'),
('Noah B.', 'ASD Level 3', 'UnitedHealth', 'ACTIVE');

-- Note: Staff seeding usually happens via Auth Triggers, but here is a placeholder
-- Be sure to create a user in Supabase Auth Dashboard with this UUID if you want to test RLS
