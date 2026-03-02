
-- =================================================================
-- 7. COMPLETE SCHEMA MIGRATION
-- =================================================================

-- 1. UPDATE EXISTING TABLES

-- CLIENTS
ALTER TABLE public.clients 
ADD COLUMN IF NOT EXISTS policies JSONB DEFAULT '[]'::jsonb,
ADD COLUMN IF NOT EXISTS avatar_url TEXT,
ADD COLUMN IF NOT EXISTS guardian_relationship TEXT,
ADD COLUMN IF NOT EXISTS phone TEXT,
ADD COLUMN IF NOT EXISTS email TEXT,
ADD COLUMN IF NOT EXISTS address TEXT;

-- STAFF
ALTER TABLE public.staff 
ADD COLUMN IF NOT EXISTS credentials JSONB DEFAULT '[]'::jsonb,
ADD COLUMN IF NOT EXISTS avatar_url TEXT,
ADD COLUMN IF NOT EXISTS npi TEXT,
ADD COLUMN IF NOT EXISTS taxonomy_code TEXT,
ADD COLUMN IF NOT EXISTS hire_date DATE,
ADD COLUMN IF NOT EXISTS phone TEXT,
ADD COLUMN IF NOT EXISTS address TEXT,
ADD COLUMN IF NOT EXISTS dob DATE;

-- SESSIONS
ALTER TABLE public.sessions 
ADD COLUMN IF NOT EXISTS series_id TEXT,
ADD COLUMN IF NOT EXISTS group_id TEXT,
ADD COLUMN IF NOT EXISTS supervision_anchor_id TEXT,
ADD COLUMN IF NOT EXISTS is_supervised BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS assent_status TEXT,
ADD COLUMN IF NOT EXISTS assent_logs JSONB DEFAULT '[]'::jsonb,
ADD COLUMN IF NOT EXISTS paid_amount NUMERIC DEFAULT 0,
ADD COLUMN IF NOT EXISTS cancellation_reason TEXT;

-- 2. CREATE NEW TABLES

-- PROGRAMS
CREATE TABLE IF NOT EXISTS public.programs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    client_id UUID REFERENCES public.clients(id),
    name TEXT NOT NULL,
    domain TEXT,
    status TEXT DEFAULT 'ACTIVE',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now())
);
ALTER TABLE public.programs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users full access" ON public.programs FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- TARGETS
CREATE TABLE IF NOT EXISTS public.targets (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    program_id UUID REFERENCES public.programs(id),
    name TEXT NOT NULL,
    type TEXT,
    status TEXT DEFAULT 'IN_PROGRESS',
    description TEXT,
    instructions TEXT,
    mastery_criteria JSONB,
    target_config JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now())
);
ALTER TABLE public.targets ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users full access" ON public.targets FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- TRIALS
CREATE TABLE IF NOT EXISTS public.trials (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    target_id UUID REFERENCES public.targets(id),
    timestamp BIGINT,
    response TEXT,
    value NUMERIC,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now())
);
ALTER TABLE public.trials ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users full access" ON public.trials FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- UNAVAILABILITY
CREATE TABLE IF NOT EXISTS public.unavailability (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    staff_id UUID REFERENCES public.staff(id),
    start_time TIMESTAMP WITH TIME ZONE,
    end_time TIMESTAMP WITH TIME ZONE,
    reason TEXT,
    type TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now())
);
ALTER TABLE public.unavailability ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users full access" ON public.unavailability FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- WAITLIST
CREATE TABLE IF NOT EXISTS public.waitlist (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    client_id UUID REFERENCES public.clients(id), -- Optional if not yet a client
    client_name TEXT,
    service_code TEXT,
    preferred_days TEXT[],
    preferred_time TEXT,
    notes TEXT,
    request_date DATE DEFAULT CURRENT_DATE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now())
);
ALTER TABLE public.waitlist ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users full access" ON public.waitlist FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- SETTINGS (Singleton table, usually 1 row)
CREATE TABLE IF NOT EXISTS public.settings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    rate_97151 NUMERIC DEFAULT 100,
    rate_97152 NUMERIC DEFAULT 70,
    rate_97153 NUMERIC DEFAULT 80,
    rate_97154 NUMERIC DEFAULT 40,
    rate_97155 NUMERIC DEFAULT 120,
    rate_97156 NUMERIC DEFAULT 110,
    rate_97157 NUMERIC DEFAULT 50,
    rate_97158 NUMERIC DEFAULT 60,
    ot_threshold INTEGER DEFAULT 40,
    cancellation_window INTEGER DEFAULT 24,
    clinic_name TEXT DEFAULT 'Bright Future ABA',
    theme TEXT DEFAULT 'EDITORIAL',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now())
);
ALTER TABLE public.settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users full access" ON public.settings FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- NOTIFICATIONS
CREATE TABLE IF NOT EXISTS public.notifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    type TEXT,
    title TEXT,
    message TEXT,
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now()),
    is_read BOOLEAN DEFAULT FALSE,
    category TEXT,
    action_label TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now())
);
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users full access" ON public.notifications FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- 3. SEED INITIAL DATA FOR NEW TABLES

-- Seed Settings
INSERT INTO public.settings (clinic_name, theme) VALUES ('Bright Future ABA', 'EDITORIAL');

-- Seed Notifications
INSERT INTO public.notifications (title, message, type, category) VALUES 
('System Update', 'New compliance rules active.', 'INFO', 'CLINICAL'),
('Missing Signature', 'Session #1234 needs signature.', 'WARNING', 'BILLING');

-- Seed Unavailability
INSERT INTO public.unavailability (staff_id, start_time, end_time, reason, type) 
SELECT id, NOW() + INTERVAL '2 days', NOW() + INTERVAL '2 days 4 hours', 'Doctor Appt', 'SICK'
FROM public.staff LIMIT 1;

