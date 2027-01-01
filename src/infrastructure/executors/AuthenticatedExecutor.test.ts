import { describe, expect, it, vi } from 'vitest';

const { verifySudoTokenMock } = vi.hoisted(() => ({
  verifySudoTokenMock: vi.fn(),
}));

vi.mock('@/features/auth', () => ({
  verifySudoToken: verifySudoTokenMock,
}));

import { AuthenticatedExecutor } from '@/infrastructure/executors/AuthenticatedExecutor';

describe('AuthenticatedExecutor', () => {
  const executor = new AuthenticatedExecutor();
  const invalidTokenMessage = 'Invalid or expired sudo token';

  it('returns an error result without verifying or running the operation when token is missing', async () => {
    const operation = vi.fn(async () => ({ updated: true }));
    const toErrorPayload = vi.fn((error: unknown) => ({
      message: String(error),
    }));

    const result = await executor.runWithSudo({
      actorId: 'user_1',
      token: undefined,
      invalidTokenMessage,
      operation,
      toErrorPayload,
    });

    expect(result).toEqual({
      type: 'error',
      payload: { message: invalidTokenMessage },
    });
    expect(verifySudoTokenMock).not.toHaveBeenCalled();
    expect(operation).not.toHaveBeenCalled();
    expect(toErrorPayload).toHaveBeenCalledOnce();
    expect(toErrorPayload).toHaveBeenCalledWith(invalidTokenMessage);
  });

  it('returns an error result and skips the operation when sudo token verification fails', async () => {
    verifySudoTokenMock.mockResolvedValueOnce(null);
    const operation = vi.fn(async () => ({ updated: true }));
    const toErrorPayload = vi.fn((error: unknown) => ({
      message: String(error),
    }));

    const result = await executor.runWithSudo({
      actorId: 'user_1',
      token: 'expired-token',
      invalidTokenMessage,
      operation,
      toErrorPayload,
    });

    expect(result).toEqual({
      type: 'error',
      payload: { message: invalidTokenMessage },
    });
    expect(verifySudoTokenMock).toHaveBeenCalledOnce();
    expect(verifySudoTokenMock).toHaveBeenCalledWith('expired-token', 'user_1');
    expect(operation).not.toHaveBeenCalled();
    expect(toErrorPayload).toHaveBeenCalledOnce();
    expect(toErrorPayload).toHaveBeenCalledWith(invalidTokenMessage);
  });

  it('executes the operation and returns a success result when sudo token is valid', async () => {
    verifySudoTokenMock.mockResolvedValueOnce({ payload: { sub: 'user_1' } });
    const operation = vi.fn(async () => ({ updated: true }));
    const toErrorPayload = vi.fn((error: unknown) => ({
      message: String(error),
    }));

    const result = await executor.runWithSudo({
      actorId: 'user_1',
      token: 'valid-token',
      invalidTokenMessage,
      operation,
      toErrorPayload,
    });

    expect(result).toEqual({
      type: 'success',
      payload: { updated: true },
    });
    expect(verifySudoTokenMock).toHaveBeenCalledOnce();
    expect(verifySudoTokenMock).toHaveBeenCalledWith('valid-token', 'user_1');
    expect(operation).toHaveBeenCalledOnce();
    expect(toErrorPayload).not.toHaveBeenCalled();
  });

  it('maps errors thrown by the operation through toErrorPayload after sudo verification succeeds', async () => {
    const failure = new Error('Revoke failed');
    verifySudoTokenMock.mockResolvedValueOnce({ payload: { sub: 'user_1' } });
    const operation = vi.fn(async () => {
      throw failure;
    });
    const toErrorPayload = vi.fn((error: unknown) => ({
      message: error instanceof Error ? error.message : 'Unknown error',
    }));

    const result = await executor.runWithSudo({
      actorId: 'user_1',
      token: 'valid-token',
      invalidTokenMessage,
      operation,
      toErrorPayload,
    });

    expect(result).toEqual({
      type: 'error',
      payload: { message: 'Revoke failed' },
    });
    expect(verifySudoTokenMock).toHaveBeenCalledOnce();
    expect(verifySudoTokenMock).toHaveBeenCalledWith('valid-token', 'user_1');
    expect(operation).toHaveBeenCalledOnce();
    expect(toErrorPayload).toHaveBeenCalledOnce();
    expect(toErrorPayload).toHaveBeenCalledWith(failure);
  });
});
