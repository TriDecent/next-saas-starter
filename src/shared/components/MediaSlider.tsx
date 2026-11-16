import { X } from 'lucide-react';
import Image from 'next/image';
import { Button, Card, CardContent } from './ui';
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from './ui/client';

type MediaSliderProps = {
  images: { url: string; alt: string }[];
  title: string;
  onDeleteImgClick?: (clickedUrl: string) => void;
};

export function MediaSlider({
  images,
  title,
  onDeleteImgClick,
}: MediaSliderProps) {
  return (
    <Carousel className='w-full'>
      <CarouselContent className='-ml-1'>
        {images.map(({ url, alt }, index) => (
          <CarouselItem key={index} className='basis-1/2 pl-1 lg:basis-1/3'>
            <div className='p-1'>
              <Card>
                <CardContent
                  className={`group/media-slider relative flex aspect-square items-center justify-center p-6`}
                >
                  <Image
                    src={url}
                    alt={alt}
                    fill
                    className='bg-muted/40 object-contain'
                    sizes='(max-width: 768px) 100vw, 33vw'
                  />

                  {onDeleteImgClick && (
                    <Button
                      onClick={() => onDeleteImgClick(url)}
                      size={'icon-sm'}
                      className={`absolute top-1.5 right-1.5 z-10 rounded-full opacity-0 transition-opacity duration-200 group-hover/media-slider:opacity-100`}
                    >
                      <X className='h-3.5 w-3.5' />
                    </Button>
                  )}
                </CardContent>
              </Card>
            </div>
          </CarouselItem>
        ))}
      </CarouselContent>

      <div className='mt-4 flex items-center justify-between'>
        <span className='text-muted-foreground text-xs font-semibold tracking-wider uppercase'>
          {title}
        </span>

        <div className='flex items-center gap-1'>
          <CarouselPrevious className='static' />
          <CarouselNext className='static' />
        </div>
      </div>
    </Carousel>
  );
}
