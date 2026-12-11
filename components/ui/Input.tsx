import { InputHTMLAttributes, forwardRef } from 'react';
import { cn } from '@/lib/utils';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  error?: string;
  inputMode?: 'text' | 'numeric' | 'tel' | 'email' | 'url' | 'search' | 'decimal';
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, error, type = 'text', inputMode, ...props }, ref) => {
    return (
      <div className="w-full">
        <input
          type={type}
          inputMode={inputMode}
          className={cn(
            'flex h-11 min-h-[44px] w-full rounded-xl border border-slate-200 dark:border-slate-700',
            'bg-white dark:bg-slate-900 shadow-sm shadow-slate-100 dark:shadow-none',
            'px-3 py-2.5 text-base sm:text-sm',
            'text-slate-900 dark:text-white',
            'placeholder:text-slate-400 dark:placeholder:text-slate-500',
            'focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500 transition-shadow',
            'disabled:cursor-not-allowed disabled:opacity-50',
            'touch-manipulation', // Improve touch responsiveness on mobile
            error &&
              'border-red-500 dark:border-red-500 focus:ring-red-500',
            className
          )}
          ref={ref}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={error && props.id ? `${props.id}-error` : undefined}
          {...props}
        />
        {error && (
          <p className="mt-1 text-sm text-red-600 dark:text-red-400" role="alert" id={props.id ? `${props.id}-error` : undefined}>
            {error}
          </p>
        )}
      </div>
    );
  }
);

Input.displayName = 'Input';






