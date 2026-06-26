/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { FormState } from "../../types";
import { MaskedInput } from "../common/MaskedInput";
import { Checkbox } from "../common/Checkbox";
import { Input } from "../common/Input";
import { validateAadhaar, validatePAN } from "../../utils/validators";

interface Step3Props {
  formState: FormState;
  onNext: (data: Partial<FormState>) => void;
  onBack: () => void;
}

export const Step3KYC: React.FC<Step3Props> = ({ formState, onNext, onBack }) => {
  const loanType = formState.loanType;
  const loanAmount = formState.loanAmount;

  // Track simulated API verification stages
  const [panVerifying, setPanVerifying] = useState(false);
  const [panVerified, setPanVerified] = useState(formState.panVerified || false);
  const [panVerifError, setPanVerifError] = useState<string | null>(null);

  const [aadhaarVerifying, setAadhaarVerifying] = useState(false);
  const [aadhaarVerified, setAadhaarVerified] = useState(formState.aadhaarVerified || false);
  const [aadhaarVerifError, setAadhaarVerifError] = useState<string | null>(null);

  // Allowed entity types for PAN based on Loan Type selected
  const allowedPANEntities = loanType === "Business" ? ["P", "C", "F"] : ["P"];

  const step3Schema = z.object({
    panNumber: z.string().nonempty("PAN Number is required"),
    aadhaarNumber: z.string().nonempty("Aadhaar Number is required"),
    aadhaarConsent: z.boolean().refine(val => val === true, "Aadhaar search consent is strictly mandatory to evaluate your score"),
    voterId: z
      .string()
      .optional()
      .refine(val => !val || /^[A-Z]{3}\d{7}$/i.test(val), "Voter ID must be 3 uppercase letters followed by 7 digits (e.g. ABC1234567)"),
    passport: z
      .string()
      .optional()
      .refine(val => !val || /^[A-Z]\d{7}$/i.test(val), "Passport must be 1 alphabet followed by 7 digits (e.g. Z1234567)")
  });

  type Step3FormInputs = z.infer<typeof step3Schema>;

  const {
    control,
    handleSubmit,
    watch,
    formState: { errors }
  } = useForm<Step3FormInputs>({
    resolver: zodResolver(step3Schema),
    defaultValues: {
      panNumber: formState.panNumber,
      aadhaarNumber: formState.aadhaarNumber,
      aadhaarConsent: formState.aadhaarConsent,
      voterId: formState.voterId || "",
      passport: formState.passport || ""
    }
  });

  const watchPan = watch("panNumber");
  const watchAadhaar = watch("aadhaarNumber");

  // Determine whether to display the Passport field: Shown if Home Loan > 50 Lakhs (Page 16)
  const isPassportRequired = loanType === "Home" && loanAmount > 5000000;

  // Trigger simulated PAN verification on first input blur or change
  useEffect(() => {
    if (watchPan && watchPan.length === 10) {
      const runPANVerification = async () => {
        setPanVerifying(true);
        setPanVerifError(null);
        setPanVerified(false);

        // Pre-validate locally
        const check = validatePAN(watchPan, allowedPANEntities);
        
        // Simulate 1500ms network delay (Section A3.2)
        setTimeout(() => {
          setPanVerifying(false);
          if (check.isValid) {
            setPanVerified(true);
          } else {
            setPanVerifError(check.message || "Invalid PAN");
          }
        }, 1500);
      };

      runPANVerification();
    } else {
      setPanVerified(false);
      setPanVerifError(null);
    }
  }, [watchPan, loanType]);

  // Trigger simulated Aadhaar Verification on inputs load or blur
  useEffect(() => {
    if (watchAadhaar && watchAadhaar.length === 12) {
      const runAadhaarVerification = async () => {
        setAadhaarVerifying(true);
        setAadhaarVerifError(null);
        setAadhaarVerified(false);

        // Pre-validate locally using the Verhoeff structure
        const isValidChecksum = validateAadhaar(watchAadhaar);

        // Simulate 1500ms network delay
        setTimeout(() => {
          setAadhaarVerifying(false);
          if (isValidChecksum) {
            setAadhaarVerified(true);
          } else {
            setAadhaarVerifError("Aadhaar checksum failed. Please review values (Verhoeff checksum failed)");
          }
        }, 1500);
      };

      runAadhaarVerification();
    } else {
      setAadhaarVerified(false);
      setAadhaarVerifError(null);
    }
  }, [watchAadhaar]);

  const onSubmit = (data: Step3FormInputs) => {
    // Progression check: Page 9 "prevent progression to the next step until both PAN and Aadhaar are 'verified'"
    if (!panVerified) {
      alert("A valid, verified PAN is required to progress.");
      return;
    }
    if (!aadhaarVerified) {
      alert("A valid, verified Aadhaar ID with correct Verhoeff checksum is required to progress.");
      return;
    }
    onNext({
      ...data,
      panVerified,
      aadhaarVerified
    });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200">
        <h2 className="text-[#1F4E79] font-bold text-base md:text-lg mb-1">
          Identity & KYC Verification
        </h2>
        <p className="text-slate-500 text-xs md:text-sm">
          LendSwift runs real-time simulations to verify credentials directly with NSDL and UIDAI.
        </p>
      </div>

      <div className="space-y-5">
        {/* Form Field: PAN Number */}
        <div className="relative">
          <Controller
            name="panNumber"
            control={control}
            render={({ field }) => (
              <MaskedInput
                id="panNumber"
                label="Permanent Account Number (PAN)"
                maskType="PAN"
                required
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                placeholder="e.g. ABCDE1234F"
                error={errors.panNumber?.message || panVerifError || undefined}
                helpText={
                  loanType === "Business"
                    ? "Allowed entity codes: Individual (P), Company (C), or Firm (F)"
                    : "Only Individual (P) entity PAN is accepted for Personal/Home Loans"
                }
              />
            )}
          />

          {/* Simulated Loader/Response Badge for PAN */}
          <div className="absolute top-8 right-3 flex items-center">
            {panVerifying && (
              <span className="flex items-center gap-1 text-xs text-[#1F4E79] font-medium bg-blue-50 px-2 py-1 rounded-md">
                <svg className="animate-spin h-3 w-3 text-[#1F4E79]" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.162 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                Verifying...
              </span>
            )}
            {panVerified && !panVerifying && (
              <span className="bg-[#27AE60]/10 text-[#27AE60] border border-[#27AE60]/20 font-bold px-2 py-1 rounded-md text-xs flex items-center gap-1 select-none animate-fade-in shadow-2xs">
                <svg className="w-3 w-3 h-3 text-[#27AE60]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" />
                </svg>
                PAN Verified
              </span>
            )}
          </div>
        </div>

        {/* Form Field: Aadhaar Number */}
        <div className="relative">
          <Controller
            name="aadhaarNumber"
            control={control}
            render={({ field }) => (
              <MaskedInput
                id="aadhaarNumber"
                label="12-Digit Aadhaar UID Number"
                maskType="Aadhaar"
                required
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                placeholder="e.g. 336214568911"
                error={errors.aadhaarNumber?.message || aadhaarVerifError || undefined}
                helpText="Valid numeric Aadhaar must comply with the Verhoeff checksum algorithm"
              />
            )}
          />

          {/* Simulated Loader/Response Badge for Aadhaar */}
          <div className="absolute top-8 right-3 flex items-center">
            {aadhaarVerifying && (
              <span className="flex items-center gap-1 text-xs text-[#1F4E79] font-medium bg-blue-50 px-2 py-1 rounded-md">
                <svg className="animate-spin h-3 w-3 text-[#1F4E79]" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.162 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                Verifying...
              </span>
            )}
            {aadhaarVerified && !aadhaarVerifying && (
              <span className="bg-[#27AE60]/10 text-[#27AE60] border border-[#27AE60]/20 font-bold px-2 py-1 rounded-md text-xs flex items-center gap-1 select-none animate-fade-in shadow-2xs">
                <svg className="w-3 w-3 h-3 text-[#27AE60]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" />
                </svg>
                UIDAI Verified
              </span>
            )}
          </div>
        </div>

        {/* Regulatory Aadhaar Content Consent Box */}
        <Controller
          name="aadhaarConsent"
          control={control}
          render={({ field }) => (
            <Checkbox
              id="aadhaarConsent"
              label="I explicitly consent to allow LendSwift to query UIDAI and CIBIL databases to fetch, parse, and verify my credentials for credit underwriting purposes."
              required
              checked={field.value}
              onChange={(e) => field.onChange(e.target.checked)}
              error={errors.aadhaarConsent?.message}
            />
          )}
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2">
          {/* Optional Form Field: Voter ID */}
          <Controller
            name="voterId"
            control={control}
            render={({ field }) => (
              <Input id="voterId" error={errors.voterId?.message}>
                <Input.Label>Voter ID (Optional)</Input.Label>
                <Input.Field {...field} placeholder="e.g. DEF1234567" className="uppercase" />
              </Input>
            )}
          />

          {/* Conditional Form Field: Passport (Page 16: Passport shown if Home Loan > 50L) */}
          {isPassportRequired && (
            <Controller
              name="passport"
              control={control}
              render={({ field }) => (
                <Input id="passport" error={errors.passport?.message} className="animate-fade-in">
                  <Input.Label required>Passport Number</Input.Label>
                  <Input.Field {...field} placeholder="e.g. Z1234567" className="uppercase" />
                  <Input.HelpText>Required for high-value housing loans to complete NR/OCI KYC screening.</Input.HelpText>
                </Input>
              )}
            />
          )}
        </div>
      </div>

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
          disabled={panVerifying || aadhaarVerifying}
          className="bg-[#1F4E79] hover:bg-blue-900 disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-semibold text-sm md:text-base px-6 py-2.5 rounded-xl flex items-center gap-1.5 shadow-md shadow-blue-900/10 cursor-pointer transition-colors"
        >
          {panVerifying || aadhaarVerifying ? "Verifying Cards..." : "Save & Continue"}
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </div>
    </form>
  );
};
