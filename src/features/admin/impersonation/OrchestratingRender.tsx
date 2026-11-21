'use client';

import { VARIANT } from '@/shared/animation';
import { useScrollDirection } from '@/shared/hooks/client';
import { AnimatePresence, motion } from 'framer-motion';
import type { ReactNode } from 'react';

export function OrchestratingRender({
  first,
  second,
}: {
  first: ReactNode;
  second: ReactNode;
}) {
  const scrollDirection = useScrollDirection();

  return (
    <AnimatePresence>
      {scrollDirection !== 'down' ? (
        <motion.div
          variants={VARIANT.slide.variant(0, -30)}
          initial={VARIANT.slide.key.hidden}
          animate={VARIANT.slide.key.visible}
          exit={VARIANT.slide.key.safelyHidden}
          transition={{ type: 'spring' }}
          key='first'
          className='fixed inset-x-0 top-20 z-9999'
        >
          {first}
        </motion.div>
      ) : null}

      {scrollDirection !== 'down' ? (
        <motion.div
          variants={VARIANT.slide.variant(0, 30)}
          initial={VARIANT.slide.key.hidden}
          animate={VARIANT.slide.key.visible}
          exit={VARIANT.slide.key.safelyHidden}
          transition={{ type: 'spring' }}
          key='second'
          className='fixed inset-x-0 bottom-6 z-9999'
        >
          {second}
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
