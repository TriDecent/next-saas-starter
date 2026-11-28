import type { User } from '@/generated/prisma/client';
import type {
  CreateInvitationInput,
  GetInvitationResult,
  InvMutationResult,
} from './inv-dtos';

export interface IInvService {
  readonly actor: User;

  createInvitation(params: CreateInvitationInput): Promise<InvMutationResult>;
  getInvitation(id: string): Promise<GetInvitationResult>;
  acceptInvitation(invitationId: string): Promise<InvMutationResult>;
  rejectInvitation(invitationId: string): Promise<InvMutationResult>;
  cancelInvitation(invitationId: string): Promise<InvMutationResult>;
}
