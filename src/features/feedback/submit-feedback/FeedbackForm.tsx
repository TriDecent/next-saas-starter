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
import { startTransition, type ReactNode } from 'react';
import { useWatch } from 'react-hook-form';
import { FiMessageSquare } from 'react-icons/fi';
import { toast } from 'sonner';
import { createUploadFeedbackImageUrlsAction } from './create-upload-feedback-image-urls-action';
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

export function FeedbackForm() {
  const form = useFeedbackForm();
  const uploadImages = useUploadFeedbackImages();

  const handleSubmit = async (data: SubmitFeedbackFormOutput) => {
    const uploadedImages =
      data.imageFiles.length > 0
        ? await uploadImages.mutateAsync(data.imageFiles)
        : [];

    const payload = {
      type: data.type,
      message: data.message,
      pageUrl: data.pageUrl,
      images: data.imageFiles.map((file, index) => ({
        key: uploadedImages[index].key,
        mimeType: file.type,
        contentLength: file.size,
      })),
    } satisfies SubmitFeedbackInput;

    startTransition(() => form.dispatch(payload));
  };

  return (
    <BaseFormLayout
      {...form}
      animationRef={form.animationScope}
      onSubmit={handleSubmit}
      error={
        form.state.type === 'error' ? form.state.payload.message : undefined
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
        type: FeedbackType.General,
        pageUrl: '',
        imageFiles: [],
      },
      mode: 'onTouched',
    },
    onFormPending: () => {
      toast.loading('Submitting feedback...', {
        id: TOAST_ID.submit,
        description: 'Please wait while we submit your feedback.',
      });
    },
    onFormSuccess: () => {
      formState.methods.reset();
      toast.success('Feedback submitted successfully!', {
        id: TOAST_ID.submit,
        description: 'Thank you for your feedback!',
      });
    },
    onFormError: state => {
      toast.error('Failed to submit feedback. Please try again later.', {
        id: TOAST_ID.submit,
        description: state.payload.message,
      });
    },
  });

  return formState;
}

function useUploadFeedbackImages() {
  return useMutation({
    mutationFn: async (files: File[]) => {
      const result = await createUploadFeedbackImageUrlsAction({
        images: files.map(file => ({
          mimeType: file.type,
          contentLength: file.size,
        })),
      });

      if (result.type === 'error') throw new Error(result.payload.message);

      await Promise.all(
        result.payload.map(({ url }, index) =>
          apiClient.put(url, files[index], {
            headers: { 'Content-Type': files[index].type },
          })
        )
      );

      return result.payload;
    },
    onMutate: () => {
      toast.loading('Uploading images...', {
        id: TOAST_ID.upload,
        description: 'Please wait while we upload your images.',
      });
    },
    onSuccess: () => {
      toast.success('Images uploaded successfully!', {
        id: TOAST_ID.upload,
        description: 'Your images have been uploaded successfully.',
      });
    },
    onError: error => {
      toast.error('Failed to upload images. Please try again later.', {
        id: TOAST_ID.upload,
        description: error.message,
      });
    },
  });
}

function FeedbackTypeSelect() {
  const FEEDBACK_TYPE_ITEMS = Object.entries(FEEDBACK_TYPE_OPTION).map(
    ([value, { label, icon }]) => ({
      value,
      label: (
        <span className='flex items-center gap-2'>
          {icon}
          {label}
        </span>
      ),
    })
  );

  return (
    <SelectField
      id='type'
      name='type'
      labelText='Type'
      description='What is the type of feedback you want to submit?'
      items={FEEDBACK_TYPE_ITEMS}
    >
      <SelectContent>
        <SelectGroup>
          <SelectLabel>Type</SelectLabel>
          {FEEDBACK_TYPE_ITEMS.map(({ value, label }) => (
            <SelectItem key={value} value={value}>
              {label}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </SelectField>
  );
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
          <InputGroupAddon align='block-start'>
            <InputGroupAddon align='inline-start' className='p-0'>
              <FiMessageSquare />
            </InputGroupAddon>

            <InputGroupAddon align='inline-end' className='ml-auto'>
              <InputGroupButton render={<CopyMessageButton />} />
            </InputGroupAddon>
          </InputGroupAddon>

          <InputGroupAddon align='block-end' className='border-t'>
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
    <CopyText text={message} onSuccess='Copy successful!'>
      <CopyIcon className='size-4' />
    </CopyText>
  );
}

function MessageCharCounter() {
  const message = useWatch<SubmitFeedbackFormInput, 'message'>({
    name: 'message',
  });

  return (
    <InputGroupText>{`${message.length}/${MAX_FEEDBACK_LENGTH}`}</InputGroupText>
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

const TOAST_ID = {
  upload: 'upload-feedback-images',
  submit: 'submit-feedback',
} as const;

const FEEDBACK_TYPE_OPTION = {
  [FeedbackType.FeatureRequest]: {
    label: 'Feature Request',
    icon: <Sparkles className='size-4 text-amber-500' />,
  },
  [FeedbackType.Bug]: {
    label: 'Bug',
    icon: <Bug className='size-4 text-rose-500' />,
  },
  [FeedbackType.General]: {
    label: 'General',
    icon: <MessageSquare className='size-4 text-blue-500' />,
  },
  [FeedbackType.UiUx]: {
    label: 'UI/UX',
    icon: <Palette className='size-4 text-purple-500' />,
  },
} as const satisfies Record<FeedbackType, { label: string; icon: ReactNode }>;
