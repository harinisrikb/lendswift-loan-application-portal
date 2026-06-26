/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { LoanType } from "../types";

interface ResumeModalProps {
  isOpen: boolean;
  loanType: LoanType;
  timestamp: string;
  step: number;
  onResume: () => void;
  onStartFresh: () => void;
  onClose: () => void;
}

export const ResumeModal: React.FC<ResumeModalProps> = ({
  isOpen,
  loanType,
  timestamp,
  step,
  onResume,
  onStartFresh,
  onClose
}) => {
  if (!isOpen) return null;

  const dateFormated = new Date(timestamp).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short"
  });

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in select-none">
      <div className="bg-white rounded-3xl p-6 md:p-8 max-w-md w-full shadow-2xl border border-slate-100 flex flex-col gap-6 animate-scale-up">
        {/* Warning Icon Badge */}
        <div className="mx-auto bg-blue-50 p-4 rounded-full text-[#1F4E79] w-14 h-14 flex items-center justify-center">
          <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 15v2m0-8v6m0 5h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </div>

        {/* Header Text */}
        <div className="text-center space-y-2">
          <h2 className="text-lg md:text-xl font-extrabold text-slate-800">
            Resume Previous Draft?
          </h2>
          <p className="text-slate-500 text-xs md:text-sm">
            We discovered an incomplete, secure application draft saved for a <strong>{loanType} Loan</strong>.
          </p>
        </div>

        {/* Small metadata values */}
        <div className="bg-slate-50/50 rounded-xl p-3 border border-slate-100 text-xs text-slate-500 space-y-1.5 font-medium">
          <div className="flex justify-between">
            <span>Last Saved on:</span>
            <span className="text-slate-700 font-bold">{dateFormated}</span>
          </div>
          <div className="flex justify-between">
            <span>Saved Progress Step:</span>
            <span className="text-slate-705 font-bold">Step {step} of 8</span>
          </div>
        </div>

        {/* Action button rows */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
          <button
            type="button"
            onClick={onStartFresh}
            className="w-full text-xs md:text-sm font-bold border border-red-200 hover:border-red-300 text-[#E74C3C] hover:bg-red-50/50 px-4 py-3 rounded-xl transition-colors cursor-pointer text-center"
          >
            Start Fresh
          </button>
          
          <button
            type="button"
            onClick={onResume}
            className="w-full text-xs md:text-sm font-bold bg-[#1F4E79] hover:bg-blue-900 border-none text-white px-4 py-3 rounded-xl shadow-lg shadow-blue-950/20 transition-all font-extrabold cursor-pointer text-center"
          >
            Resume Draft
          </button>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="text-slate-400 hover:text-slate-600 text-xs font-semibold underline text-center"
        >
          Dismiss
        </button>
      </div>
    </div>
  );
};
