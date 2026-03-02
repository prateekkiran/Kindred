-- SEED ANIME DATA (Payers, Staff, Clients)
-- Run this in Supabase SQL Editor

-- 1. PAYERS
INSERT INTO payers (id, name, type, payer_id, filing_limit_days, rates)
VALUES
    ('11111111-1111-1111-1111-111111111111', 'Fire Country Health', 'COMMERCIAL', 'FIRE-001', 90, 
    '[
        {"code": "97151", "contractRate": 120.00, "billRate": 180.00, "unitSize": 15, "allowedModifiers": []},
        {"code": "97153", "contractRate": 85.00, "billRate": 140.00, "unitSize": 15, "allowedModifiers": []},
        {"code": "97155", "contractRate": 130.00, "billRate": 190.00, "unitSize": 15, "allowedModifiers": ["HO"]}
    ]'::jsonb),
    ('22222222-2222-2222-2222-222222222222', 'Jujutsu Sorcery Fund', 'MEDICAID', 'JJK-999', 365, 
    '[
        {"code": "97151", "contractRate": 100.00, "billRate": 150.00, "unitSize": 15, "allowedModifiers": []},
        {"code": "97153", "contractRate": 70.00, "billRate": 120.00, "unitSize": 15, "allowedModifiers": []},
        {"code": "97155", "contractRate": 110.00, "billRate": 160.00, "unitSize": 15, "allowedModifiers": ["HO"]}
    ]'::jsonb)
ON CONFLICT (id) DO UPDATE SET
    name = EXCLUDED.name,
    type = EXCLUDED.type,
    payer_id = EXCLUDED.payer_id,
    rates = EXCLUDED.rates;

