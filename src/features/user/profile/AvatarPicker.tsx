'use client';

import { apiClient } from '@/lib/axios';
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
  Button,
} from '@/shared/components/ui';
import { usePickImages } from '@/shared/hooks/client';
import { getInitials } from '@/shared/utils';
import { useMutation } from '@tanstack/react-query';
import { cn } from 'cn';
import { Camera, Check, Loader2, X } from 'lucide-react';
import { usePathname } from 'next/dist/client/components/navigation';
import { useState } from 'react';
import { toast } from 'sonner';
import { createAvatarUploadUrlAction } from './create-avatar-upload-url';
import { updateProfileAction } from './update-profile-action';

type AvatarPickerProps = {
  image?: string;
  name: string;
  className?: string;
};

export function AvatarPicker({ image, name, className }: AvatarPickerProps) {
  const { previewImages, handleAddImages } = usePickImages({});
  const previewAvatar = previewImages.at(-1);
  const uploadAvatar = useUploadAvatar();
  const isUploading = uploadAvatar.isPending;
  const fallback = getInitials(name);

  const confirmUpload = async () => {
    if (!previewAvatar || isUploading) return false;

    const result = await uploadAvatar.mutateAsync({
      avatar: previewAvatar.file,
    });

    return result.type === 'success';
  };

  return (
    <div className={cn('relative w-fit', className)}>
      <AvatarPreview
        image={image}
        previewUrl={previewAvatar?.previewUrl}
        alt={name}
        fallback={fallback}
        isUploading={isUploading}
        onPick={handleAddImages}
        onConfirm={confirmUpload}
      />
    </div>
  );
}

function useUploadAvatar() {
  const pathname = usePathname();

  return useMutation({
    mutationFn: async ({ avatar }: { avatar: File }) => {
      const createUrlResult = await createAvatarUploadUrlAction({
        mimeType: avatar.type,
        contentLength: avatar.size,
      });

      if (createUrlResult.type === 'error')
        throw new Error(createUrlResult.payload.message);

      await apiClient.put(createUrlResult.payload.url, avatar, {
        headers: { 'Content-Type': avatar.type },
      });

      return updateProfileAction(
        { image: createUrlResult.payload.key },
        { callbackURL: pathname }
      );
    },
    onMutate: () => {
      toast.loading('Uploading avatar...', {
        id: 'upload-avatar',
        description: 'Please wait while we upload your avatar.',
      });
    },
    onSuccess: () => {
      toast.success('Avatar uploaded successfully!', {
        id: 'upload-avatar',
        description: 'Your avatar has been uploaded successfully.',
      });
    },
    onError: error => {
      toast.error('Failed to upload avatar. Please try again later.', {
        id: 'upload-avatar',
        description: error.message,
      });
    },
  });
}

type AvatarPreviewProps = {
  image?: string;
  previewUrl?: string;
  alt: string;
  fallback: string;
  isUploading: boolean;
  onPick: () => void;
  onConfirm: () => Promise<boolean>;
};

function AvatarPreview({
  image,
  previewUrl,
  alt,
  fallback,
  isUploading,
  onPick,
  onConfirm,
}: AvatarPreviewProps) {
  const [dismissedPreviewUrl, setDismissedPreviewUrl] = useState<string | null>(
    null
  );

  const isPreviewActive = !!(previewUrl && previewUrl !== dismissedPreviewUrl);

  const dismissPreview = () => {
    setDismissedPreviewUrl(previewUrl ?? null);
  };

  const confirmPreview = async () => {
    if (isUploading) return;

    const succeeded = await onConfirm();
    if (succeeded) dismissPreview();
  };

  return (
    <>
      <AvatarButton
        image={image}
        previewUrl={previewUrl}
        isPreviewActive={isPreviewActive}
        alt={alt}
        fallback={fallback}
        isUploading={isUploading}
        onPick={onPick}
      />

      {isPreviewActive && (
        <PreviewPill
          isUploading={isUploading}
          onConfirm={confirmPreview}
          onCancel={dismissPreview}
          className='absolute bottom-0 left-1/2 -translate-x-1/2'
        />
      )}
    </>
  );
}

type AvatarButtonProps = {
  image?: string;
  previewUrl?: string;
  isPreviewActive: boolean;
  alt: string;
  fallback: string;
  isUploading: boolean;
  onPick: () => void;
};

function AvatarButton({
  image,
  previewUrl,
  isPreviewActive,
  alt,
  fallback,
  isUploading,
  onPick,
}: AvatarButtonProps) {
  const src = isPreviewActive ? previewUrl : image;

  return (
    <div className={cn('group relative', isPreviewActive && 'pb-2.5')}>
      <button
        type='button'
        disabled={isUploading}
        onClick={onPick}
        aria-label={`Change avatar for ${alt}`}
        className={cn(
          'focus-visible:ring-ring block rounded-full outline-none focus-visible:ring-2',
          isPreviewActive && 'ring-ring ring-2',
          isUploading && 'cursor-not-allowed opacity-70'
        )}
      >
        <Avatar className='size-20 border'>
          <AvatarImage
            src={src}
            alt={alt}
            className='object-cover'
            loading='lazy'
          />
          <AvatarFallback className='text-2xl font-semibold'>
            {fallback}
          </AvatarFallback>
        </Avatar>

        <span
          className={cn(
            'absolute inset-0 flex items-center justify-center rounded-full bg-black/45 text-white opacity-0 transition-opacity',
            !isUploading &&
              'group-hover:opacity-100 group-focus-visible:opacity-100'
          )}
        >
          <Camera className='size-5' />
        </span>
      </button>

      {isUploading && (
        <span className='absolute inset-0 flex items-center justify-center rounded-full bg-black/55 text-white'>
          <Loader2 className='size-5 animate-spin' />
        </span>
      )}
    </div>
  );
}

type PreviewPillProps = {
  isUploading: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  className?: string;
};

function PreviewPill({
  isUploading,
  onConfirm,
  onCancel,
  className,
}: PreviewPillProps) {
  return (
    <div
      className={cn(
        'bg-popover flex items-center gap-1 rounded-full border p-0.5 shadow-sm',
        className
      )}
    >
      <Button
        type='button'
        size='sm'
        disabled={isUploading}
        onClick={onConfirm}
        className='h-6 gap-1 rounded-full px-2.5 text-xs'
      >
        <Check className='size-3' />
        <span>{isUploading ? 'Saving' : 'Confirm'}</span>
      </Button>

      <Button
        type='button'
        variant='ghost'
        size='sm'
        disabled={isUploading}
        onClick={onCancel}
        aria-label='Cancel avatar preview'
        className='size-6 rounded-full p-0'
      >
        <X className='size-3' />
      </Button>
    </div>
  );
}
