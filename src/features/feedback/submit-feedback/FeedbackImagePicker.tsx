'use client';

import { MediaSlider } from '@/shared/components';
import { Button } from '@/shared/components/ui';
import { usePickImages } from '@/shared/hooks/client';
import { ImagePlus } from 'lucide-react';
import { useFormContext, useFormState } from 'react-hook-form';
import { type SubmitFeedbackFormInput } from './schema';

export function ImagePicker() {
  const { setValue, control } = useFormContext<SubmitFeedbackFormInput>();
  const {
    errors: { imageFiles: imgsError },
  } = useFormState({ control, name: 'imageFiles' });

  const { previewImgs, handleAddImgs, handleDeleteImg } = usePickImages({
    onImgsUpdate: files => {
      setValue('imageFiles', files, {
        shouldValidate: true,
        shouldTouch: true,
        shouldDirty: true,
      });
    },
  });

  const imageErrorMessages = [
    imgsError?.message,
    imgsError?.root?.message,
    ...(Array.isArray(imgsError) ? imgsError.map(error => error?.message) : []),
  ].filter((message): message is string => Boolean(message));

  const uniqueImageErrorMessages = [...new Set(imageErrorMessages)];

  return (
    <div className='space-y-6'>
      {previewImgs.length > 0 && (
        <MediaSlider
          images={previewImgs.map(({ previewUrl }) => ({
            url: previewUrl,
            alt: 'Feedback image',
          }))}
          title={'Feedback IMGs'}
          onDeleteImgClick={handleDeleteImg}
        />
      )}

      <Button onClick={handleAddImgs} variant='outline' className='gap-2'>
        <ImagePlus />
        Add image
      </Button>

      {uniqueImageErrorMessages.length > 0 && (
        <ul role='alert' className='text-destructive space-y-1 text-sm'>
          {uniqueImageErrorMessages.map(message => (
            <li key={message}>{message}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
