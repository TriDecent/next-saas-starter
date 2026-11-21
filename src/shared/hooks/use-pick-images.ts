'use client';

import { openFilePicker } from '@/shared/utils';
import { useEffect, useEffectEvent, useRef, useState } from 'react';

type ImagePreview = {
  file: File;
  previewUrl: string;
};

type UsePickImagesProps = {
  onImageFilesUpdate: (files: File[]) => void;
};

type PreviewDisposer = {
  dispose: () => void;
};

export function usePickImages({ onImageFilesUpdate }: UsePickImagesProps) {
  const [previewImgs, setPreviewImgs] = useState<ImagePreview[]>([]);
  const previewDisposers = useRef(new Map<string, PreviewDisposer>());
  const onImageFilesUpdateEvent = useEffectEvent(onImageFilesUpdate);

  const handleAddImgs = async () => {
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

    setPreviewImgs(current => [...current, ...newImages]);
  };

  const handleDeleteImg = (selectedUrl: string) => {
    previewDisposers.current.get(selectedUrl)?.dispose();
    previewDisposers.current.delete(selectedUrl);

    setPreviewImgs(current =>
      current.filter(img => img.previewUrl !== selectedUrl)
    );
  };

  const handleClearImgs = () => {
    previewDisposers.current.forEach(disposer => disposer.dispose());
    previewDisposers.current.clear();

    setPreviewImgs([]);
  };

  useEffect(() => {
    onImageFilesUpdateEvent(previewImgs.map(img => img.file));
  }, [previewImgs]);

  useEffect(() => {
    const disposers = previewDisposers.current;

    return () => {
      disposers.forEach(disposer => disposer.dispose());
      disposers.clear();
    };
  }, []);

  return { previewImgs, handleAddImgs, handleDeleteImg, handleClearImgs };
}
