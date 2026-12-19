import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';

const { rotateQRV2 } = vi.hoisted(() => ({ rotateQRV2: vi.fn() }));
vi.mock('../../../store/attendanceV2Adapter', () => ({ rotateQRV2 }));
vi.mock('../../../lib/qr-utils', () => ({ generateQRCodeImage: vi.fn().mockResolvedValue('data:image/png;base64,x') }));
import { useDynamicQR } from '../useDynamicQR';

const LIFETIME_MS = 20_000;
let issued = 0;

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-12-20T08:00:00Z'));
  issued = 0;
  rotateQRV2.mockReset().mockImplementation(async () => {
    issued += 1;
    return { valid: true, data: { token: `token-${issued}`, expiry: new Date(Date.now() + LIFETIME_MS).toISOString() } };
  });
});
afterEach(() => vi.useRealTimers());

// Let the async rotate call resolve and React flush its state updates.
const flush = () => act(async () => { await Promise.resolve(); });

describe('useDynamicQR', () => {
  it('counts down from the first token, which arrives after mount', async () => {
    const { result } = renderHook(() => useDynamicQR('session-1', 'in'));
    await flush();
    expect(result.current.token).toBe('token-1');

    await act(async () => { vi.advanceTimersByTime(5_000); });
    expect(result.current.secondsLeft).toBe(15);
  });

  it('rotates to a new token when the current one expires, and keeps rotating', async () => {
    const { result } = renderHook(() => useDynamicQR('session-1', 'in'));
    await flush();

    await act(async () => { vi.advanceTimersByTime(LIFETIME_MS + 1_000); });
    await flush();
    expect(result.current.token).toBe('token-2');

    await act(async () => { vi.advanceTimersByTime(LIFETIME_MS + 1_000); });
    await flush();
    expect(result.current.token).toBe('token-3');
    expect(rotateQRV2).toHaveBeenCalledTimes(3);
  });

  it('does not request a check-out QR', async () => {
    renderHook(() => useDynamicQR('session-1', 'out'));
    await act(async () => { vi.advanceTimersByTime(LIFETIME_MS * 2); });
    expect(rotateQRV2).not.toHaveBeenCalled();
  });
});
