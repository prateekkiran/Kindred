
-- AUDIT LOGS
CREATE TABLE IF NOT EXISTS public.audit_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES auth.users(id), -- Nullable for system actions
    action TEXT NOT NULL,
    entity_type TEXT,
    entity_id UUID,
    details JSONB DEFAULT '{}'::jsonb,
    ip_address TEXT,
    user_agent TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now())
);

ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- Only admins can read audit logs
CREATE POLICY "Admins can read audit logs" ON public.audit_logs 
FOR SELECT TO authenticated 
USING (
    EXISTS (
        SELECT 1 FROM public.staff 
        WHERE id = auth.uid() AND role = 'ADMIN'
    )
);

-- Anyone can insert logs (system wide)
CREATE POLICY "Authenticated users can insert logs" ON public.audit_logs 
FOR INSERT TO authenticated 
WITH CHECK (true);
