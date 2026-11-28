import type { ServiceResult } from '@/shared/types';

export type AccountSecurityMutationResult = ServiceResult<
  void,
  { message: string }
>;

export type AuthenticatePriorResult = ServiceResult<
  { sudoToken: string },
  { message: string }
>;

export type Enable2FAResult = ServiceResult<
  {
    totpURI: string;
    backupCodes: string[];
  },
  { message: string }
>;

export type GenerateBackUpCodesResult = ServiceResult<
  { backupCodes: string[] },
  { message: string }
>;

export type ChangeEmailInput = {
  newEmail: string;
  callbackURL: string;
};

export type ChangePasswordInput = {
  currentPassword: string;
  newPassword: string;
  revokeOtherSessions?: boolean;
};

export type GenerateBackUpCodesInput = {
  totpCode: string;
  password: string;
  trustDevice?: boolean;
};
