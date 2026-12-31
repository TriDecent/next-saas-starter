import { BaseExecutor } from '@/infrastructure/executors/BaseExecutor';
import { describe, expect, it, vi } from 'vitest';

describe('BaseExecutor', () => {
  const executor = new BaseExecutor();

  it('returns a success result when the operation resolves', async () => {
    const toErrorPayload = vi.fn((error: unknown) => ({
      message: String(error),
    }));

    const result = await executor.runSafely(
      async () => ({ id: 'user_1', role: 'admin' }),
      toErrorPayload
    );

    expect(result).toEqual({
      type: 'success',
      payload: { id: 'user_1', role: 'admin' },
    });
    expect(toErrorPayload).not.toHaveBeenCalled();
  });

  it('maps rejected Error instances through toErrorPayload', async () => {
    const failure = new Error('Database timeout');
    const toErrorPayload = vi.fn((error: unknown) => ({
      message: error instanceof Error ? error.message : 'Unknown error',
    }));

    const result = await executor.runSafely(async () => {
      throw failure;
    }, toErrorPayload);

    expect(result).toEqual({
      type: 'error',
      payload: { message: 'Database timeout' },
    });
    expect(toErrorPayload).toHaveBeenCalledOnce();
    expect(toErrorPayload).toHaveBeenCalledWith(failure);
  });

  it('maps non-Error thrown values through toErrorPayload', async () => {
    const toErrorPayload = vi.fn((error: unknown) => ({
      message: typeof error === 'string' ? error : 'Unknown error',
    }));

    const result = await executor.runSafely(async () => {
      throw 'Rate limit exceeded';
    }, toErrorPayload);

    expect(result).toEqual({
      type: 'error',
      payload: { message: 'Rate limit exceeded' },
    });
    expect(toErrorPayload).toHaveBeenCalledOnce();
    expect(toErrorPayload).toHaveBeenCalledWith('Rate limit exceeded');
  });
});
