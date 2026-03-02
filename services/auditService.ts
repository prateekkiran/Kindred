
import { getSupabase } from './supabaseClient';

export interface AuditLogEntry {
  action: string;
  entityType?: string;
  entityId?: string;
  details?: Record<string, any>;
}

export const logAudit = async (entry: AuditLogEntry) => {
  const supabase = getSupabase();
  if (!supabase) return;

  try {
    const { error } = await supabase.from('audit_logs').insert({
      action: entry.action,
      entity_type: entry.entityType,
      entity_id: entry.entityId,
      details: entry.details,
      user_agent: navigator.userAgent,
      // user_id will be handled by RLS/auth context if possible, or we can pass it explicitly
    });

    if (error) {
      console.error('Failed to log audit entry:', error);
    }
  } catch (err) {
    console.error('Audit logging exception:', err);
  }
};

export const fetchAuditLogs = async () => {
  const supabase = getSupabase();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from('audit_logs')
    .select('*, user:user_id(email)')
    .order('created_at', { ascending: false })
    .limit(100);

  if (error) {
    console.error('Error fetching audit logs:', error);
    return [];
  }

  return data;
};
