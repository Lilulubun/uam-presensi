import { useEffect, useState } from 'react';
import { fetchSessionAttendees, type SessionAttendee } from '../../lib/session-attendees';

/**
 * Polling interval while the session is open. Realtime can't be used here:
 * Supabase Realtime applies the strict "att read" RLS policy, so a pengajar
 * never receives events for other teachers' check-ins.
 */
export const ATTENDEE_POLL_MS = 10_000;

export function useSessionAttendees(sessionId: string | undefined, isActive: boolean | undefined): SessionAttendee[] {
  const [attendees, setAttendees] = useState<SessionAttendee[]>([]);

  useEffect(() => {
    if (!sessionId) return;
    let cancelled = false;

    const load = () => {
      fetchSessionAttendees(sessionId)
        .then((rows) => {
          if (!cancelled) setAttendees(rows);
        })
        .catch((err) => console.error('get_session_attendees error:', err));
    };

    load();
    const timer = isActive ? setInterval(load, ATTENDEE_POLL_MS) : undefined;
    return () => {
      cancelled = true;
      if (timer) clearInterval(timer);
    };
  }, [sessionId, isActive]);

  return attendees;
}