-- 2. STAFF
INSERT INTO staff (id, name, role, email, phone, address, dob, hire_date, weekly_hours_cap, burnout_score, cancellation_rate, office_units, assigned_client_ids, credentials, avatar_url, npi, taxonomy_code)
VALUES
    -- Tsunade (BCBA) - Konoha
    ('33333333-3333-3333-3333-333333333333', 'Tsunade Senju', 'BCBA', 'tsunade@konoha.health', '555-HEAL-101', '1 Senju Park, Konoha', '1970-08-02', '2010-01-01', 40, 20, 0, 
    ARRAY['a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11'], -- Konoha Office
    ARRAY['77777777-7777-7777-7777-777777777777', '88888888-8888-8888-8888-888888888888'], -- Naruto, Sasuke
    '[{"type": "BCBA", "number": "1-10-00001", "status": "ACTIVE", "expiryDate": "2030-01-01"}]'::jsonb,
    'https://api.dicebear.com/7.x/avataaars/svg?seed=Tsunade', '1000000001', '103K00000X'),

    -- Kakashi (RBT) - Konoha
    ('44444444-4444-4444-4444-444444444444', 'Kakashi Hatake', 'RBT', 'kakashi@konoha.health', '555-COPY-999', '4 Hatake Ln, Konoha', '1985-09-15', '2015-06-15', 35, 45, 5, 
    ARRAY['a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11'], 
    ARRAY['77777777-7777-7777-7777-777777777777', '88888888-8888-8888-8888-888888888888'],
    '[{"type": "RBT", "number": "RBT-99999", "status": "ACTIVE", "expiryDate": "2026-01-01"}]'::jsonb,
    'https://api.dicebear.com/7.x/avataaars/svg?seed=Kakashi', NULL, NULL),

    -- Gojo (BCBA) - JJK High
    ('55555555-5555-5555-5555-555555555555', 'Satoru Gojo', 'BCBA', 'gojo@jjhigh.edu', '555-INF-000', 'Void Space, Tokyo', '1989-12-07', '2018-01-01', 10, 0, 0, 
    ARRAY['d0eebc99-9c0b-4ef8-bb6d-6bb9bd380d44', 'e0eebc99-9c0b-4ef8-bb6d-6bb9bd380e55'], -- JJK High, Shibuya
    ARRAY['99999999-9999-9999-9999-999999999999', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'], -- Yuji, Megumi
    '[{"type": "BCBA", "number": "1-18-00002", "status": "ACTIVE", "expiryDate": "2099-12-31"}]'::jsonb,
    'https://api.dicebear.com/7.x/avataaars/svg?seed=Gojo', '1000000002', '103K00000X'),

    -- Nanami (RBT) - Shibuya
    ('66666666-6666-6666-6666-666666666666', 'Kento Nanami', 'RBT', 'nanami@salaryman.net', '555-WORK-9to5', '73 Business District, Tokyo', '1990-07-03', '2020-01-01', 40, 80, 0, 
    ARRAY['e0eebc99-9c0b-4ef8-bb6d-6bb9bd380e55'], -- Shibuya
    ARRAY['99999999-9999-9999-9999-999999999999'], -- Yuji
    '[{"type": "RBT", "number": "RBT-77777", "status": "ACTIVE", "expiryDate": "2025-07-03"}]'::jsonb,
    'https://api.dicebear.com/7.x/avataaars/svg?seed=Nanami', NULL, NULL)
ON CONFLICT (id) DO UPDATE SET
    name = EXCLUDED.name,
    role = EXCLUDED.role,
    office_units = EXCLUDED.office_units,
    assigned_client_ids = EXCLUDED.assigned_client_ids,
    credentials = EXCLUDED.credentials;

-- 3. CLIENTS
INSERT INTO clients (id, name, dob, guardian_name, guardian_relationship, phone, email, address, diagnosis, icd10, authorized_hours, used_hours, payer_name, payer_id, office_ids, intake_date, status, avatar_url, policies)
VALUES
    -- Naruto
    ('77777777-7777-7777-7777-777777777777', 'Naruto Uzumaki', '2015-10-10', 'Minato Namikaze', 'Father', '555-RAMEN-01', 'minato@konoha.gov', '4th Hokage Estate, Konoha', 'ADHD, Combined Type', 'F90.2', 30, 15, 'Fire Country Health', '11111111-1111-1111-1111-111111111111', 
    ARRAY['a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11'], '2023-01-01', 'ACTIVE', 'https://api.dicebear.com/7.x/avataaars/svg?seed=Naruto',
    '[{"id": "pol_naruto", "payerId": "11111111-1111-1111-1111-111111111111", "payerName": "Fire Country Health", "memberId": "KON-001", "status": "ACTIVE"}]'::jsonb),

    -- Sasuke
    ('88888888-8888-8888-8888-888888888888', 'Sasuke Uchiha', '2015-07-23', 'Fugaku Uchiha', 'Father', '555-EYES-02', 'fugaku@uchiha.clan', '1 Uchiha District, Konoha', 'PTSD', 'F43.10', 25, 10, 'Fire Country Health', '11111111-1111-1111-1111-111111111111', 
    ARRAY['a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11'], '2023-02-01', 'ACTIVE', 'https://api.dicebear.com/7.x/avataaars/svg?seed=Sasuke',
    '[{"id": "pol_sasuke", "payerId": "11111111-1111-1111-1111-111111111111", "payerName": "Fire Country Health", "memberId": "KON-002", "status": "ACTIVE"}]'::jsonb),

    -- Yuji
    ('99999999-9999-9999-9999-999999999999', 'Yuji Itadori', '2016-03-20', 'Wasuke Itadori', 'Grandfather', '555-TIGER-03', 'wasuke@sendai.hosp', '123 Sendai Ward, Japan', 'Impulse Control Disorder', 'F63.81', 40, 35, 'Jujutsu Sorcery Fund', '22222222-2222-2222-2222-222222222222', 
    ARRAY['d0eebc99-9c0b-4ef8-bb6d-6bb9bd380d44'], '2023-06-01', 'ACTIVE', 'https://api.dicebear.com/7.x/avataaars/svg?seed=Yuji',
    '[{"id": "pol_yuji", "payerId": "22222222-2222-2222-2222-222222222222", "payerName": "Jujutsu Sorcery Fund", "memberId": "JJK-001", "status": "ACTIVE"}]'::jsonb),

    -- Megumi
    ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Megumi Fushiguro', '2016-12-22', 'Toji Fushiguro', 'Father', '555-SHADOW-04', 'toji@bounty.hunter', 'Unknown Address', 'Depressive Disorder', 'F32.9', 20, 5, 'Jujutsu Sorcery Fund', '22222222-2222-2222-2222-222222222222', 
    ARRAY['d0eebc99-9c0b-4ef8-bb6d-6bb9bd380d44'], '2023-06-15', 'ACTIVE', 'https://api.dicebear.com/7.x/avataaars/svg?seed=Megumi',
    '[{"id": "pol_megumi", "payerId": "22222222-2222-2222-2222-222222222222", "payerName": "Jujutsu Sorcery Fund", "memberId": "JJK-002", "status": "ACTIVE"}]'::jsonb)

ON CONFLICT (id) DO UPDATE SET
    name = EXCLUDED.name,
    payer_name = EXCLUDED.payer_name,
    office_ids = EXCLUDED.office_ids,
    policies = EXCLUDED.policies;

-- ENABLE RLS FOR NEW TABLES
ALTER TABLE payers ENABLE ROW LEVEL SECURITY;
ALTER TABLE staff ENABLE ROW LEVEL SECURITY;
ALTER TABLE clients ENABLE ROW LEVEL SECURITY;

-- PERMISSIVE POLICIES (DEV)
CREATE POLICY "Allow public read payers" ON payers FOR SELECT USING (true);
CREATE POLICY "Allow public read staff" ON staff FOR SELECT USING (true);
CREATE POLICY "Allow public read clients" ON clients FOR SELECT USING (true);

CREATE POLICY "Allow public insert payers" ON payers FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public insert staff" ON staff FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public insert clients" ON clients FOR INSERT WITH CHECK (true);

CREATE POLICY "Allow public update payers" ON payers FOR UPDATE USING (true);
CREATE POLICY "Allow public update staff" ON staff FOR UPDATE USING (true);
CREATE POLICY "Allow public update clients" ON clients FOR UPDATE USING (true);
