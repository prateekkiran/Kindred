
-- 1. PROGRAMS
CREATE TABLE IF NOT EXISTS public.programs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    client_id UUID REFERENCES public.clients(id),
    name TEXT NOT NULL,
    domain TEXT,
    status TEXT DEFAULT 'ACTIVE',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now())
);
ALTER TABLE public.programs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Authenticated users full access" ON public.programs;
CREATE POLICY "Authenticated users full access" ON public.programs FOR ALL TO authenticated USING (auth.role() = 'authenticated') WITH CHECK (auth.role() = 'authenticated');

-- 2. TARGETS
CREATE TABLE IF NOT EXISTS public.targets (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    program_id UUID REFERENCES public.programs(id),
    name TEXT NOT NULL,
    type TEXT, -- DTT, FLUENCY, etc.
    status TEXT DEFAULT 'IN_PROGRESS',
    description TEXT,
    instructions TEXT,
    mastery_criteria JSONB, -- Store { percentage, consecutiveSessions, minTrials }
    target_config JSONB,    -- Store { durationSeconds, intervalType }
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now())
);
ALTER TABLE public.targets ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Authenticated users full access" ON public.targets;
CREATE POLICY "Authenticated users full access" ON public.targets FOR ALL TO authenticated USING (auth.role() = 'authenticated') WITH CHECK (auth.role() = 'authenticated');

-- 3. TRIALS (Linked to Session and Target)
CREATE TABLE IF NOT EXISTS public.trials (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    session_id UUID REFERENCES public.sessions(id),
    target_id UUID REFERENCES public.targets(id),
    response TEXT, -- CORRECT, INCORRECT, PROMPTED
    timestamp BIGINT, -- Storing as raw timestamp for high-frequency data sorting
    value NUMERIC,
    recorded_by UUID REFERENCES public.staff(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now())
);
ALTER TABLE public.trials ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Authenticated users full access" ON public.trials;
CREATE POLICY "Authenticated users full access" ON public.trials FOR ALL TO authenticated USING (auth.role() = 'authenticated') WITH CHECK (auth.role() = 'authenticated');

-- 4. SYSTEM SETTINGS (Singleton configuration row)
CREATE TABLE IF NOT EXISTS public.system_settings (
    id INTEGER PRIMARY KEY DEFAULT 1, -- Enforce singleton
    clinic_name TEXT,
    rate_97151 NUMERIC,
    rate_97152 NUMERIC,
    rate_97153 NUMERIC,
    rate_97154 NUMERIC,
    rate_97155 NUMERIC,
    rate_97156 NUMERIC,
    rate_97157 NUMERIC,
    rate_97158 NUMERIC,
    ot_threshold INTEGER,
    cancellation_window INTEGER,
    theme TEXT DEFAULT 'EDITORIAL',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now()),
    CONSTRAINT singleton_check CHECK (id = 1)
);
ALTER TABLE public.system_settings ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Authenticated users full access" ON public.system_settings;
CREATE POLICY "Authenticated users full access" ON public.system_settings FOR ALL TO authenticated USING (auth.role() = 'authenticated') WITH CHECK (auth.role() = 'authenticated');

-- 5. UNAVAILABILITY (Staff Time Blocks)
CREATE TABLE IF NOT EXISTS public.unavailability (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    staff_id UUID REFERENCES public.staff(id),
    start_time TIMESTAMP WITH TIME ZONE,
    end_time TIMESTAMP WITH TIME ZONE,
    reason TEXT,
    type TEXT, -- PTO, SICK, ADMIN
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now())
);
ALTER TABLE public.unavailability ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Authenticated users full access" ON public.unavailability;
CREATE POLICY "Authenticated users full access" ON public.unavailability FOR ALL TO authenticated USING (auth.role() = 'authenticated') WITH CHECK (auth.role() = 'authenticated');

-- 6. Seed Default Settings
INSERT INTO public.system_settings (id, clinic_name, rate_97153, rate_97155, ot_threshold)
VALUES (1, 'Bright Future ABA', 80.00, 120.00, 40)
ON CONFLICT (id) DO NOTHING;
