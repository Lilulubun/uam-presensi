import { beforeEach, describe, expect, it, vi } from 'vitest';

const { rpc } = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock('../supabase', () => ({ supabase: { rpc } }));
import { fetchSessionAttendees } from '../session-attendees';

beforeEach(() => vi.clearAllMocks());

describe('fetchSessionAttendees', () => {
  it('calls get_session_attendees and maps rows without any GPS fields', async () => {
    rpc.mockResolvedValue({
      data: [{
        attendance_id: 'att-1', user_id: 'u-1', name: 'Budi', scan_in_time: '2026-01-01T08:00:00Z',
        scan_out_time: null, is_late: true, late_minutes: 7,
      }],
      error: null,
    });

    const rows = await fetchSessionAttendees('session-1');

    expect(rpc).toHaveBeenCalledWith('get_session_attendees', { p_session_id: 'session-1' });
    expect(rows).toEqual([{
      id: 'att-1', userId: 'u-1', name: 'Budi', scanInTime: '2026-01-01T08:00:00Z',
      scanOutTime: undefined, isLate: true, lateMinutes: 7,
    }]);
    expect(Object.keys(rows[0]).filter((k) => /location|^lat$|^lng$|coord|accuracy/i.test(k))).toEqual([]);
  });

  it('throws the RPC error (e.g. caller is not a session participant)', async () => {
    const error = { message: 'Anda bukan peserta sesi ini' };
    rpc.mockResolvedValue({ data: null, error });
    await expect(fetchSessionAttendees('session-1')).rejects.toBe(error);
  });
});
