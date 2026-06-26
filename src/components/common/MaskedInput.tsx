/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { forwardRef, useState, useEffect } from "react";

interface MaskedInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  id: string;
  label: string;
  maskType: "PAN" | "Aadhaar";
  required?: boolean;
  error?: string;
  helpText?: string;
}

export const MaskedInput = forwardRef<HTMLInputElement, MaskedInputProps>(
  ({ id, label, maskType, required, error, helpText, className, onChange, value, onBlur, ...props }, ref) => {
    const errorId = `${id}-error`;
    const hasError = !!error;

    const [isFocused, setIsFocused] = useState(false);
    const [rawVal, setRawVal] = useState("");

    useEffect(() => {
      if (value !== undefined) {
        setRawVal(String(value));
      }
    }, [value]);

    const handleChangeLocal = (e: React.ChangeEvent<HTMLInputElement>) => {
      let filtered = e.target.value;
      if (maskType === "Aadhaar") {
        filtered = filtered.replace(/\D/g, "").slice(0, 12); // Max 12 digits for Aadhaar
      } else {
        filtered = filtered.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 10); // Max 10 alphanumeric for PAN
      }
      setRawVal(filtered);

      if (onChange) {
        const syntheticEvent = {
          ...e,
          target: {
            ...e.target,
            name: props.name || "",
            value: filtered
          }
        } as any;
        onChange(syntheticEvent);
      }
    };

    const getDisplayValue = () => {
      if (isFocused) {
        return rawVal;
      }
      
      if (!rawVal) return "";

      if (maskType === "Aadhaar") {
        // e.g. "123456781234" -> "•••• •••• 1234"
        const last4 = rawVal.slice(-4);
        const padding = "•••• •••• ";
        return rawVal.length > 4 ? `${padding}${last4}` : rawVal;
      } else {
        // PAN e.g. "ABCDE1234F" -> "••••••234F" (mask first 6 characters)
        const last4 = rawVal.slice(-4);
        const maskedLength = Math.max(0, rawVal.length - 4);
        const dots = "•".repeat(maskedLength);
        return `${dots}${last4}`;
      }
    };

    return (
      <div className={`flex flex-col gap-1 w-full ${className || ""}`}>
        <label
          htmlFor={id}
          className="text-xs font-semibold text-slate-700 select-none flex items-center md:text-sm"
        >
          {label}
          {required && <span className="text-red-500 ml-1" aria-hidden="true">*</span>}
        </label>

        <div className="relative">
          <input
            id={id}
            ref={ref}
            type="text"
            value={getDisplayValue()}
            onChange={handleChangeLocal}
            onFocus={() => setIsFocused(true)}
            onBlur={(e) => {
              setIsFocused(false);
              onBlur?.(e);
            }}
            maxLength={maskType === "Aadhaar" ? 12 : 10}
            className={`w-full px-3 py-2 border rounded-lg text-slate-800 bg-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1F4E79] focus:border-[#1F4E79] transition-all duration-150 text-sm md:text-base border-slate-300 hover:border-slate-400 disabled:bg-slate-50 disabled:text-slate-500 disabled:border-slate-200 disabled:shadow-none aria-[invalid=true]:border-red-500 aria-[invalid=true]:focus:ring-red-200 aria-[invalid=true]:focus:border-red-500 tracking-wider font-mono`}
            {...props}
          />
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

MaskedInput.displayName = "MaskedInput";
