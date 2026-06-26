/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { forwardRef } from "react";

interface CheckboxProps extends React.InputHTMLAttributes<HTMLInputElement> {
  id: string;
  label: React.ReactNode;
  required?: boolean;
  error?: string;
  helpText?: string;
}

export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(
  ({ id, label, required, error, helpText, className, ...props }, ref) => {
    const errorId = `${id}-error`;
    const hasError = !!error;

    return (
      <div className={`flex flex-col gap-1 w-full ${className || ""}`}>
        <label
          htmlFor={id}
          className="flex items-start gap-2.5 px-3 py-2.5 rounded-lg hover:bg-slate-50 cursor-pointer select-none transition-colors duration-150"
        >
          <div className="flex items-center h-5">
            <input
              id={id}
              ref={ref}
              type="checkbox"
              aria-invalid={hasError}
              aria-describedby={hasError ? errorId : undefined}
              {...props}
              className={`w-4.5 h-4.5 text-[#1F4E79] border-slate-300 rounded focus:ring-[#1F4E79] focus:ring-offset-0 cursor-pointer aria-[invalid=true]:border-red-500`}
            />
          </div>
          <span className="text-xs md:text-sm text-slate-700 leading-tight">
            {label}
            {required && <span className="text-red-500 ml-1" aria-hidden="true">*</span>}
          </span>
        </label>

        {helpText && !error && (
          <span className="text-xs text-slate-500 pl-7 select-none">{helpText}</span>
        )}

        {hasError && (
          <span
            id={errorId}
            role="alert"
            aria-live="polite"
            className="text-xs text-[#E74C3C] font-medium pl-7 flex items-center gap-1 select-none animate-fade-in"
          >
            <svg className="w-3.5 h-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            {error}
          </span>
        )}
      </div>
    );
  }
);

Checkbox.displayName = "Checkbox";
