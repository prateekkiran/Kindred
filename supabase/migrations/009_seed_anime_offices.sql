-- Seed Naruto & JJK inspired offices

INSERT INTO offices (id, name, address, phone, email, timezone, status)
VALUES 
    -- Naruto Inspired
    ('off_konoha', 'Konoha Leaf Clinic', '1 Hokage Way, Hidden Leaf Village, Fire Country', '555-106-106', 'hokage@konoha.health', 'Asia/Tokyo', 'ACTIVE'),
    ('off_sunagakure', 'Sunagakure Sand Rehab', '4 Kazekage Blvd, Hidden Sand, Wind Country', '555-999-888', 'gaara@suna.health', 'Asia/Tokyo', 'ACTIVE'),
    ('off_valley', 'Valley of the End Center', 'Border of Fire and Sound', '555-000-000', 'admin@valley.health', 'Asia/Tokyo', 'INACTIVE'),

    -- JJK Inspired
    ('off_jjk_high', 'Tokyo Jujutsu High', 'Mount Mushiro, Tokyo, Japan', '555-777-777', 'gojo@jjhigh.edu', 'Asia/Tokyo', 'ACTIVE'),
    ('off_shibuya', 'Shibuya Incident Command', 'Shibuya Crossing, Tokyo, Japan', '555-666-666', 'incident@shibuya.gov', 'Asia/Tokyo', 'ACTIVE'),
    ('off_domain', 'Domain Expansion Center', 'Infinite Void, Cursed Realm', '000-000-000', 'sukuna@curses.net', 'UTC', 'ACTIVE')
ON CONFLICT (id) DO NOTHING;
