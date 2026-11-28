import type { Session, User } from '@/generated/prisma/client';
import type { ServiceResult } from '@/shared/types';
import type { OrgMembershipSummary } from '../repo';
import type {
  CreateOrgInput,
  GetOrgDetailsResult,
  GetOrgInput,
  OrgMutationResult,
  RemoveUserInput,
  SetActiveOrgInput,
  UpdateOrgInput,
  UpdateRoleInput,
} from './org-dtos';

export interface IOrganizationService {
  readonly actor: User;

  createOrg(params: CreateOrgInput): Promise<OrgMutationResult>;
  deleteOrg(organizationId: string): Promise<OrgMutationResult>;
  updateOrg(params: UpdateOrgInput): Promise<OrgMutationResult>;
  getActiveOrgId(): Session['activeOrganizationId'];
  listMyOrgs(): Promise<
    ServiceResult<OrgMembershipSummary[], { message: string }>
  >;
  toggleOrgStatus(params: SetActiveOrgInput): Promise<OrgMutationResult>;
  getOrgDetails(input: GetOrgInput): Promise<GetOrgDetailsResult>;
  updateRole(params: UpdateRoleInput): Promise<OrgMutationResult>;
  removeMember(params: RemoveUserInput): Promise<OrgMutationResult>;
}
