'use server';

import { getFeedbackService } from '@/infrastructure/composition/factory';
import {
  ajRestrictiveAnonymous,
  handleDeniedInServerAction,
} from '@/lib/arcjet';
import type { ActionState } from '@/shared/components/form/client';
import { request } from '@arcjet/next';
import type { CreateFeedbackInput } from '../repo';
import { SubmitFeedbackSchema } from './schema';

export type SubmitFeedbackState = ActionState<void, { message: string }>;

export async function submitFeedbackFormAction(
  state: SubmitFeedbackState,
  input: unknown
): Promise<SubmitFeedbackState> {
  const parsed = SubmitFeedbackSchema.safeParse(input);
  if (!parsed.success)
    return { type: 'error', payload: { message: 'Invalid input' } };

  const result = await submitFeedbackAction({
    ...parsed.data,
    images: parsed.data.images?.map(image => ({
      ...image,
      size: image.contentLength,
    })),
  });

  return result.type === 'success' ? { ...result, payload: undefined } : result;
}

export async function submitFeedbackAction(input: CreateFeedbackInput) {
  const [service, req] = await Promise.all([getFeedbackService(), request()]);

  const decision = await ajRestrictiveAnonymous.protect(req, {
    action: 'submit-feedback-action',
  });
  if (decision.isDenied()) handleDeniedInServerAction(decision);

  return service.submitFeedback(input);
}
