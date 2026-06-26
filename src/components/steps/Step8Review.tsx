/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { FormState } from "../../types";
import { Checkbox } from "../common/Checkbox";
import { calculateEMI } from "../../utils/emiCalculator";
import { formatIndianCurrency } from "../../utils/validators";

interface Step8Props {
  formState: FormState;
  goToStep: (stepNumber: number) => void;
  onSubmit: (uuid: string) => void;
  onBack: () => void;
}

export const Step8Review: React.FC<Step8Props> = ({ formState, goToStep, onSubmit, onBack }) => {
  // Consent checkbox states
  const [con1, setCon1] = useState(formState.consentInfoAccurate);
  const [con2, setCon2] = useState(formState.consentCreditBureau);
  const [con3, setCon3] = useState(formState.consentTermsConditions);
  const [con4, setCon4] = useState(formState.consentMarketing);

  // Parse financial parameters
  const { loanAmount, loanTenure, loanType, employmentType } = formState;

  // Run official EMI arithmetic (reducing balance)
  const calc = calculateEMI(loanAmount, loanTenure, loanType);

  // Compute Monthly Income for Affordability Ratios
  // Primary Income
  const primaryMonthlyIncome =
    employmentType === "Salaried"
      ? formState.monthlyNetSalary || 0
      : formState.monthlyIncome || 0;

  // Co-Applicant Income (Page 23: Pooled income used if Co-Applicant is active)
  const coApplicantIncome = formState.coApplicantRequired
    ? formState.coApplicantIncome || 0
    : 0;

  const combinedMonthlyIncome = primaryMonthlyIncome + coApplicantIncome;

  // EMI-to-income ratio (EMI / Income * 100)
  const emiToIncomeRatio = combinedMonthlyIncome > 0
    ? (calc.emi / combinedMonthlyIncome) * 100
    : 100;

  const isEmiTooHigh = emiToIncomeRatio > 50;

  const handleFinalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!con1 || !con2 || !con3 || !con4) return;

    // Generate client-side validation reference UUID
    const randomUUID = crypto.randomUUID 
      ? crypto.randomUUID() 
      : "LS-" + Math.floor(100000 + Math.random() * 900000) + "-CONF";

    onSubmit(randomUUID);
  };

  const isFormValidToSubmit = con1 && con2 && con3 && con4;

  return (
    <form onSubmit={handleFinalSubmit} className="space-y-6">
      <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200">
        <h2 className="text-[#1F4E79] font-bold text-base md:text-lg mb-1">
          Review, Consent & Pre-Approval Summary
        </h2>
        <p className="text-slate-500 text-xs md:text-sm">
          Please perform a final audit of your reported coordinates and authorize credit search consents prior to sanction submission.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* -------------------- PRE-APPROVAL COMMERCIALS CARD -------------------- */}
        <div className="lg:col-span-1 bg-[#1F4E79] text-white p-5 rounded-2xl shadow-lg relative overflow-hidden border border-blue-900 group">
          {/* Decorative background vectors */}
          <div className="absolute -top-16 -right-16 w-36 h-36 bg-blue-800/10 rounded-full blur-xl group-hover:scale-110 transition-transform"></div>
          
          <span className="text-[10px] font-bold tracking-widest text-[#27AE60] bg-green-50/10 border border-green-200/10 px-2.5 py-1 rounded-full uppercase">
            Indicative Borrowing Sanction
          </span>

          <div className="mt-4 space-y-4">
            <div>
              <span className="text-[10px] text-blue-200 uppercase font-semibold">Sanction Amount</span>
              <span className="text-2xl md:text-3xl font-extrabold block text-white mt-1">
                {formatIndianCurrency(calc.loanAmount)}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-4 border-t border-blue-850/30 pt-3">
              <div>
                <span className="text-[10px] text-blue-200 uppercase font-medium">Interest Rate</span>
                <span className="text-sm font-bold block text-white">{calc.annualRate}% p.a.</span>
              </div>
              <div>
                <span className="text-[10px] text-blue-200 uppercase font-medium">Loan Tenure</span>
                <span className="text-sm font-bold block text-white">{calc.tenureMonths} Months</span>
              </div>
            </div>

            <div className="border-t border-blue-850/30 pt-3 flex items-center justify-between">
              <div>
                <span className="text-[10px] text-blue-200 uppercase font-semibold">Estimated Monthly EMI</span>
                <span className="text-lg md:text-xl font-black block text-[#27AE60] mt-0.5">
                  {formatIndianCurrency(calc.emi)}
                </span>
              </div>
            </div>

            <div className="border-t border-blue-850/30 pt-3 space-y-2 text-xs">
              <div className="flex justify-between text-blue-200/80">
                <span>Processing Fee (1%):</span>
                <span className="font-semibold text-white">{formatIndianCurrency(calc.processingFee)}</span>
              </div>
              <div className="flex justify-between text-blue-200/80 p-0.5">
                <span>Total Cost of Borrowing:</span>
                <span className="font-semibold text-white">{formatIndianCurrency(calc.totalInterest)}</span>
              </div>
              <div className="flex justify-between text-blue-100 font-bold border-t border-blue-800/40 pt-2">
                <span>Total Amount Repayable:</span>
                <span>{formatIndianCurrency(calc.totalPayable)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* -------------------- AUDIT & DECLARATION COLUMNS -------------------- */}
        <div className="lg:col-span-2 space-y-5">
          {/* Affordability Warnings (EMI-to-Income checks) (Page 22 / 23) */}
          {isEmiTooHigh ? (
            <div className="bg-[#F39C12]/15 border border-[#F39C12]/30 p-4 rounded-2xl text-slate-800 text-xs md:text-sm leading-relaxed animate-fade-in space-y-2">
              <div className="flex items-center gap-2 text-[#D35400] font-bold">
                <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
                <span>Important: High Debts Ratio Alert!</span>
              </div>
              <p className="text-slate-600 font-medium">
                Your estimated monthly EMI ({formatIndianCurrency(calc.emi)}) constitutes{" "}
                <strong className="text-red-600 font-black">{emiToIncomeRatio.toFixed(1)}%</strong> of your combined monthly household income ({formatIndianCurrency(combinedMonthlyIncome)}). 
              </p>
              <p className="text-xs text-slate-500">
                LendSwift guidelines recommend keeping debt obligations under 50% of net take-home income. Select additional assets or co-signers if possible to reduce risk.
              </p>
            </div>
          ) : (
            <div className="bg-green-50 border border-green-200/50 p-4 rounded-2xl flex gap-2.5 items-start text-xs md:text-sm animate-fade-in text-slate-700">
              <svg className="w-5 h-5 text-[#27AE60] shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <div>
                <span className="font-bold text-[#27AE60] block">Affordability Score Healthy</span>
                <p className="text-slate-500 mt-0.5 text-xs">
                  Your estimated debts-to-income ratio is a conservative <strong>{emiToIncomeRatio.toFixed(1)}%</strong> of your monthly income. This represents an excellent profile for instant sanction.
                </p>
              </div>
            </div>
          )}

          {/* -------------------- SECTION-BY-SECTION READONLY REVIEW (Page 21) -------------------- */}
          <div className="bg-white border rounded-2xl p-5 border-slate-200 space-y-4">
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest border-b pb-1 select-none">
              Declaration Audit Summary
            </h3>

            {/* Step 1 & 2 Block */}
            <div className="flex justify-between items-start gap-4">
              <div className="space-y-1 text-xs md:text-sm flex-1">
                <span className="font-bold block text-slate-700">1. Core Persona & Identity Details</span>
                <span className="text-slate-500 block">
                  Name: {formState.fullName} | DOB: {formState.dateOfBirth} | Email: {formState.email} | Mobile: {formState.mobileNumber}
                </span>
                <span className="text-slate-500 block">
                  PAN: {formState.panNumber} | Aadhaar: {formState.aadhaarNumber} (Verhoeff Checked)
                </span>
              </div>
              <button
                type="button"
                onClick={() => goToStep(2)}
                className="text-[#1F4E79] hover:underline text-xs shrink-0 font-bold border border-slate-200 px-2.5 py-1 rounded-lg"
              >
                Edit Section
              </button>
            </div>

            {/* Step 4 Address Block */}
            <div className="flex justify-between items-start gap-4 border-t pt-3">
              <div className="space-y-1 text-xs md:text-sm flex-1">
                <span className="font-bold block text-slate-700">2. Residential Coordinates</span>
                <span className="text-slate-500 block">
                  Current: {formState.currentAddress1}, {formState.city}, {formState.state} - {formState.pinCode}
                </span>
                <span className="text-slate-500 block">
                  Ownership: {formState.residenceType} | Lived here: {formState.yearsAtCurrentAddress} Year(s)
                </span>
              </div>
              <button
                type="button"
                onClick={() => goToStep(4)}
                className="text-[#1F4E79] hover:underline text-xs shrink-0 font-bold border border-slate-200 px-2.5 py-1 rounded-lg"
              >
                Edit Section
              </button>
            </div>

            {/* Step 5 Employment Block */}
            <div className="flex justify-between items-start gap-4 border-t pt-3">
              <div className="space-y-1 text-xs md:text-sm flex-1">
                <span className="font-bold block text-slate-700">3. Employment & Sourcing Info</span>
                {employmentType === "Salaried" ? (
                  <span className="text-slate-500 block">
                    Salaried: {formState.companyName} | Designation: {formState.designation} | Income: {formatIndianCurrency(formState.monthlyNetSalary || 0)} p.m.
                  </span>
                ) : (
                  <span className="text-slate-500 block">
                    Enterprise: {formState.businessName} ({formState.businessType}) | Turnover: {formatIndianCurrency(formState.annualTurnover || 0)} p.a. | GST: {formState.gstNumber || "N/A"}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => goToStep(5)}
                className="text-[#1F4E79] hover:underline text-xs shrink-0 font-bold border border-slate-200 px-2.5 py-1 rounded-lg"
              >
                Edit Section
              </button>
            </div>

            {/* Step 6 Co-applicant Block (If active) */}
            {formState.coApplicantRequired && (
              <div className="flex justify-between items-start gap-4 border-t pt-3 animate-fade-in">
                <div className="space-y-1 text-xs md:text-sm flex-1">
                  <span className="font-bold block text-slate-700">4. Joint Co-Applicant Data</span>
                  <span className="text-slate-500 block">
                    Co-borrower: {formState.coApplicantName} ({formState.coApplicantRelationship}) | PAN: {formState.coApplicantPAN}
                  </span>
                  <span className="text-slate-500 block">
                    Monthly Income draw: {formatIndianCurrency(formState.coApplicantIncome || 0)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => goToStep(6)}
                  className="text-[#1F4E79] hover:underline text-xs shrink-0 font-bold border border-slate-200 px-2.5 py-1 rounded-lg"
                >
                  Edit Section
                </button>
              </div>
            )}

            {/* Captured Signature Display rendering inside Review Block */}
            <div className="border-t pt-3 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <span className="text-xs font-bold text-slate-500 uppercase block select-none mb-1">
                  Primary Applicant Signature
                </span>
                <div className="border rounded-xl p-2 bg-slate-50 flex items-center justify-center overflow-hidden">
                  <img
                    src={formState.primarySignature}
                    alt="Primary Signature"
                    className="max-h-16 h-auto object-contain"
                    referrerPolicy="no-referrer"
                  />
                </div>
              </div>

              {formState.coApplicantRequired && formState.coApplicantSignature && (
                <div className="animate-fade-in">
                  <span className="text-xs font-bold text-slate-500 uppercase block select-none mb-1">
                    Co-Applicant Signature
                  </span>
                  <div className="border rounded-xl p-2 bg-slate-50 flex items-center justify-center overflow-hidden">
                    <img
                      src={formState.coApplicantSignature}
                      alt="Co-Applicant Signature"
                      className="max-h-16 h-auto object-contain"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* -------------------- 4 GRANULAR CONSENT CHECKBOXES (Page 21) -------------------- */}
          <div className="space-y-1">
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest border-b pb-1 select-none mb-2">
              Regulatory Declarations
            </h3>

            <Checkbox
              id="consentInfoAccurate"
              label="I hereby declare that all information, files, and coordinates submitted inside this multi-step portal are true, correct, and matching my individual tax files."
              required
              checked={con1}
              onChange={(e) => setCon1(e.target.checked)}
            />

            <Checkbox
              id="consentCreditBureau"
              label="I explicitly authorize LendSwift digital platform to check, request, or parse my credit files from CIBIL, Equifax, or Experian bureaus."
              required
              checked={con2}
              onChange={(e) => setCon2(e.target.checked)}
            />

            <Checkbox
              id="consentTermsConditions"
              label={
                <span>
                  I declare that I have parsed, read, and agree to the LendSwift lending portal{" "}
                  <a href="#pdf-terms" onClick={(e) => { e.preventDefault(); alert("Mock terms paper downloaded!"); }} className="text-[#1F4E79] underline font-bold">
                    Key Fact Statement (KFS) Terms & Conditions (T&C PDF)
                  </a>.
                </span>
              }
              required
              checked={con3}
              onChange={(e) => setCon3(e.target.checked)}
            />

            <Checkbox
              id="consentMarketing"
              label="I consent to receive digital communications, SMS alerts, and marketing reminders regarding this borrow structure application."
              required
              checked={con4}
              onChange={(e) => setCon4(e.target.checked)}
            />
          </div>
        </div>
      </div>

      {/* Nav Actions row */}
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
          disabled={!isFormValidToSubmit}
          className="bg-[#27AE60] hover:bg-green-700 text-white font-semibold text-sm md:text-base px-7 py-3 rounded-xl flex items-center gap-1.5 shadow-md shadow-green-950/20 cursor-pointer disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed select-none transition-colors duration-150 transform hover:scale-101 border-none font-bold"
        >
          <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
          </svg>
          Sourcing Submit Sanction
        </button>
      </div>
    </form>
  );
};
