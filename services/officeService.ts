import { getSupabase } from './supabaseClient';
import { Office } from '../types';

const ANIME_OFFICES: Office[] = [
    {
        id: 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
        name: 'Konoha Leaf Clinic',
        address: '1 Hokage Way, Hidden Leaf Village, Fire Country',
        phone: '555-106-106',
        email: 'hokage@konoha.health',
        timezone: 'Asia/Tokyo',
        status: 'ACTIVE'
    },
    {
        id: 'b0eebc99-9c0b-4ef8-bb6d-6bb9bd380b22',
        name: 'Sunagakure Sand Rehab',
        address: '4 Kazekage Blvd, Hidden Sand, Wind Country',
        phone: '555-999-888',
        email: 'gaara@suna.health',
        timezone: 'Asia/Tokyo',
        status: 'ACTIVE'
    },
    {
        id: 'c0eebc99-9c0b-4ef8-bb6d-6bb9bd380c33',
        name: 'Valley of the End Center',
        address: 'Border of Fire and Sound',
        phone: '555-000-000',
        email: 'admin@valley.health',
        timezone: 'Asia/Tokyo',
        status: 'INACTIVE'
    },
    {
        id: 'd0eebc99-9c0b-4ef8-bb6d-6bb9bd380d44',
        name: 'Tokyo Jujutsu High',
        address: 'Mount Mushiro, Tokyo, Japan',
        phone: '555-777-777',
        email: 'gojo@jjhigh.edu',
        timezone: 'Asia/Tokyo',
        status: 'ACTIVE'
    },
    {
        id: 'e0eebc99-9c0b-4ef8-bb6d-6bb9bd380e55',
        name: 'Shibuya Incident Command',
        address: 'Shibuya Crossing, Tokyo, Japan',
        phone: '555-666-666',
        email: 'incident@shibuya.gov',
        timezone: 'Asia/Tokyo',
        status: 'ACTIVE'
    },
    {
        id: 'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380f66',
        name: 'Domain Expansion Center',
        address: 'Infinite Void, Cursed Realm',
        phone: '000-000-000',
        email: 'sukuna@curses.net',
        timezone: 'UTC',
        status: 'ACTIVE'
    }
];

export const seedAnimeOffices = async (): Promise<Office[]> => {
    const supabase = getSupabase();
    if (!supabase) return [];

    console.log('Ensuring Anime Offices exist...');
    
    // Upsert anime offices to ensure they are present
    const { data, error } = await supabase
        .from('offices')
        .upsert(ANIME_OFFICES, { onConflict: 'id' })
        .select();

    if (error) {
        console.error('Error seeding/upserting anime offices:', error);
        // Even if upsert fails (e.g. permission), try to fetch what exists
    }

    // Return all offices
    const { data: allOffices, error: fetchError } = await supabase.from('offices').select('*');
    
    if (fetchError) {
        console.error('Error fetching all offices:', fetchError);
        return [];
    }

    return (allOffices as Office[]) || [];
};

export const createOffice = async (office: Office): Promise<Office | null> => {
    const supabase = getSupabase();
    if (!supabase) return null;

    const { data, error } = await supabase
        .from('offices')
        .insert([{
            id: office.id,
            name: office.name,
            address: office.address,
            phone: office.phone,
            email: office.email,
            timezone: office.timezone,
            status: office.status
        }])
        .select()
        .single();

    if (error) {
        console.error('Error creating office:', error);
        return null;
    }

    return data as Office;
};

export const updateOffice = async (office: Office): Promise<Office | null> => {
    const supabase = getSupabase();
    if (!supabase) return null;

    const { data, error } = await supabase
        .from('offices')
        .update({
            name: office.name,
            address: office.address,
            phone: office.phone,
            email: office.email,
            timezone: office.timezone,
            status: office.status
        })
        .eq('id', office.id)
        .select()
        .single();

    if (error) {
        console.error('Error updating office:', error);
        return null;
    }

    return data as Office;
};
