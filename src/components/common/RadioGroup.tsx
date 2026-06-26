/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { forwardRef } from "react";

interface RadioOption {
  value: string;
  label: string;
  description?: string;
}

interface RadioGroupProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onChange'> {
  id: string;
  name: string;
  label: string;
  options: RadioOption[];
  selectedValue?: string;
  onChange?: (value: string) => void;
  required?: boolean;
  error?: string;
  layout?: "horizontal" | "vertical" | "grid-3";
}

export const RadioGroup = forwardRef<HTMLInputElement, RadioGroupProps>(
  ({ id, name, label, options, selectedValue, onChange, required, error, layout = "horizontal", className, ...props }, ref) => {
    const errorId = `${id}-error`;
    const hasError = !!error;

    let layoutClasses = "flex flex-col gap-2";
    if (layout === "horizontal") {
      layoutClasses = "flex flex-row flex-wrap gap-4";
    } else if (layout === "grid-3") {
      layoutClasses = "grid grid-cols-1 sm:grid-cols-3 gap-3";
    }

    return (
      <div className={`flex flex-col gap-1.5 w-full ${className || ""}`} {...props}>
        <span className="text-xs font-semibold text-slate-700 select-none flex items-center md:text-sm">
          {label}
          {required && <span className="text-red-500 ml-1" aria-hidden="true">*</span>}
        </span>

        <div className={layoutClasses} role="radiogroup" aria-required={required}>
          {options.map((opt, index) => {
            const isChecked = selectedValue === opt.value;
            const inputId = `${id}-${opt.value}`;

            return (
              <label
                key={opt.value}
                htmlFor={inputId}
                className={`flex gap-3 px-4 py-3 border rounded-xl cursor-pointer select-none transition-all duration-150 items-start ${isChecked ? "border-[#1F4E79] bg-blue-50/40 ring-1 ring-[#1F4E79]" : "border-slate-200 bg-white hover:border-slate-300"} ${hasError && !isChecked ? "border-red-200" : ""}`}
              >
                <div className="flex items-center h-5">
                  <input
                    id={inputId}
                    ref={index === 0 ? ref : undefined}
                    type="radio"
                    name={name}
                    value={opt.value}
                    checked={isChecked}
                    onChange={() => onChange?.(opt.value)}
                    className="w-4.5 h-4.5 text-[#1F4E79] border-slate-300 focus:ring-[#1F4E79] cursor-pointer"
                  />
                </div>
                <div className="flex flex-col gap-0.5">
                  <span className={`text-sm font-semibold ${isChecked ? "text-[#1F4E79]" : "text-slate-800"}`}>
                    {opt.label}
                  </span>
                  {opt.description && (
                    <span className="text-xs text-slate-500">
                      {opt.description}
                    </span>
                  )}
                </div>
              </label>
            );
          })}
        </div>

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

RadioGroup.displayName = "RadioGroup";
