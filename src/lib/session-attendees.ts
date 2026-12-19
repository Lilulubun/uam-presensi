import { supabase } from './supabase';

/**
 * One row of the "Daftar Kehadiran" list. Deliberately has no GPS fields:
 * the `get_session_attendees` RPC never returns them.
 */
export interface SessionAttendee {
  id: string;
  userId: string;
  name: string;
  scanInTime?: string;
  scanOutTime?: string;
  isLate: boolean;
  lateMinutes: number;
}

interface AttendeeRow {
  attendance_id: string;
  user_id: string;
  name: string;
  scan_in_time: string | null;
  scan_out_time: string | null;
  is_late: boolean;
  late_minutes: number;
}

export async function fetchSessionAttendees(sessionId: string): Promise<SessionAttendee[]> {
  const { data, error } = await supabase.rpc('get_session_attendees', { p_session_id: sessionId });
  if (error) throw error;
  return ((data ?? []) as AttendeeRow[]).map((r) => ({
    id: r.attendance_id,
    userId: r.user_id,
    name: r.name,
    scanInTime: r.scan_in_time ?? undefined,
    scanOutTime: r.scan_out_time ?? undefined,
    isLate: r.is_late,
    lateMinutes: r.late_minutes,
  }));
}
