'use client';

import { FeedbackType } from '@/generated/prisma/enums';
import { apiClient } from '@/lib/client';
import { CopyText } from '@/shared/components/client';
import {
  BaseFormLayout,
  InputField,
  SelectField,
  TextareaField,
  useActionForm,
} from '@/shared/components/form/client';
import {
  InputGroupAddon,
  InputGroupButton,
  InputGroupText,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
} from '@/shared/components/ui';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import {
  Bug,
  CopyIcon,
  Globe,
  MessageSquare,
  Palette,
  Sparkles,
} from 'lucide-react';
import { startTransition } from 'react';
import { useWatch } from 'react-hook-form';
import { FiMessageSquare } from 'react-icons/fi';
import { toast } from 'sonner';
import { createUploadFeedbackImgsUrlAction } from './create-upload-feedback-imgs-url-action';
import { ImagePicker } from './FeedbackImagePicker';
import {
  MAX_FEEDBACK_LENGTH,
  SubmitFeedbackFormSchema,
  type SubmitFeedbackFormInput,
  type SubmitFeedbackFormOutput,
  type SubmitFeedbackInput,
} from './schema';
import {
  submitFeedbackFormAction,
  type SubmitFeedbackState,
} from './submit-feedback-action';

type UploadImgsInput = { imgs: File[] };

function useUploadImages({
  onSuccess,
  onError,
  onPending,
}: {
  onSuccess: () => void;
  onError: (error: Error) => void;
  onPending: () => void;
}) {
  const uploadImgsMutation = useMutation({
    mutationFn: async ({ imgs }: UploadImgsInput) => {
      const uploadUrlResult = await createUploadFeedbackImgsUrlAction({
        images: imgs.map(img => ({
          mimeType: img.type,
          contentLength: img.size,
        })),
      });

      if (uploadUrlResult.type === 'error')
        throw new Error(uploadUrlResult.payload.message);

      await Promise.all(
        uploadUrlResult.payload.map(({ url }, index) =>
          apiClient.put(url, imgs[index], {
            headers: { 'Content-Type': imgs[index].type },
          })
        )
      );

      return uploadUrlResult.payload;
    },
    onMutate: () => onPending(),
    onSuccess: () => onSuccess(),
    onError: error => onError(error),
  });

  return { uploadImgsMutation };
}

export function FeedbackForm() {
  const { formState } = useFeedbackForm();
  const { uploadImgsMutation } = useUploadImages({
    onPending: () => {
      toast.loading('Uploading images...', {
        id: 'upload-feedback-images',
        description: 'Please wait while we upload your images.',
      });
    },
    onSuccess: () => {
      toast.success('Images uploaded successfully!', {
        id: 'upload-feedback-images',
        description: 'Your images have been uploaded successfully.',
      });
    },
    onError: error => {
      toast.error('Failed to upload images. Please try again later.', {
        id: 'upload-feedback-images',
        description: error.message,
      });
    },
  });

  return (
    <BaseFormLayout
      {...formState}
      animationRef={formState.animationScope}
      onSubmit={async data => {
        const uploadedImages =
          data.imageFiles.length > 0
            ? await uploadImgsMutation.mutateAsync({
                imgs: data.imageFiles,
              })
            : [];
        const actionPayload = {
          type: data.type,
          message: data.message,
          pageUrl: data.pageUrl,
          images: data.imageFiles.map((file, index) => ({
            key: uploadedImages[index].key,
            mimeType: file.type,
            contentLength: file.size,
          })),
        } satisfies SubmitFeedbackInput;

        startTransition(() => formState.dispatch(actionPayload));
      }}
      error={
        formState.state.type === 'error'
          ? formState.state.payload.message
          : undefined
      }
    >
      <FeedbackTypeSelect />
      <MessageTextarea />
      <PageUrlInput />
      <ImagePicker />
    </BaseFormLayout>
  );
}

