import React, { useState } from 'react';
import { cn } from '@/lib/utils';

interface FloatingInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
}

const FloatingInput = React.forwardRef<HTMLInputElement, FloatingInputProps>(
  ({ label, error, className, value, onFocus, onBlur, ...props }, ref) => {
    const [focused, setFocused] = useState(false);
    const hasValue = value !== undefined && value !== '';
    const isActive = focused || hasValue;

    return (
      <div className="relative w-full">
        <input
          ref={ref}
          value={value}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          className={cn(
            'peer w-full rounded-xl border bg-card px-4 pt-6 pb-2 text-base text-foreground outline-none transition-all duration-200',
            'focus:border-primary focus:ring-2 focus:ring-primary/20',
            error ? 'border-destructive' : 'border-input',
            className
          )}
          placeholder=" "
          {...props}
        />
        <label
          className={cn(
            'pointer-events-none absolute left-4 transition-all duration-200 ease-out',
            isActive
              ? 'top-2 text-xs font-medium text-primary'
              : 'top-1/2 -translate-y-1/2 text-sm text-muted-foreground'
          )}
        >
          {label}
        </label>
        {error && (
          <p className="mt-1 text-xs text-destructive">{error}</p>
        )}
      </div>
    );
  }
);

FloatingInput.displayName = 'FloatingInput';
export { FloatingInput };
