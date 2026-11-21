'use client';

import { motion } from 'framer-motion';
import Image, { type StaticImageData } from 'next/image';
import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { VARIANT } from '../animation';

type ImageViewerProps = {
  src: string | StaticImageData;
  sizes?: string;
  alt: string;
  className?: string;
  fill?: boolean;
  priority?: boolean;
};

export function ImageViewer({
  src,
  sizes,
  alt,
  className,
  fill,
  priority,
}: ImageViewerProps) {
  const [isPreviewing, setIsPreviewing] = useState<boolean>(false);

  useEffect(() => {
    if (!isPreviewing) return;

    if (typeof DisposableStack === 'undefined') {
      // ** fix for Safari not supporting DisposableStack
      document.body.classList.add('overflow-hidden');
      return () => document.body.classList.remove('overflow-hidden');
    }

    const disposer = new DisposableStack();
    document.body.classList.add('overflow-hidden');
    disposer.defer(() => document.body.classList.remove('overflow-hidden'));

    return () => disposer.dispose();
  }, [isPreviewing]);

  const handleClickOnImage = useCallback(() => {
    setIsPreviewing(state => !state);
  }, []);

  return isPreviewing ? (
    <Previewing onClick={handleClickOnImage}>
      <Image
        src={src}
        sizes={sizes}
        alt={alt}
        className={className}
        fill={fill}
        priority={priority}
      />
    </Previewing>
  ) : (
    <Normal onClick={handleClickOnImage}>
      <Image
        src={src}
        sizes={sizes}
        alt={alt}
        className={className}
        fill={fill}
        priority={priority}
      />
    </Normal>
  );
}

function Previewing({
  onClick,
  children,
}: {
  onClick: () => void;
  children: React.ReactNode;
}) {
  return createPortal(
    <motion.div
      variants={VARIANT.slide.variant(0, 30)}
      initial={VARIANT.slide.key.hidden}
      animate={VARIANT.slide.key.visible}
      exit={VARIANT.slide.key.safelyHidden}
      transition={{ type: 'spring' }}
      onClick={onClick}
      className='fixed inset-0 z-100 flex items-center justify-center p-5 backdrop-blur-xs hover:cursor-pointer'
    >
      <div className='relative size-full overflow-hidden rounded-md'>
        {children}
      </div>
      ,
    </motion.div>,
    document.getElementById('image-preview')!
  );
}

function Normal({
  onClick,
  children,
}: {
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <motion.div
      variants={VARIANT.slide.variant(0, 30)}
      initial={VARIANT.slide.key.hidden}
      animate={VARIANT.slide.key.visible}
      exit={VARIANT.slide.key.safelyHidden}
      transition={{ type: 'spring' }}
      onClick={onClick}
      className='relative h-full w-full hover:cursor-pointer'
    >
      {children}
    </motion.div>
  );
}
