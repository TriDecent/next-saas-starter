import { verifySudoToken } from '@/features/auth';
import type { User } from '@/generated/prisma/client';
import type { ServiceResult } from '@/shared/types';
import { BaseExecutor, type IBaseExecutor } from './BaseExecutor';

export type RunWithSudoInput<TSuccess, TError> = {
  actorId: User['id'];
  token?: string;
  invalidTokenMessage: string;
  operation: () => Promise<TSuccess>;
  toErrorPayload: (error: unknown) => TError;
};

export interface IAuthenticatedExecutor extends IBaseExecutor {
  runWithSudo<TSuccess, TError>(
    input: RunWithSudoInput<TSuccess, TError>
  ): Promise<ServiceResult<TSuccess, TError>>;
}

export class AuthenticatedExecutor
  extends BaseExecutor
  implements IAuthenticatedExecutor
{
  async runWithSudo<TSuccess, TError>({
    actorId,
    token,
    invalidTokenMessage,
    operation,
    toErrorPayload,
  }: RunWithSudoInput<TSuccess, TError>): Promise<
    ServiceResult<TSuccess, TError>
  > {
    const isValid = token ? await verifySudoToken(token, actorId) : false;

    return isValid
      ? this.runSafely(operation, toErrorPayload)
      : { type: 'error', payload: toErrorPayload(invalidTokenMessage) };
  }
}
