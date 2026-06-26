/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useTransition } from "react";
import { FormState, initialFormState, LoanType } from "./types";
import { useAutoSave } from "./hooks/useAutoSave";
import { useFormPersistence } from "./hooks/useFormPersistence";
import { ResumeModal } from "./components/ResumeModal";

// Load Step Components
import { Step1LoanType } from "./components/steps/Step1LoanType";
import { Step2PersonalInfo } from "./components/steps/Step2PersonalInfo";
import { Step3KYC } from "./components/steps/Step3KYC";
import { Step4Address } from "./components/steps/Step4Address";
import { Step5Employment } from "./components/steps/Step5Employment";
import { Step6CoApplicant } from "./components/steps/Step6CoApplicant";
import { Step7Documents } from "./components/steps/Step7Documents";
import { Step8Review } from "./components/steps/Step8Review";

const stepConfig = [
  { step: 1, name: "Loan Product", desc: "Term & Selection" },
  { step: 2, name: "Personal Profile", desc: "Identity Particulars" },
  { step: 3, name: "KYC Verification", desc: "PAN & Aadhaar" },
  { step: 4, name: "Address Info", desc: "Current & Permanent" },
  { step: 5, name: "Employment", desc: "Earning Details" },
  { step: 6, name: "Co-Applicant", desc: "Joint Guarantor" },
  { step: 7, name: "Documents", desc: "Uploads & signs" },
  { step: 8, name: "Final Submission", desc: "Consents & Review" }
];

