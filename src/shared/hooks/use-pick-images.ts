'use client';

import { openFilePicker } from '@/shared/utils';
import { useEffect, useEffectEvent, useRef, useState } from 'react';

type ImagePreview = {
  file: File;
  previewUrl: string;
};

type UsePickImagesProps = {
  onImageFilesUpdate?: (files: File[]) => void;
};

type PreviewDisposer = {
  dispose: () => void;
};

export function usePickImages({ onImageFilesUpdate }: UsePickImagesProps) {
  const [previewImages, setPreviewImages] = useState<ImagePreview[]>([]);
  const previewDisposers = useRef(new Map<string, PreviewDisposer>());
  const onImageFilesUpdateEvent = useEffectEvent((files: File[]) =>
    onImageFilesUpdate?.(files)
  );

  const handleAddImages = async () => {
    const files = await openFilePicker({
      accept: 'image/*',
      multiple: true,
    });

    const newImages = files.map(file => {
      let previewUrl: string;
      let disposer: PreviewDisposer;

      if (typeof DisposableStack === 'undefined') {
        // ** fix for Safari not supporting DisposableStack
        previewUrl = URL.createObjectURL(file);
        disposer = {
          dispose: () => URL.revokeObjectURL(previewUrl),
        };
      } else {
        const disposableStack = new DisposableStack();
        previewUrl = disposableStack.adopt(URL.createObjectURL(file), url =>
          URL.revokeObjectURL(url)
        );
        disposer = disposableStack;
      }

      previewDisposers.current.set(previewUrl, disposer);

      return { file, previewUrl };
    });

    setPreviewImages(current => [...current, ...newImages]);
  };

  const handleDeleteImage = (selectedUrl: string) => {
    previewDisposers.current.get(selectedUrl)?.dispose();
    previewDisposers.current.delete(selectedUrl);

    setPreviewImages(current =>
      current.filter(img => img.previewUrl !== selectedUrl)
    );
  };

  const handleClearImages = () => {
    previewDisposers.current.forEach(disposer => disposer.dispose());
    previewDisposers.current.clear();

    setPreviewImages([]);
  };

  useEffect(() => {
    onImageFilesUpdateEvent(previewImages.map(img => img.file));
  }, [previewImages]);

  useEffect(() => {
    const disposers = previewDisposers.current;

    return () => {
      disposers.forEach(disposer => disposer.dispose());
      disposers.clear();
    };
  }, []);

  return {
    previewImages,
    handleAddImages,
    handleDeleteImage,
    handleClearImages,
  };
}
