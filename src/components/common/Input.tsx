/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { createContext, useContext, forwardRef } from "react";

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  id: string;
}

interface LabelProps extends React.LabelHTMLAttributes<HTMLLabelElement> {
  htmlFor: string;
  required?: boolean;
}

interface ErrorProps extends React.HTMLAttributes<HTMLSpanElement> {
  message?: string;
}

// Subcomponents Context to share layout and metadata
interface InputContextType {
  id: string;
  hasError: boolean;
  errorId: string;
}

const InputContext = React.createContext<InputContextType | null>(null);

function useInputContext() {
  const context = React.useContext(InputContext);
  if (!context) {
    throw new Error("Input sub-components must be wrapped inside a parent <Input> wrapper");
  }
  return context;
}

/**
 * Compound Input Root Wrapper
 */
export const InputRoot: React.FC<{
  children: React.ReactNode;
  id: string;
  error?: string;
  className?: string;
}> = ({ children, id, error, className }) => {
  const errorId = `${id}-error`;
  const hasError = !!error;

  return (
    <InputContext.Provider value={{ id, hasError, errorId }}>
      <div className={`flex flex-col gap-1 w-full ${className || ""}`}>
        {children}
        {hasError && <InputError>{error}</InputError>}
      </div>
    </InputContext.Provider>
  );
};

/**
 * Accessible Label supporting mandatory markers
 */
export const InputLabel: React.FC<LabelProps> = ({ children, required, ...props }) => {
  const { id } = useInputContext();
  return (
    <label
      htmlFor={id}
      {...props}
      className={`text-xs font-semibold text-slate-700 select-none flex items-center md:text-sm ${props.className || ""}`}
    >
      {children}
      {required && <span className="text-red-500 ml-1" aria-hidden="true">*</span>}
    </label>
  );
};

/**
 * Forward Ref core Input Field
 */
export const InputField = forwardRef<HTMLInputElement, InputProps>(
  ({ className, type = "text", value, ...props }, ref) => {
    const { id, hasError, errorId } = useInputContext();

    const hasValue = value !== undefined;
    const valueToUse = (value === null || value === undefined || (typeof value === "number" && isNaN(value))) ? "" : value;

    return (
      <input
        id={id}
        ref={ref}
        type={type}
        aria-invalid={hasError}
        aria-describedby={hasError ? errorId : undefined}
        {...props}
        {...(hasValue ? { value: valueToUse } : {})}
        className={`w-full px-3 py-2 border rounded-lg text-slate-800 bg-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1F4E79] focus:border-[#1F4E79] transition-all duration-150 text-sm md:text-base border-slate-300 shadow-xs hover:border-slate-400 disabled:bg-slate-50 disabled:text-slate-500 disabled:border-slate-200 disabled:shadow-none aria-[invalid=true]:border-red-500 aria-[invalid=true]:focus:ring-red-200 aria-[invalid=true]:focus:border-red-500 ${className || ""}`}
      />
    );
  }
);

InputField.displayName = "InputField";

/**
 * Screen-reader friendly Error message container with 'alert' role
 */
export const InputError: React.FC<ErrorProps> = ({ children, message, ...props }) => {
  const context = React.useContext(InputContext);
  const errorId = context ? context.errorId : undefined;
  const content = children || message;

  if (!content) return null;

  return (
    <span
      id={errorId}
      role="alert"
      aria-live="polite"
      {...props}
      className={`text-xs text-[#E74C3C] font-medium mt-1 flex items-center gap-1 select-none animate-fade-in ${props.className || ""}`}
    >
      <svg className="w-3.5 h-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
      </svg>
      {content}
    </span>
  );
};

/**
 * Muted helpful hint messages
 */
export const InputHelpText: React.FC<React.HTMLAttributes<HTMLSpanElement>> = ({ children, ...props }) => {
  return (
    <span
      {...props}
      className={`text-xs text-slate-500 mt-0.5 select-none ${props.className || ""}`}
    >
      {children}
    </span>
  );
};

// Stitch them together using Object.assign
export const Input = Object.assign(InputRoot, {
  Label: InputLabel,
  Field: InputField,
  Error: InputError,
  HelpText: InputHelpText
});