export default function App() {
  const [currentStep, setCurrentStep] = useState(1);
  const [formState, setFormState] = useState<FormState>(initialFormState);
  
  // Transition indicator for WCAG rendering
  const [isPending, startTransition] = useTransition();

  // Toast save draft feedback state
  const [saveToast, setSaveToast] = useState<string | null>(null);

  // Success summary modal state after submission
  const [successRef, setSuccessRef] = useState<string | null>(null);

  // Evaluation criteria for Step 6 co-applicant activation (Page 22):
  // - Personal Loan Amount exceeds ₹5L (5,00,000)
  // - Business Loan Amount exceeds ₹20L (20,00,000)
  // - Always for Home Loans
  const isCoApplicantRequired = (): boolean => {
    const { loanType, loanAmount } = formState;
    if (loanType === "Home") return true;
    if (loanType === "Personal" && loanAmount > 500000) return true;
    if (loanType === "Business" && loanAmount > 2000000) return true;
    return false;
  };

  // 1. Instantiate the background Encrypted Auto-Saver (30-second intervals)
  useAutoSave({
    formState,
    loanType: formState.loanType,
    currentStep,
    interval: 30000,
    onSaveSuccess: (time) => {
      setSaveToast(`Draft saved at ${time}`);
      // Erase notification banner automatically after 2 seconds
      setTimeout(() => setSaveToast(null), 2000);
    }
  });

  // 2. Instantiate onPageLoad Saved Draft Restorers
  const {
    showPrompt,
    draftMeta,
    handleResume,
    handleStartFresh,
    closePrompt
  } = useFormPersistence(
    (decryptedState, savedStep) => {
      startTransition(() => {
        // Safe restoration loading
        setFormState(decryptedState);
        setCurrentStep(savedStep);
      });
    },
    () => {
      // Clear state and start fresh
      setFormState(initialFormState);
      setCurrentStep(1);
    }
  );

  // Step transition helpers coordinating conditional dynamic skipping of Step 6
  const handleNextStep = (stepInputs: Partial<FormState>) => {
    startTransition(() => {
      const merged = { ...formState, ...stepInputs };
      setFormState(merged);

      if (currentStep === 5) {
        // Evaluate Co-applicant condition skip path
        const isActive = merged.loanType === "Home" ||
          (merged.loanType === "Personal" && merged.loanAmount > 500000) ||
          (merged.loanType === "Business" && merged.loanAmount > 2000000);

        if (isActive) {
          setCurrentStep(6);
        } else {
          // Skip Step 6 co-applicant, proceed straight to Step 7
          setCurrentStep(7);
        }
      } else if (currentStep === 6) {
        setCurrentStep(7);
      } else {
        setCurrentStep((prev) => Math.min(prev + 1, 8));
      }
    });
  };

  const handlePrevStep = () => {
    startTransition(() => {
      if (currentStep === 7) {
        if (isCoApplicantRequired()) {
          setCurrentStep(6);
        } else {
          // Skip back to Step 5
          setCurrentStep(5);
        }
      } else {
        setCurrentStep((prev) => Math.max(prev - 1, 1));
      }
    });
  };

  const handleManualTimelineJump = (target: number) => {
    // Restrict random timeline jumps except to already filled steps or Step 1
    if (target < currentStep || target === 1) {
      setCurrentStep(target);
    }
  };

  const handleFinalAppSubmitted = (uuid: string) => {
    setSuccessRef(uuid);
    
    // Purge local storage draft on final successful submission complying with minimal data footprint principles
    localStorage.removeItem(`lendswift_draft_${formState.loanType}`);
    localStorage.removeItem(`lendswift_draft_${formState.loanType}_meta`);
  };

  const closeSuccessModal = () => {
    setSuccessRef(null);
    setFormState(initialFormState);
    setCurrentStep(1);
  };

  const progressPercentage = Math.round((currentStep / 8) * 100);

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col font-sans select-none antialiased text-slate-800 pb-12">
      {/* Header Branding Panel */}
      <header className="bg-[#1F4E79] text-white py-4 px-6 shadow-md shadow-blue-900/10 shrink-0">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="bg-white/10 p-2 rounded-xl border border-white/10 text-white shrink-0">
              <svg className="w-6 h-6 text-[#27AE60]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
            <div>
              <span className="text-lg md:text-xl font-black tracking-tight leading-none">
                LendSwift
              </span>
              <span className="text-[10px] text-blue-200 block tracking-widest uppercase font-bold mt-0.5">
                NBFC digital lending portal
              </span>
            </div>
          </div>
          
          <div className="text-right select-none text-xs text-blue-200 bg-white/5 border border-white/10 px-3 py-1.5 rounded-lg font-medium">
            RBI Registered NBFC
          </div>
        </div>
      </header>

      {/* Main Core Form Block container */}
      <main id="main-content" className="flex-1 max-w-6xl w-full mx-auto px-4 mt-6">
        <div className="bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden flex flex-col lg:flex-row min-h-[500px]">
          {/* Vertical Progress Navigation Sidebar (Tablet / Desktop breakpoints) */}
          <aside className="lg:w-72 bg-slate-50 border-b lg:border-b-0 lg:border-r border-slate-200 p-5 shrink-0 flex flex-col justify-between">
            <div className="space-y-6">
              <div>
                <span className="text-xs uppercase font-extrabold text-slate-400 tracking-widest block mb-2 select-none">
                  Application Progress
                </span>
                {/* Horizontal Progress bar for Mobile, Sidebar for large displays */}
                <div className="w-full bg-slate-200 h-2.5 rounded-full overflow-hidden shadow-inner">
                  <div
                    className="bg-[#27AE60] h-full transition-all duration-300 rounded-full"
                    style={{ width: `${progressPercentage}%` }}
                    aria-label={`Overall progress of application is ${progressPercentage}%`}
                  ></div>
                </div>
                <div className="flex justify-between text-xs text-slate-500 font-bold mt-1.5">
                  <span>Step {currentStep} of 8</span>
                  <span className="text-[#27AE60]">{progressPercentage}% Complete</span>
                </div>
              </div>

              {/* Vertical Steps Checklist timeline rail */}
              <nav className="hidden lg:flex flex-col gap-3.5" aria-label="Step progress mapping">
                {stepConfig.map((cfg) => {
                  const isActive = currentStep === cfg.step;
                  const isCompleted = currentStep > cfg.step;
                  const isCoAppCheck = cfg.step === 6;
                  const isCoAppActive = isCoApplicantRequired();

                  // Strike out Co-Applicant step visual formatting if skipped dynamically
                  if (isCoAppCheck && !isCoAppActive && currentStep > 5) {
                    return (
                      <div key={cfg.step} className="flex gap-3 text-slate-300 select-none opacity-40">
                        <span className="w-5.5 h-5.5 border border-slate-200 rounded-full flex flex-col items-center justify-center font-bold text-[10px]">
                          ~
                        </span>
                        <div className="flex flex-col select-none leading-none">
                          <span className="text-xs font-semibold line-through">Co-guarantor</span>
                          <span className="text-[10px] lowercase">skipped</span>
                        </div>
                      </div>
                    );
                  }

                  let statusCircleId = "bg-white text-slate-400 border-slate-200";
                  let textClass = "text-slate-400 font-medium";

                  if (isActive) {
                    statusCircleId = "bg-[#1F4E79] text-white border-[#1F4E79] ring-2 ring-blue-100 shadow-md";
                    textClass = "text-[#1F4E79] font-black";
                  } else if (isCompleted) {
                    statusCircleId = "bg-green-100 text-[#27AE60] border-green-200 font-bold";
                    textClass = "text-slate-700 font-semibold";
                  }

                  const canJump = cfg.step < currentStep;

                  return (
                    <button
                      key={cfg.step}
                      type="button"
                      disabled={!canJump}
                      onClick={() => handleManualTimelineJump(cfg.step)}
                      className={`flex gap-3 text-left transition-colors duration-150 py-0.5 border-none bg-transparent outline-none w-full ${canJump ? "cursor-pointer hover:text-[#1F4E79]" : "cursor-default"}`}
                    >
                      <span className={`w-5.5 h-5.5 border rounded-full flex flex-col items-center justify-center text-[10px] shrink-0 ${statusCircleId}`}>
                        {isCompleted ? (
                          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="4" d="M5 13l4 4L19 7" />
                          </svg>
                        ) : (
                          cfg.step
                        )}
                      </span>
                      <div className="flex flex-col gap-0.5 leading-none">
                        <span className={`text-xs md:text-sm ${textClass}`}>{cfg.name}</span>
                        <span className="text-[10px] text-slate-400">{cfg.desc}</span>
                      </div>
                    </button>
                  );
                })}
              </nav>
            </div>

            {/* Sidebar Footer info */}
            <div className="hidden lg:block select-none border-t border-slate-200 pt-4 text-xs text-slate-400 space-y-1 font-semibold">
              <p>LendSwift RBI Sanction Platform</p>
              <p className="text-[10px] font-normal leading-relaxed text-slate-400">
                Encrypted with AES-GCM-256 for PII security standards compliance.
              </p>
            </div>
          </aside>

          {/* Form Content body workspace */}
          <div className="flex-1 p-6 md:p-8 flex flex-col justify-between">
            {isPending ? (
              <div className="flex-1 flex flex-col items-center justify-center p-12 text-slate-500 animate-pulse">
                <svg className="animate-spin h-8 w-8 text-[#1F4E79] mb-3" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.162 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                <span className="text-sm font-bold text-slate-700">Loading steps...</span>
              </div>
            ) : (
              <div className="flex-1">
                {currentStep === 1 && (
                  <Step1LoanType
                    formState={formState}
                    onNext={handleNextStep}
                  />
                )}
                {currentStep === 2 && (
                  <Step2PersonalInfo
                    formState={formState}
                    onNext={handleNextStep}
                    onBack={handlePrevStep}
                  />
                )}
                {currentStep === 3 && (
                  <Step3KYC
                    formState={formState}
                    onNext={handleNextStep}
                    onBack={handlePrevStep}
                  />
                )}
                {currentStep === 4 && (
                  <Step4Address
                    formState={formState}
                    onNext={handleNextStep}
                    onBack={handlePrevStep}
                  />
                )}
                {currentStep === 5 && (
                  <Step5Employment
                    formState={formState}
                    onNext={handleNextStep}
                    onBack={handlePrevStep}
                  />
                )}
                {currentStep === 6 && (
                  <Step6CoApplicant
                    formState={formState}
                    onNext={handleNextStep}
                    onBack={handlePrevStep}
                  />
                )}
                {currentStep === 7 && (
                  <Step7Documents
                    formState={formState}
                    onNext={handleNextStep}
                    onBack={handlePrevStep}
                  />
                )}
                {currentStep === 8 && (
                  <Step8Review
                    formState={formState}
                    goToStep={setCurrentStep}
                    onSubmit={handleFinalAppSubmitted}
                    onBack={handlePrevStep}
                  />
                )}
              </div>
            )}
          </div>
        </div>
      </main>

      {/* -------------------- DRAFT SAVED ALERTS TOAST (2 Seconds TTL) -------------------- */}
      {saveToast && (
        <div className="fixed bottom-6 right-6 bg-[#1F4E79] text-white px-4 py-3 rounded-2xl shadow-xl flex items-center gap-2.5 border border-blue-900 border-solid animate-slide-in z-50 text-xs font-bold leading-none select-none">
          <span className="w-2.5 h-2.5 bg-[#27AE60] rounded-full animate-ping shrink-0" />
          <span>{saveToast}</span>
        </div>
      )}

      {/* -------------------- RESUME DRAFT MODAL PROMPT -------------------- */}
      <ResumeModal
        isOpen={showPrompt}
        loanType={draftMeta?.loanType || "Personal"}
        timestamp={draftMeta?.timestamp || ""}
        step={draftMeta?.step || 1}
        onResume={handleResume}
        onStartFresh={handleStartFresh}
        onClose={closePrompt}
      />

      {/* -------------------- FINAL SUBMISSION SUCCESS MODAL -------------------- */}
      {successRef && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in select-none">
          <div className="bg-white rounded-3xl p-6 md:p-8 max-w-lg w-full shadow-2xl border border-slate-100 flex flex-col gap-5 text-center animate-scale-up">
            <div className="mx-auto bg-green-100 p-4 rounded-full text-[#27AE60] w-14 h-14 flex items-center justify-center shadow-lg shadow-green-100">
              <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" />
              </svg>
            </div>

            <div className="space-y-1">
              <h2 className="text-xl md:text-2xl font-black text-slate-800">
                Application Successfully Sourced!
              </h2>
              <p className="text-[#27AE60] font-bold text-xs uppercase tracking-widest mt-1">
                KYC and Underwriting verified
              </p>
            </div>

            <p className="text-slate-500 text-xs md:text-sm leading-relaxed p-1">
              Your multis-step credit request was filed directly with LendSwift central underwriters. Pre-sanction analysis suggests a high approval probability profile.
            </p>

            <div className="bg-slate-50 border p-4 rounded-2xl flex flex-col gap-2 font-mono text-xs text-slate-600 select-all tracking-wider relative group">
              <span className="text-[10px] text-slate-400 font-bold block uppercase select-none font-sans">
                Conf Reference UUID
              </span>
              <span className="font-extrabold text-[#1F4E79] block select-all font-mono text-sm">
                {successRef}
              </span>
              <span className="absolute bottom-1 right-2 text-[9px] text-[#27AE60] opacity-0 group-hover:opacity-100 font-bold select-none font-sans transition-opacity">
                Click to copy
              </span>
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={closeSuccessModal}
                className="w-full bg-[#1F4E79] hover:bg-blue-900 border-none text-white font-bold text-xs md:text-sm py-3 rounded-xl shadow-lg shadow-blue-900/10 cursor-pointer transition-colors"
              >
                Close & Return Home
              </button>
            </div>
            
            <p className="text-[10px] text-slate-400 leading-normal select-none">
              RBI escalating support: Grievance Officer details or RBI Ombudsman escalation links can be requested under lendswift support docs.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
