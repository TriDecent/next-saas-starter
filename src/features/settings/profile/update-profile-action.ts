'use server';

import {
  UpdateProfileSchema,
  type UpdateProfile,
} from '@/features/user/schema';
import { getUserService } from '@/infrastructure/composition/factory';
import {
  ajRestrictiveAuthenticated,
  handleDeniedInServerAction,
} from '@/lib/arcjet';
import type { ActionState } from '@/shared/components/form/client';
import { request } from '@arcjet/next';

export type UpdateProfileState = ActionState<void, { message: string }>;

export async function updateProfileFormAction(
  _state: UpdateProfileState,
  input: unknown
): Promise<UpdateProfileState> {
  const parsedResult = UpdateProfileSchema.safeParse(input);

  if (!parsedResult.success) return INVALID_INPUT_STATE;

  return updateProfileAction(parsedResult.data, {});
}

export async function updateProfileAction(
  profileData: UpdateProfile,
  { callbackURL }: { callbackURL?: string } = {}
) {
  const parsedResult = UpdateProfileSchema.safeParse(profileData);
  if (!parsedResult.success) return INVALID_INPUT_STATE;

  const [req, service] = await Promise.all([
    request(),
    getUserService(callbackURL),
  ]);

  const decision = await ajRestrictiveAuthenticated.protect(req, {
    userId: service.actor.id,
    action: 'sa-update-profile',
  });

  if (decision.isDenied()) handleDeniedInServerAction(decision, callbackURL);

  return service.updateProfile(parsedResult.data);
}

const INVALID_INPUT_STATE = {
  type: 'error',
  payload: { message: 'Invalid input' },
} as const satisfies UpdateProfileState;
