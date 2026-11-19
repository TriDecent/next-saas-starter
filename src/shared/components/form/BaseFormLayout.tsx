'use client';

import { Button, Separator } from '@/shared/components/ui';
import { Field, FieldError, FieldGroup } from '@/shared/components/ui/client';
import type { ReactNode, RefObject } from 'react';
import {
  FormProvider,
  type FieldValues,
  type SubmitHandler,
  type UseFormReturn,
} from 'react-hook-form';
import { GiConfirmed } from 'react-icons/gi';
import { MiniLoader } from '../MiniLoading';

type BaseFormLayoutProps<
  TFieldValues extends FieldValues,
  TTransformedValues extends FieldValues = TFieldValues,
> = {
  methods: UseFormReturn<TFieldValues, unknown, TTransformedValues>;
  onSubmit: SubmitHandler<TTransformedValues>;
  children: ReactNode;
  error?: string;
  animationRef?: RefObject<HTMLFormElement>;
  isPending: boolean;
  submit?: ReactNode;
  className?: string;
  shouldRenderSubmitButton?: boolean;
};

export function BaseFormLayout<
  TFieldValues extends FieldValues,
  TTransformedValues extends FieldValues = TFieldValues,
>({
  methods,
  onSubmit,
  error,
  animationRef,
  isPending,
  children,
  submit: submit = 'Confirm',
  className,
  shouldRenderSubmitButton = true,
}: BaseFormLayoutProps<TFieldValues, TTransformedValues>) {
  const combinedErrors = [
    ...(error ? [{ message: error }] : []),
    ...(Object.values(methods.formState.errors) as { message: string }[]),
  ];

  return (
    <FormProvider {...methods}>
      <form
        ref={animationRef}
        onSubmit={methods.handleSubmit(onSubmit)}
        className={className}
      >
        <FieldGroup>
          {children}

          {shouldRenderSubmitButton ? (
            <>
              <Separator />

              <div className='mt-2 flex flex-col gap-2 sm:ml-auto sm:flex-row'>
                <Button
                  disabled={isPending}
                  type='submit'
                  className='order-1 w-full min-w-32 sm:order-2 sm:w-fit'
                >
                  {isPending ? (
                    <MiniLoader />
                  ) : (
                    (submit ?? (
                      <>
                        <GiConfirmed className='mr-2' /> Confirm
                      </>
                    ))
                  )}
                </Button>

                <Button
                  type='reset'
                  variant={'ghost'}
                  disabled={isPending}
                  onClick={() => methods.reset()}
                  className='order-2 w-full sm:order-1 sm:w-fit'
                >
                  Cancel
                </Button>
              </div>
            </>
          ) : null}

          {combinedErrors.length > 0 ? (
            <Field data-invalid>
              <FieldError errors={combinedErrors} className='text-center' />
            </Field>
          ) : null}
        </FieldGroup>
      </form>
    </FormProvider>
  );
}
