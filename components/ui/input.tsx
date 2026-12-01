import React from 'react';
import { cn } from '@/lib/utils/helpers';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export function Input({ label, error, className, ...props }: InputProps) {
  const generatedId = React.useId();
  const id = props.id ?? generatedId;
  return (
    <div className="w-full">
      {label && (
        <label htmlFor={id} className="block text-sm font-medium text-ac-text mb-1">
          {label}
        </label>
      )}
      <input
        className={cn(
          'w-full px-4 py-2 border border-ac-border bg-ac-panel text-ac-text placeholder:text-ac-muted rounded-lg',
          'focus:ring-2 focus:ring-ac-link focus:border-transparent',
          'disabled:bg-ac-raised disabled:cursor-not-allowed',
          error && 'border-red-500 focus:ring-red-500',
          className
        )}
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        {...props}
      />
      {error && (
        <p id={`${id}-error`} className="mt-1 text-sm text-ac-negative">{error}</p>
      )}
    </div>
  );
}

function TextArea({ label, error, className, ...props }: React.TextareaHTMLAttributes<HTMLTextAreaElement> & { label?: string; error?: string }) {
  const generatedId = React.useId();
  const id = props.id ?? generatedId;
  return (
    <div className="w-full">
      {label && (
        <label htmlFor={id} className="block text-sm font-medium text-ac-text mb-1">
          {label}
        </label>
      )}
      <textarea
        className={cn(
          'w-full px-4 py-2 border border-ac-border bg-ac-panel text-ac-text placeholder:text-ac-muted rounded-lg',
          'focus:ring-2 focus:ring-ac-link focus:border-transparent',
          'disabled:bg-ac-raised disabled:cursor-not-allowed',
          error && 'border-red-500 focus:ring-red-500',
          className
        )}
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        {...props}
      />
      {error && (
        <p id={`${id}-error`} className="mt-1 text-sm text-ac-negative">{error}</p>
      )}
    </div>
  );
}

export function Select({ label, error, className, children, ...props }: React.SelectHTMLAttributes<HTMLSelectElement> & { label?: string; error?: string }) {
  const generatedId = React.useId();
  const id = props.id ?? generatedId;
  return (
    <div className="w-full">
      {label && (
        <label htmlFor={id} className="block text-sm font-medium text-ac-text mb-1">
          {label}
        </label>
      )}
      <select
        className={cn(
          'w-full px-4 py-2 border border-ac-border bg-ac-panel text-ac-text placeholder:text-ac-muted rounded-lg',
          'focus:ring-2 focus:ring-ac-link focus:border-transparent',
          'disabled:bg-ac-raised disabled:cursor-not-allowed',
          error && 'border-red-500 focus:ring-red-500',
          className
        )}
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        {...props}
      >
        {children}
      </select>
      {error && (
        <p id={`${id}-error`} className="mt-1 text-sm text-ac-negative">{error}</p>
      )}
    </div>
  );
}
