import { LabelHTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface LabelProps extends LabelHTMLAttributes<HTMLLabelElement> {
  children: ReactNode;
  required?: boolean;
}

export function Label({
  children,
  className,
  required,
  ...props
}: LabelProps) {
  return (
    <label
      className={cn(
        'block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5',
        className
      )}
      {...props}
    >
      {children}
      {required && (
        <span className="text-rose-500 dark:text-rose-400 ml-0.5">*</span>
      )}
    </label>
  );
}









