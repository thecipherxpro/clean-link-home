import React, { useState } from 'react';
import { cn } from '@/lib/utils';
import { Eye, EyeOff } from 'lucide-react';

interface FloatingInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
}

const FloatingInput = React.forwardRef<HTMLInputElement, FloatingInputProps>(
  ({ label, error, className, value, onFocus, onBlur, type, ...props }, ref) => {
    const [focused, setFocused] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const hasValue = value !== undefined && value !== '';
    const isActive = focused || hasValue;
    const isPassword = type === 'password';
    const inputType = isPassword ? (showPassword ? 'text' : 'password') : type;

    return (
      <div className="relative w-full">
        <input
          ref={ref}
          value={value}
          type={inputType}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          className={cn(
            'peer w-full bg-transparent px-4 pt-5 pb-2 text-base text-foreground outline-none transition-all duration-200',
            'border-2 rounded-lg',
            isPassword && 'pr-11',
            focused
              ? 'border-primary'
              : error
                ? 'border-destructive'
                : 'border-input',
            className
          )}
          placeholder=" "
          {...props}
        />
        <label
          className={cn(
            'pointer-events-none absolute left-3 transition-all duration-200 ease-out',
            isActive
              ? '-top-2.5 bg-background px-1 text-xs font-medium'
              : 'top-1/2 -translate-y-1/2 px-1 text-sm',
            isActive
              ? focused
                ? 'text-primary'
                : error
                  ? 'text-destructive'
                  : 'text-muted-foreground'
              : 'text-muted-foreground'
          )}
        >
          {label}
        </label>
        {isPassword && (
          <button
            type="button"
            tabIndex={-1}
            onClick={() => setShowPassword((prev) => !prev)}
            className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-muted-foreground hover:text-foreground transition-colors"
          >
            {showPassword ? <EyeOff className="h-4.5 w-4.5" /> : <Eye className="h-4.5 w-4.5" />}
          </button>
        )}
        {error && (
          <p className="mt-1 text-xs text-destructive">{error}</p>
        )}
      </div>
    );
  }
);

FloatingInput.displayName = 'FloatingInput';
export { FloatingInput };
