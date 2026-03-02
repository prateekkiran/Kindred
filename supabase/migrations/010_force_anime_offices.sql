-- FORCE INSERT ANIME OFFICES (WITH VALID UUIDS)
-- Run this in your Supabase SQL Editor

INSERT INTO offices (id, name, address, phone, email, timezone, status)
VALUES 
    -- Naruto Inspired
    ('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'Konoha Leaf Clinic', '1 Hokage Way, Hidden Leaf Village, Fire Country', '555-106-106', 'hokage@konoha.health', 'Asia/Tokyo', 'ACTIVE'),
    ('b0eebc99-9c0b-4ef8-bb6d-6bb9bd380b22', 'Sunagakure Sand Rehab', '4 Kazekage Blvd, Hidden Sand, Wind Country', '555-999-888', 'gaara@suna.health', 'Asia/Tokyo', 'ACTIVE'),
    ('c0eebc99-9c0b-4ef8-bb6d-6bb9bd380c33', 'Valley of the End Center', 'Border of Fire and Sound', '555-000-000', 'admin@valley.health', 'Asia/Tokyo', 'INACTIVE'),

    -- JJK Inspired
    ('d0eebc99-9c0b-4ef8-bb6d-6bb9bd380d44', 'Tokyo Jujutsu High', 'Mount Mushiro, Tokyo, Japan', '555-777-777', 'gojo@jjhigh.edu', 'Asia/Tokyo', 'ACTIVE'),
    ('e0eebc99-9c0b-4ef8-bb6d-6bb9bd380e55', 'Shibuya Incident Command', 'Shibuya Crossing, Tokyo, Japan', '555-666-666', 'incident@shibuya.gov', 'Asia/Tokyo', 'ACTIVE'),
    ('f0eebc99-9c0b-4ef8-bb6d-6bb9bd380f66', 'Domain Expansion Center', 'Infinite Void, Cursed Realm', '000-000-000', 'sukuna@curses.net', 'UTC', 'ACTIVE')
ON CONFLICT (id) DO UPDATE SET
    name = EXCLUDED.name,
    address = EXCLUDED.address,
    phone = EXCLUDED.phone,
    email = EXCLUDED.email,
    timezone = EXCLUDED.timezone,
    status = EXCLUDED.status;

-- ENSURE RLS POLICIES ALLOW ACCESS (For Development)
ALTER TABLE offices ENABLE ROW LEVEL SECURITY;

-- Allow public read access (Drop existing policy if needed to avoid conflict, or just create if not exists)
DROP POLICY IF EXISTS "Allow public read access" ON offices;
CREATE POLICY "Allow public read access" ON offices FOR SELECT USING (true);

-- Allow public insert/update (CAUTION: Dev only)
DROP POLICY IF EXISTS "Allow public insert" ON offices;
CREATE POLICY "Allow public insert" ON offices FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Allow public update" ON offices;
CREATE POLICY "Allow public update" ON offices FOR UPDATE USING (true);
