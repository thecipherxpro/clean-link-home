import { Star } from 'lucide-react';
import { cn } from '@/lib/utils';

type StarVariant = 'default' | 'customer' | 'provider';

interface StarRatingProps {
  rating: number;
  maxStars?: number;
  size?: 'sm' | 'md' | 'lg';
  interactive?: boolean;
  onRate?: (rating: number) => void;
  variant?: StarVariant;
  className?: string;
}

const sizeMap = {
  sm: 'h-3.5 w-3.5',
  md: 'h-5 w-5',
  lg: 'h-7 w-7',
};

const variantStyles: Record<StarVariant, { filled: string; empty: string }> = {
  default: {
    filled: 'fill-amber-400 text-amber-400',
    empty: 'fill-transparent text-muted-foreground/30',
  },
  customer: {
    filled: 'fill-emerald-500 text-emerald-500',
    empty: 'fill-transparent text-emerald-500/30',
  },
  provider: {
    filled: 'fill-[hsl(var(--purple-icon))] text-[hsl(var(--purple-icon))]',
    empty: 'fill-transparent text-[hsl(var(--purple-icon)/0.35)]',
  },
};

const StarRating = ({ rating, maxStars = 5, size = 'sm', interactive = false, onRate, variant = 'default', className }: StarRatingProps) => {
  const styles = variantStyles[variant];

  return (
    <div className={cn('flex items-center gap-0.5', className)}>
      {Array.from({ length: maxStars }, (_, i) => {
        const starValue = i + 1;
        const isFilled = starValue <= Math.round(rating);
        return (
          <button
            key={i}
            type="button"
            disabled={!interactive}
            onClick={() => interactive && onRate?.(starValue)}
            className={cn(
              'transition-transform',
              interactive && 'active:scale-125 cursor-pointer',
              !interactive && 'cursor-default'
            )}
          >
            <Star
              className={cn(
                sizeMap[size],
                isFilled ? styles.filled : styles.empty
              )}
            />
          </button>
        );
      })}
    </div>
  );
};

export default StarRating;
