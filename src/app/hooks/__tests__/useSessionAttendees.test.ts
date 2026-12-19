import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';

const { fetchSessionAttendees } = vi.hoisted(() => ({ fetchSessionAttendees: vi.fn() }));
vi.mock('../../../lib/session-attendees', () => ({ fetchSessionAttendees }));
import { useSessionAttendees, ATTENDEE_POLL_MS } from '../useSessionAttendees';

const row = { id: 'att-1', userId: 'u-1', name: 'Budi', isLate: false, lateMinutes: 0 };

beforeEach(() => {
  vi.useFakeTimers();
  fetchSessionAttendees.mockReset().mockResolvedValue([row]);
});
afterEach(() => vi.useRealTimers());

describe('useSessionAttendees', () => {
  it('loads on mount and polls while the session is active', async () => {
    const { result } = renderHook(() => useSessionAttendees('session-1', true));
    await act(async () => {});
    expect(result.current).toEqual([row]);
    expect(fetchSessionAttendees).toHaveBeenCalledTimes(1);

    await act(async () => { vi.advanceTimersByTime(ATTENDEE_POLL_MS); });
    expect(fetchSessionAttendees).toHaveBeenCalledTimes(2);
  });

  it('loads once and does not poll a closed session', async () => {
    renderHook(() => useSessionAttendees('session-1', false));
    await act(async () => { vi.advanceTimersByTime(ATTENDEE_POLL_MS * 3); });
    expect(fetchSessionAttendees).toHaveBeenCalledTimes(1);
  });

  it('stops polling after unmount', async () => {
    const { unmount } = renderHook(() => useSessionAttendees('session-1', true));
    await act(async () => {});
    unmount();
    await act(async () => { vi.advanceTimersByTime(ATTENDEE_POLL_MS * 3); });
    expect(fetchSessionAttendees).toHaveBeenCalledTimes(1);
  });
});
