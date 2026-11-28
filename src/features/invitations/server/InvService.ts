import { AppPolicy } from '@/features/authorization/global';
import type { User } from '@/generated/prisma/client';
import type { IAuthenticatedExecutor } from '@/infrastructure/executors';
import { auth } from '@/lib/auth';
import { getErrorMessage } from '@/shared/utils';
import type {
  CreateInvitationInput,
  GetInvitationResult,
  InvMutationResult,
} from './inv-dtos';
import type { IInvService } from './IInvService';

type InvServiceDependencies = {
  serviceExecutor: IAuthenticatedExecutor;
  actor: User;
  headers: Headers;
};

export class InvService implements IInvService {
  private readonly _serviceExecutor: IAuthenticatedExecutor;
  private readonly _actor: User;
  private readonly _headers: Headers;

  private readonly _policy: ReturnType<typeof AppPolicy.getInvitationPolicyFor>;

  constructor({ serviceExecutor, actor, headers }: InvServiceDependencies) {
    this._serviceExecutor = serviceExecutor;
    this._actor = actor;
    this._headers = headers;
    this._policy = AppPolicy.getInvitationPolicyFor(this._actor);
  }

  async createInvitation(
    params: CreateInvitationInput
  ): Promise<InvMutationResult> {
    return this._serviceExecutor.runSafely(async () => {
      this._policy.assertCanCreateInvitation();

      await auth.api.createInvitation({
        body: params,
        headers: this._headers,
      });
    }, this.handleError);
  }

  getInvitation(id: string): Promise<GetInvitationResult> {
    return this._serviceExecutor.runSafely(
      () =>
        auth.api.getInvitation({
          query: { id },
          headers: this._headers,
        }),
      this.handleError
    );
  }

  acceptInvitation(invitationId: string): Promise<InvMutationResult> {
    return this._serviceExecutor.runSafely(async () => {
      await auth.api.acceptInvitation({
        body: { invitationId },
        headers: this._headers,
      });
    }, this.handleError);
  }

  rejectInvitation(invitationId: string): Promise<InvMutationResult> {
    return this._serviceExecutor.runSafely(async () => {
      await auth.api.rejectInvitation({
        body: { invitationId },
        headers: this._headers,
      });
    }, this.handleError);
  }

  cancelInvitation(invitationId: string): Promise<InvMutationResult> {
    return this._serviceExecutor.runSafely(async () => {
      await auth.api.cancelInvitation({
        body: { invitationId },
        headers: this._headers,
      });
    }, this.handleError);
  }

  get actor() {
    return this._actor;
  }
  private handleError(error: unknown): { message: string } {
    return { message: getErrorMessage(error) };
  }
}
