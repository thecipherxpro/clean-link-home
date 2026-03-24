import { useState, useCallback, useEffect } from 'react';
import useEmblaCarousel from 'embla-carousel-react';
import Autoplay from 'embla-carousel-autoplay';
import CTABanner from '@/components/CTABanner';
import { useCtaBanners } from '@/hooks/use-cta-banners';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

export default function CTABannerCarousel() {
  const { data: banners, isLoading } = useCtaBanners();
  const [selectedIndex, setSelectedIndex] = useState(0);

  const [emblaRef, emblaApi] = useEmblaCarousel(
    { loop: true, align: 'center', containScroll: false },
    [Autoplay({ delay: 4000, stopOnInteraction: true, stopOnMouseEnter: true })]
  );

  const onSelect = useCallback(() => {
    if (!emblaApi) return;
    setSelectedIndex(emblaApi.selectedScrollSnap());
  }, [emblaApi]);

  useEffect(() => {
    if (!emblaApi) return;
    onSelect();
    emblaApi.on('select', onSelect);
    return () => { emblaApi.off('select', onSelect); };
  }, [emblaApi, onSelect]);

  if (isLoading) {
    return (
      <div className="px-5">
        <Skeleton className="h-[180px] w-full rounded-[28px]" />
      </div>
    );
  }

  if (!banners || banners.length === 0) return null;

  if (banners.length === 1) {
    return (
      <div className="px-5">
        <CTABanner banner={banners[0]} />
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="overflow-hidden" ref={emblaRef}>
        <div className="flex">
          {banners.map((banner) => (
            <div key={banner.id} className="min-w-0 shrink-0 grow-0 basis-[88%] pl-3 first:pl-5">
              <CTABanner banner={banner} />
            </div>
          ))}
        </div>
      </div>
      {/* Dot indicators */}
      <div className="flex justify-center gap-1.5">
        {banners.map((_, i) => (
          <button
            key={i}
            onClick={() => emblaApi?.scrollTo(i)}
            className={cn(
              'h-1.5 rounded-full transition-all duration-300',
              i === selectedIndex ? 'w-5 bg-primary' : 'w-1.5 bg-muted-foreground/25'
            )}
          />
        ))}
      </div>
    </div>
  );
}