function useFeedbackForm() {
  const formState = useActionForm<
    SubmitFeedbackState,
    SubmitFeedbackFormInput,
    SubmitFeedbackFormOutput,
    SubmitFeedbackInput
  >({
    action: submitFeedbackFormAction,
    initialState: { type: 'initial' },
    formConfiguration: {
      resolver: zodResolver(SubmitFeedbackFormSchema),
      defaultValues: {
        message: '',
        type: 'General',
        pageUrl: '',
        imageFiles: [],
      } as const,
      mode: 'onTouched',
    },
    onFormSuccess: () => {
      formState.methods.reset();

      toast.success('Feedback submitted successfully!', {
        id: 'submit-feedback',
        description: 'Thank you for your feedback!',
      });
    },
    onFormError: state => {
      toast.error('Failed to submit feedback. Please try again later.', {
        id: 'submit-feedback',
        description: state.payload.message,
      });
    },
    onFormPending: () => {
      toast.loading('Submitting feedback...', {
        id: 'submit-feedback',
        description: 'Please wait while we submit your feedback.',
      });
    },
  });

  return { formState };
}

function MessageTextarea() {
  return (
    <TextareaField
      id='message'
      name='message'
      labelText='Message'
      placeholder='Write your message here...'
      maxLength={MAX_FEEDBACK_LENGTH}
      addons={
        <>
          <InputGroupAddon align={'block-start'}>
            <InputGroupAddon align={'inline-start'} className='p-0'>
              <FiMessageSquare />
            </InputGroupAddon>

            <InputGroupAddon align={'inline-end'} className='ml-auto'>
              <InputGroupButton render={<CopyMessageButton />} />
            </InputGroupAddon>
          </InputGroupAddon>

          <InputGroupAddon align={'block-end'} className='border-t'>
            <InputGroupButton render={<MessageCharCounter />} />
          </InputGroupAddon>
        </>
      }
    />
  );
}

function CopyMessageButton() {
  const message = useWatch<SubmitFeedbackFormInput, 'message'>({
    name: 'message',
  });

  return (
    <CopyText text={message} onSuccess={'Copy successful!'} className=''>
      <CopyIcon className='size-4' />
    </CopyText>
  );
}

function MessageCharCounter() {
  const message = useWatch<SubmitFeedbackFormInput, 'message'>({
    name: 'message',
  });
  const currentLength = message.length;

  return (
    <InputGroupText>{`${currentLength}/${MAX_FEEDBACK_LENGTH}`}</InputGroupText>
  );
}

function PageUrlInput() {
  return (
    <InputField
      id='pageUrl'
      name='pageUrl'
      labelText='Page URL'
      addons={
        <InputGroupAddon>
          <Globe />
        </InputGroupAddon>
      }
    />
  );
}

function FeedbackTypeSelect() {
  return (
    <SelectField
      id='type'
      name='type'
      labelText='Type'
      description='What is the type of feedback you want to submit?'
      items={Object.values(FEEDBACK_TYPE_CONFIG)}
    >
      <SelectContent>
        <SelectGroup>
          <SelectLabel>Type</SelectLabel>
          {Object.entries(FEEDBACK_TYPE_CONFIG).map(([key, config]) => (
            <SelectItem key={key} value={key}>
              <span className='flex items-center gap-2'>{config.label}</span>
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </SelectField>
  );
}

const FEEDBACK_TYPE_CONFIG = {
  [FeedbackType.FeatureRequest]: {
    label: (
      <>
        <Sparkles className='text-amber-500' />
        Feature Request
      </>
    ),
    value: FeedbackType.FeatureRequest,
  },
  [FeedbackType.Bug]: {
    label: (
      <>
        <Bug className='text-rose-500' />
        Bug
      </>
    ),
    value: FeedbackType.Bug,
  },
  [FeedbackType.General]: {
    label: (
      <>
        <MessageSquare className='text-blue-500' />
        General
      </>
    ),
    value: FeedbackType.General,
  },
  [FeedbackType.UiUx]: {
    label: (
      <>
        <Palette className='text-purple-500' />
        UI/UX
      </>
    ),
    value: FeedbackType.UiUx,
  },
} as const;
