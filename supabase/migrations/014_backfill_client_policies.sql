-- Backfill policies for clients who have a payer_name but no policies
UPDATE public.clients
SET policies = jsonb_build_array(
    jsonb_build_object(
        'id', uuid_generate_v4(),
        'payerId', COALESCE(
            (SELECT id::text FROM public.payers WHERE name = clients.payer_name LIMIT 1),
            'p1' -- Fallback to a generic ID if payer not found
        ),
        'payerName', payer_name,
        'memberId', 'MEM-' || UPPER(SUBSTR(id::text, 1, 8)),
        'relationship', 'PRIMARY',
        'startDate', CURRENT_DATE::text,
        'status', 'ACTIVE'
    )
)
WHERE (policies IS NULL OR jsonb_array_length(policies) = 0) AND payer_name IS NOT NULL AND payer_name != '';

-- Also update primary_payer_id for consistency
UPDATE public.clients
SET primary_payer_id = (SELECT id FROM public.payers WHERE name = clients.payer_name LIMIT 1)
WHERE primary_payer_id IS NULL AND payer_name IS NOT NULL AND payer_name != '';
