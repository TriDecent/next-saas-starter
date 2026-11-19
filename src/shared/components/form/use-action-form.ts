'use client';

import type { ServiceResult } from '@/shared/types';
import { useActionState, useEffect, useEffectEvent, useRef } from 'react';
import { useForm, type FieldValues, type UseFormProps } from 'react-hook-form';
import { useShakeError } from './use-shake-error';

export type ActionState<TData, TError> =
  | ServiceResult<TData, TError>
  | { type: 'initial' };

export function useActionForm<
  TResponse extends ActionState<unknown, unknown>,
  TFieldValues extends FieldValues,
  TTransformedValues extends FieldValues = TFieldValues,
  TActionPayload = TTransformedValues,
>(params: {
  formConfiguration: UseFormProps<TFieldValues, unknown, TTransformedValues>;
  action: (
    state: Awaited<TResponse>,
    payload: TActionPayload
  ) => Promise<TResponse>;
  initialState: Awaited<TResponse>;
  onFormSuccess: (s: Extract<TResponse, { type: 'success' }>) => void;
  onFormError: (s: Extract<TResponse, { type: 'error' }>) => void;
  onFormPending: () => void;
}) {
  const {
    formConfiguration,
    action,
    initialState,
    onFormSuccess,
    onFormError,
    onFormPending,
  } = params;

  const methods = useForm<TFieldValues, unknown, TTransformedValues>(
    formConfiguration
  );
  const [state, dispatch, isPending] = useActionState(action, initialState);
  const animationScope = useShakeError(methods.formState.errors);
  const hadPendingRef = useRef(false);

  const handleFormSuccess = useEffectEvent(onFormSuccess);
  const handleFormError = useEffectEvent(onFormError);
  const handleFormPending = useEffectEvent(onFormPending);

  useEffect(() => {
    if (isPending) {
      hadPendingRef.current = true;
      handleFormPending();
      return;
    }

    if (!hadPendingRef.current) return;

    if (state.type === 'success') {
      handleFormSuccess(state as Extract<TResponse, { type: 'success' }>); // Ts cannot infer in this case
    }

    if (state.type === 'error') {
      handleFormError(state as Extract<TResponse, { type: 'error' }>); // Ts cannot infer in this case
    }

    hadPendingRef.current = false;
  }, [isPending, state]);

  return {
    methods,
    state,
    isPending,
    dispatch,
    animationScope,
  };
}
