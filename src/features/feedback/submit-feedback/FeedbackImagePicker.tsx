'use client';

import { MediaSlider } from '@/shared/components';
import { ImageViewer } from '@/shared/components/client';
import { Button } from '@/shared/components/ui';
import {
  CarouselNext,
  CarouselPrevious,
  type CarouselApi,
} from '@/shared/components/ui/client';
import { usePickImages } from '@/shared/hooks/client';
import { ImagePlus, X } from 'lucide-react';
import { useState, useSyncExternalStore } from 'react';
import {
  useFormContext,
  useFormState,
  type FieldError,
  type Merge,
} from 'react-hook-form';
import { type SubmitFeedbackFormInput } from './schema';

export function ImagePicker() {
  const { setValue, control } = useFormContext<SubmitFeedbackFormInput>();
  const {
    errors: { imageFiles: imgsError },
  } = useFormState({ control, name: 'imageFiles' });

  const { previewImgs, handleAddImgs, handleDeleteImg } = usePickImages({
    onImageFilesUpdate: files => {
      setValue('imageFiles', files, {
        shouldValidate: true,
        shouldTouch: true,
        shouldDirty: true,
      });
    },
  });

  const sliderImages = previewImgs.map(({ previewUrl }) => ({
    url: previewUrl,
    alt: 'Feedback image',
  })) satisfies ImageItem[];

  const uniqueImageErrorMessages = getUniqueImageErrorMessages(imgsError);

  return (
    <div className='space-y-6'>
      {sliderImages.length > 0 && (
        <ImagePreview
          images={sliderImages}
          onDeleteImageClick={handleDeleteImg}
        />
      )}

      <Button
        type='button'
        onClick={handleAddImgs}
        variant='outline'
        className='gap-2'
      >
        <ImagePlus className='size-4' />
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

type ImageItem = { url: string; alt: string };
function ImagePreview({
  images,
  onDeleteImageClick,
}: {
  images: ImageItem[];
  onDeleteImageClick: (url: ImageItem['url']) => void;
}) {
  const [api, setApi] = useState<CarouselApi>();
  const current = useCarouselSlideIndex(api);

  return (
    <div className='space-y-2'>
      <MediaSlider
        items={images.map(image => ({ ...image, key: image.url }))}
        renderItem={({ url, alt }) => (
          <div className='group/media-slider relative flex aspect-square items-center justify-center'>
            <ImageViewer
              src={url}
              alt={alt}
              fill
              className='bg-muted/40 object-contain'
              sizes='(max-width: 768px) 100vw, 33vw'
            />

            {onDeleteImageClick && (
              <Button
                type='button'
                onClick={() => onDeleteImageClick(url)}
                size={'icon-sm'}
                className={`absolute top-1.5 right-1.5 z-10 rounded-full transition-opacity duration-200 group-hover/media-slider:opacity-100 sm:opacity-0`}
              >
                <X className='h-3.5 w-3.5' />
              </Button>
            )}
          </div>
        )}
        onApiChange={setApi}
        renderNavigation={
          <div className='mt-3 flex items-center justify-between px-1'>
            <div className='flex items-center gap-2'>
              <span className='text-muted-foreground text-xs font-medium tracking-wide'>
                Feedback IMG(s)
              </span>
              <span className='bg-muted text-foreground rounded-md border px-2 py-0.5 text-xs font-medium tabular-nums'>
                {`${current + 1} / ${images.length}`}
              </span>
            </div>

            {images.length > 1 && (
              <div className='flex items-center gap-1.5'>
                <CarouselPrevious className='static size-7' />
                <CarouselNext className='static size-7' />
              </div>
            )}
          </div>
        }
      />
    </div>
  );
}

function useCarouselSlideIndex(api: CarouselApi) {
  return useSyncExternalStore(
    onStoreChange => {
      if (!api) return () => {};

      const disposer = new DisposableStack();
      disposer.adopt(api.on('autoplay:play', onStoreChange), value =>
        value.off('autoplay:play', onStoreChange)
      );
      disposer.adopt(api.on('select', onStoreChange), value =>
        value.off('select', onStoreChange)
      );

      return () => disposer.dispose();
    },
    () => api?.selectedScrollSnap() ?? 0,
    () => 0
  );
}

function getUniqueImageErrorMessages(
  imgsError: Merge<FieldError, (FieldError | undefined)[]> | undefined
): string[] {
  const rawMessages = [
    imgsError?.message,
    imgsError?.root?.message,
    ...(Array.isArray(imgsError)
      ? imgsError.map((error: FieldError | undefined) => error?.message)
      : []),
  ];

  const messages = rawMessages.filter((message): message is string =>
    Boolean(message)
  );

  return [...new Set(messages)];
}
