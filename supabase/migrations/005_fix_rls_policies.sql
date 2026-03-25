-- Update RLS policies to be more inclusive for the demo environment
-- This ensures that the 'anon' key used by the frontend has full access

-- Clients
DROP POLICY IF EXISTS "Authenticated users full access" ON public.clients;
CREATE POLICY "Public full access" ON public.clients FOR ALL TO public USING (true) WITH CHECK (true);

-- Authorizations
DROP POLICY IF EXISTS "Authenticated users full access" ON public.authorizations;
CREATE POLICY "Public full access" ON public.authorizations FOR ALL TO public USING (true) WITH CHECK (true);

-- Claims
DROP POLICY IF EXISTS "Authenticated users full access" ON public.claims;
CREATE POLICY "Public full access" ON public.claims FOR ALL TO public USING (true) WITH CHECK (true);

-- Offices
DROP POLICY IF EXISTS "Authenticated users full access" ON public.offices;
CREATE POLICY "Public full access" ON public.offices FOR ALL TO public USING (true) WITH CHECK (true);
