-- 013_seed_anime_authorizations.sql
-- Run this in Supabase SQL Editor to populate valid authorizations for the anime clients

INSERT INTO authorizations (id, client_id, auth_number, service_code, total_hours, used_hours, start_date, end_date, status, payer)
VALUES
    -- Naruto (50% used)
    ('b1111111-1111-1111-1111-111111111111', '77777777-7777-7777-7777-777777777777', 'AUTH-NAR-001', '97153', 20, 10, '2024-01-01', '2024-06-30', 'ACTIVE', 'Fire Country Health'),
    ('b1111111-1111-1111-1111-111111111112', '77777777-7777-7777-7777-777777777777', 'AUTH-NAR-002', '97155', 10, 5, '2024-01-01', '2024-06-30', 'ACTIVE', 'Fire Country Health'),

    -- Sasuke (0% used - to show 0%)
    ('b2222222-2222-2222-2222-222222222221', '88888888-8888-8888-8888-888888888888', 'AUTH-SAS-001', '97153', 25, 0, '2024-03-01', '2024-08-31', 'ACTIVE', 'Fire Country Health'),

    -- Yuji (100% used - to show 100%)
    ('b3333333-3333-3333-3333-333333333331', '99999999-9999-9999-9999-999999999999', 'AUTH-YUJ-001', '97153', 40, 40, '2024-01-01', '2024-06-30', 'EXHAUSTED', 'Jujutsu Sorcery Fund'),

    -- Megumi (25% used)
    ('b4444444-4444-4444-4444-444444444441', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'AUTH-MEG-001', '97151', 20, 5, '2024-02-01', '2024-07-31', 'ACTIVE', 'Jujutsu Sorcery Fund')
ON CONFLICT (id) DO UPDATE SET
    client_id = EXCLUDED.client_id,
    auth_number = EXCLUDED.auth_number,
    service_code = EXCLUDED.service_code,
    total_hours = EXCLUDED.total_hours,
    used_hours = EXCLUDED.used_hours,
    start_date = EXCLUDED.start_date,
    end_date = EXCLUDED.end_date,
    status = EXCLUDED.status,
    payer = EXCLUDED.payer;
