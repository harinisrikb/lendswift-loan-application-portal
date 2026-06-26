/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { forwardRef, useState, useEffect } from "react";
import { formatIndianCurrency } from "../../utils/validators";

interface CurrencyInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  id: string;
  label: string;
  required?: boolean;
  error?: string;
  helpText?: string;
}

/**
 * Converts a positive integer numeric string into Indian numbering Words (Lakh, Crore, etc.).
 */
export function convertNumberToIndianWords(num: number): string {
  if (isNaN(num) || num <= 0) return "";
  
  const ones = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
  const tens = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];
  
  function convertLessThanThousand(n: number): string {
    if (n === 0) return "";
    let str = "";
    if (n >= 100) {
      str += ones[Math.floor(n / 100)] + " Hundred ";
      n %= 100;
    }
    if (n >= 20) {
      str += tens[Math.floor(n / 10)] + " ";
      n %= 10;
    }
    if (n > 0) {
      str += ones[n] + " ";
    }
    return str.trim();
  }

  let temp = Math.floor(num);
  if (temp === 0) return "Zero Rupees";

  let croor = Math.floor(temp / 10000000);
  temp %= 10000000;
  let lakh = Math.floor(temp / 100000);
  temp %= 100000;
  let thousand = Math.floor(temp / 1000);
  temp %= 1000;
  let remaining = temp;

  let words = "";

  if (croor > 0) {
    words += convertLessThanThousand(croor) + " Crore ";
  }
  if (lakh > 0) {
    words += convertLessThanThousand(lakh) + " Lakh ";
  }
  if (thousand > 0) {
    words += convertLessThanThousand(thousand) + " Thousand ";
  }
  if (remaining > 0) {
    words += convertLessThanThousand(remaining);
  }

  return words.trim() + " Rupees Only";
}

export const CurrencyInput = forwardRef<HTMLInputElement, CurrencyInputProps>(
  ({ id, label, required, error, helpText, className, onChange, value, ...props }, ref) => {
    const errorId = `${id}-error`;
    const hasError = !!error;
    
    const [numValue, setNumValue] = useState<number>(0);

    useEffect(() => {
      if (value !== undefined) {
        const parsed = typeof value === "number" ? value : parseFloat(String(value));
        setNumValue(isNaN(parsed) ? 0 : parsed);
      }
    }, [value]);

    const handleTextChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const rawText = e.target.value.replace(/[^0-9]/g, ""); // Allow only positive integers
      const parsedVal = rawText ? parseInt(rawText, 10) : 0;
      setNumValue(parsedVal);
      
      // Call parent RHF/context hander
      if (onChange) {
        const syntheticEvent = {
          ...e,
          target: {
            ...e.target,
            name: props.name || "",
            value: rawText ? parsedVal : null
          }
        } as any;
        onChange(syntheticEvent);
      }
    };

    const displayWords = numValue > 0 ? convertNumberToIndianWords(numValue) : "";

    return (
      <div className={`flex flex-col gap-1 w-full ${className || ""}`}>
        <label
          htmlFor={id}
          className="text-xs font-semibold text-slate-700 select-none flex items-center md:text-sm"
        >
          {label}
          {required && <span className="text-red-500 ml-1" aria-hidden="true">*</span>}
        </label>

        <div className="relative rounded-lg shadow-xs">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none select-none text-slate-500 font-bold text-base">
            ₹
          </div>
          <input
            id={id}
            ref={ref}
            type="text"
            inputMode="numeric"
            value={numValue > 0 ? numValue.toLocaleString("en-IN") : ""}
            onChange={handleTextChange}
            aria-invalid={hasError}
            aria-describedby={hasError ? errorId : undefined}
            placeholder="0"
            {...props}
            className={`w-full pl-8 pr-3.5 py-2 border rounded-lg text-slate-800 bg-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1F4E79] focus:border-[#1F4E79] transition-all duration-150 text-sm md:text-base border-slate-300 hover:border-slate-400 disabled:bg-slate-50 disabled:text-slate-500 disabled:border-slate-200 disabled:shadow-none aria-[invalid=true]:border-red-500 aria-[invalid=true]:focus:ring-red-200 aria-[invalid=true]:focus:border-red-500 font-medium`}
          />
        </div>

        {/* Live words display or help text */}
        {displayWords ? (
          <span className="text-xs font-medium text-[#27AE60] mt-0.5 select-none animate-fade-in">
            {displayWords}
          </span>
        ) : (
          helpText && !error && (
            <span className="text-xs text-slate-500 mt-0.5 select-none">{helpText}</span>
          )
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

CurrencyInput.displayName = "CurrencyInput";
