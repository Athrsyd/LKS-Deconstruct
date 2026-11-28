import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useDebouncedSave } from '../hooks/useDebouncedSave';

describe('useDebouncedSave', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('menunda penyimpanan 1500ms dan menggabungkan ketikan cepat menjadi 1 write', async () => {
    const saveFn = vi.fn().mockResolvedValue(undefined);
    const { result } = renderHook(() => useDebouncedSave(saveFn, 1500));

    act(() => {
      result.current.scheduleSave('a');
      result.current.scheduleSave('ab');
      result.current.scheduleSave('abc');
    });

    expect(result.current.status).toBe('saving');
    expect(saveFn).not.toHaveBeenCalled();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1499);
    });
    expect(saveFn).not.toHaveBeenCalled();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1);
    });

    expect(saveFn).toHaveBeenCalledTimes(1);
    expect(saveFn).toHaveBeenCalledWith('abc');
    expect(result.current.status).toBe('saved');
  });

  it('menyimpan langsung saat flushNow dipanggil (misal onBlur)', async () => {
    const saveFn = vi.fn().mockResolvedValue(undefined);
    const { result } = renderHook(() => useDebouncedSave(saveFn, 1500));

    act(() => {
      result.current.scheduleSave('catatan cepat');
    });

    await act(async () => {
      await result.current.flushNow();
    });

    expect(saveFn).toHaveBeenCalledTimes(1);
    expect(saveFn).toHaveBeenCalledWith('catatan cepat');
    expect(result.current.status).toBe('saved');
  });
});
