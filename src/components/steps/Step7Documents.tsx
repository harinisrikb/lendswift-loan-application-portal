/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { FormState, DocumentType, FileData } from "../../types";
import { FileUpload } from "../common/FileUpload";
import { SignatureCanvas } from "../common/SignatureCanvas";

interface Step7Props {
  formState: FormState;
  onNext: (data: Partial<FormState>) => void;
  onBack: () => void;
}

interface RequiredDocConfig {
  type: DocumentType;
  label: string;
  required: boolean;
  maxMB: number;
  accepts: string[];
}

export const Step7Documents: React.FC<Step7Props> = ({ formState, onNext, onBack }) => {
  const loanType = formState.loanType;
  const employmentType = formState.employmentType;
  const isPanVerified = formState.panVerified;

  // Local storage of selected documents
  const [docs, setDocs] = useState<Record<string, FileData[]>>(formState.documents || {});
  const [signature, setSignature] = useState<string | null>(formState.primarySignature || null);
  const [validationError, setValidationError] = useState<string | null>(null);

  // 1. Core Dynamic Documents List according to specifications (Page 20 / 22)
  const getRequiredDocsConfig = (): RequiredDocConfig[] => {
    const list: RequiredDocConfig[] = [];

    // PAN Card Copy: All loan types. OPTIONAL if pre-verified in Step 3! (Page 22)
    list.push({
      type: "pan",
      label: "PAN Card Copy",
      required: !isPanVerified, // Dynamic upload requirement
      maxMB: 5,
      accepts: ["pdf", "jpg", "jpeg", "png"]
    });

    // Aadhaar Card: All loan types
    list.push({
      type: "aadhaar",
      label: "Aadhaar Card (Front & Back)",
      required: true,
      maxMB: 5,
      accepts: ["pdf", "jpg", "jpeg", "png"]
    });

    // Salary Slips: Only for Salaried applicants (Page 20 / 23)
    if (employmentType === "Salaried") {
      list.push({
        type: "salarySlips",
        label: "Salary Slips (Recent 3 Months)",
        required: true,
        maxMB: 5,
        accepts: ["pdf"]
      });
    }

    // Bank Statement: All loan types
    list.push({
      type: "bankStatements",
      label: "Bank Statements (Recent 6 Months)",
      required: true,
      maxMB: 10,
      accepts: ["pdf"]
    });

    // Income tax returns: Only Self-Employed and Business Owners
    if (employmentType === "Self-Employed" || employmentType === "Business Owner") {
      list.push({
        type: "itr",
        label: "Income Tax Returns (ITR - Last 2 Years)",
        required: true,
        maxMB: 5,
        accepts: ["pdf"]
      });
    }

    // Property Documents: Home Loans only
    if (loanType === "Home") {
      list.push({
        type: "propertyDocs",
        label: "Registered Property Deeds & Allotments",
        required: true,
        maxMB: 10,
        accepts: ["pdf"]
      });
    }

    // Business Registration & GST: Business Loans only
    if (loanType === "Business") {
      list.push({
        type: "businessReg",
        label: "Business Registration Certificate (MSME, Partnership, LLC, etc.)",
        required: true,
        maxMB: 5,
        accepts: ["pdf"]
      });
      list.push({
        type: "gstReturns",
        label: "GST Returns (Recent 4 Quarters)",
        required: true,
        maxMB: 5,
        accepts: ["pdf"]
      });
    }

    // Passport photo: All loan types
    list.push({
      type: "photo",
      label: "Recent Passport Size Photograph",
      required: true,
      maxMB: 2,
      accepts: ["jpg", "jpeg", "png"]
    });

    return list;
  };

  const reqDocs = getRequiredDocsConfig();

  const handleDocumentFilesChanged = (type: DocumentType, files: FileData[]) => {
    setDocs((prev) => ({
      ...prev,
      [type]: files
    }));
    setValidationError(null);
  };

  const handleSignatureChanged = (base64Sign: string | null) => {
    setSignature(base64Sign);
    setValidationError(null);
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // Validate that all REQUIRED documents contain at least 1 successfully uploaded file
    const missingDocs = reqDocs.filter((doc) => {
      if (!doc.required) return false;
      const uploaded = docs[doc.type] || [];
      return uploaded.length === 0;
    });

    if (missingDocs.length > 0) {
      setValidationError(
        `Form incomplete. Missing mandatory document attachments: ${missingDocs.map((m) => m.label).join(", ")}`
      );
      return;
    }

    // Validate signature presence
    if (!signature) {
      setValidationError("Applicant electronic signature drawing is mandatory.");
      return;
    }

    onNext({
      documents: docs,
      primarySignature: signature
    });
  };

  return (
    <form onSubmit={handleFormSubmit} className="space-y-6">
      <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200">
        <h2 className="text-[#1F4E79] font-bold text-base md:text-lg mb-1">
          Document Upload & Verification Authority
        </h2>
        <p className="text-slate-500 text-xs md:text-sm">
          Please attach high quality document copies. Uploaded image copies undergo instant, client-side lossless compression.
        </p>
      </div>

      {isPanVerified && (
        <div className="bg-[#27AE60]/10 border border-[#27AE60]/20 text-[#27AE60] text-xs px-4 py-3 rounded-xl flex items-start gap-2.5 font-medium animate-fade-in">
          <svg className="w-4 h-4 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
          </svg>
          <span>
            Security Check: Because your PAN was already successfully verified in step 3, uploading a raw physical copy of your PAN Card is now <strong>optional</strong>.
          </span>
        </div>
      )}

      {/* Grid of Dynamic required document slots */}
      <div className="space-y-5">
        <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest leading-none border-b pb-1 select-none">
          Document Checklist
        </h3>

        <div className="grid grid-cols-1 gap-5">
          {reqDocs.map((docConfig) => {
            const files = docs[docConfig.type] || [];
            const isDone = files.length > 0;

            const iconClass = isDone 
              ? "bg-green-100 text-[#27AE60] border-green-200" 
              : docConfig.required 
                ? "bg-blue-50 text-[#1F4E79] border-blue-100" 
                : "bg-slate-100 text-slate-400 border-slate-200";

            return (
              <div
                key={docConfig.type}
                className={`p-4 border rounded-2xl flex flex-col gap-4 bg-white transition-shadow duration-150 ${isDone ? "border-green-200 hover:shadow-2xs" : "border-slate-200"}`}
              >
                {/* Header indicators row */}
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2.5">
                    <span className={`w-6 h-6 border rounded-full flex flex-col items-center justify-center font-bold text-xs ${iconClass}`}>
                      {isDone ? (
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" />
                        </svg>
                      ) : (
                        docConfig.required ? "!" : "o"
                      )}
                    </span>
                    <span className="text-sm font-bold text-slate-800 leading-tight select-none">
                      {docConfig.label}
                    </span>
                  </div>

                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full select-none ${isDone ? "bg-[#27AE60]/10 text-[#27AE60]" : docConfig.required ? "bg-red-50 text-red-600 border border-red-100 animate-pulse" : "bg-slate-100 text-slate-500"}`}>
                    {isDone ? "UPLOADED" : docConfig.required ? "MANDATORY" : "OPTIONAL"}
                  </span>
                </div>

                {/* Upload zone within checklist slot */}
                <FileUpload
                  id={`upload-${docConfig.type}`}
                  acceptTypes={docConfig.accepts}
                  maxSizeMB={docConfig.maxMB}
                  uploadedFiles={files}
                  onFilesChanged={(newFiles) => handleDocumentFilesChanged(docConfig.type, newFiles)}
                />
              </div>
            );
          })}
        </div>

        {/* Core electronic Signature capture section */}
        <div className="pt-4 border-t border-slate-200">
          <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest leading-none border-b pb-2 mb-4 select-none">
            E-Signature capture
          </h3>
          <SignatureCanvas
            id="primarySignature"
            value={signature || undefined}
            onChange={handleSignatureChanged}
          />
        </div>
      </div>

      {/* Global Validation Error Message block */}
      {validationError && (
        <div role="alert" className="bg-red-50 border border-red-100 text-[#E74C3C] text-xs font-bold px-4 py-3.5 rounded-xl flex items-start gap-2.5 animate-bounce shadow-md shadow-red-200/5 select-none">
          <svg className="w-4 h-4 mt-0.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span>{validationError}</span>
        </div>
      )}

      {/* Nav row */}
      <div className="pt-4 border-t border-slate-100 flex justify-between items-center">
        <button
          type="button"
          onClick={onBack}
          className="text-[#1F4E79] hover:bg-slate-100 font-semibold text-sm md:text-base px-5 py-2.5 rounded-xl border border-slate-200 cursor-pointer transition-colors"
        >
          Previous
        </button>

        <button
          type="submit"
          className="bg-[#1F4E79] hover:bg-blue-900 border-none text-white font-semibold text-sm md:text-base px-6 py-2.5 rounded-xl flex items-center gap-1.5 shadow-md shadow-blue-900/10 cursor-pointer transition-colors"
        >
          Save & Continue
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </div>
    </form>
  );
};
