import Autoplay from 'embla-carousel-autoplay';
import type React from 'react';
import { Card, CardContent } from './ui';
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  type CarouselApi,
} from './ui/client';

type MediaSliderProps<T> = {
  items: T[];
  renderItem: (item: T) => React.ReactElement;
  renderNavigation?: React.ReactElement;
  onApiChange?: (api: CarouselApi) => void;
};

export function MediaSlider<T extends { key: string }>({
  items,
  renderItem,
  renderNavigation,
  onApiChange,
}: MediaSliderProps<T>) {
  return (
    <Carousel
      setApi={onApiChange}
      plugins={[
        Autoplay({
          delay: 2000,
          stopOnInteraction: false,
          stopOnMouseEnter: true,
        }),
      ]}
      className='w-full'
    >
      <CarouselContent className='-ml-1'>
        {items.map(item => (
          <CarouselItem key={item.key} className='basis-1/2 pl-1 lg:basis-1/3'>
            <div className='p-1'>
              <Card className='p-0'>
                <CardContent
                  className={`group/media-slider relative flex aspect-square items-center justify-center`}
                >
                  {renderItem(item)}
                </CardContent>
              </Card>
            </div>
          </CarouselItem>
        ))}
      </CarouselContent>

      {renderNavigation}
    </Carousel>
  );
}
