/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { forwardRef } from "react";

interface SelectOption {
  value: string;
  label: string;
}

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  id: string;
  label: string;
  options: SelectOption[];
  required?: boolean;
  error?: string;
  helpText?: string;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ id, label, options, required, error, helpText, className, ...props }, ref) => {
    const errorId = `${id}-error`;
    const hasError = !!error;

    return (
      <div className={`flex flex-col gap-1 w-full group ${className || ""}`}>
        <label
          htmlFor={id}
          className="text-xs font-semibold text-slate-700 select-none flex items-center md:text-sm"
        >
          {label}
          {required && <span className="text-red-500 ml-1" aria-hidden="true">*</span>}
        </label>

        <div className="relative">
          <select
            id={id}
            ref={ref}
            aria-invalid={hasError}
            aria-describedby={hasError ? errorId : undefined}
            {...props}
            className={`w-full px-3 py-2 border rounded-lg text-slate-800 bg-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1F4E79] focus:border-[#1F4E79] transition-all duration-150 text-sm md:text-base border-slate-300 shadow-xs hover:border-slate-400 disabled:bg-slate-50 disabled:text-slate-500 disabled:border-slate-200 disabled:shadow-none appearance-none pr-8 cursor-pointer aria-[invalid=true]:border-red-500 aria-[invalid=true]:focus:ring-red-200 aria-[invalid=true]:focus:border-red-500`}
          >
            <option value="" disabled>-- Select Option --</option>
            {options.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          {/* Custom Chevron Indicator */}
          <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none text-slate-500">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
            </svg>
          </div>
        </div>

        {helpText && !error && (
          <span className="text-xs text-slate-500 mt-0.5 select-none">{helpText}</span>
        )}

        {hasError && (
          <span
            id={errorId}
            role="alert"
            aria-live="polite"
            className="text-xs text-[#E74C3C] font-medium mt-1 flex items-center gap-1 select-none animate-fade-in"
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

Select.displayName = "Select";
