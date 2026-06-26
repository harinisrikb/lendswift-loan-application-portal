/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { FormState } from "../../types";
import { Input } from "../common/Input";
import { MaskedInput } from "../common/MaskedInput";
import { Select } from "../common/Select";
import { CurrencyInput } from "../common/CurrencyInput";
import { Checkbox } from "../common/Checkbox";
import { SignatureCanvas } from "../common/SignatureCanvas";
import { validatePAN } from "../../utils/validators";

interface Step6Props {
  formState: FormState;
  onNext: (data: Partial<FormState>) => void;
  onBack: () => void;
}

export const Step6CoApplicant: React.FC<Step6Props> = ({ formState, onNext, onBack }) => {
  const [panVerifying, setPanVerifying] = useState(false);
  const [panVerified, setPanVerified] = useState(formState.coApplicantPAN ? true : false);
  const [panVerifError, setPanVerifError] = useState<string | null>(null);

  const step6Schema = z.object({
    coApplicantName: z
      .string()
      .nonempty("Co-applicant full name is required")
      .min(2, "Name must be at least 2 characters")
      .regex(/^[a-z\s.]+$/i, "No special characters allowed except spaces and periods"),
    coApplicantRelationship: z.enum(["Spouse", "Parent", "Sibling", "Business Partner"] as const, {
      message: "Please specify relationship with co-applicant"
    }),
    coApplicantPAN: z.string().nonempty("Co-applicant PAN Number is required"),
    coApplicantIncome: z
      .number({ message: "Co-applicant monthly income is required" })
      .min(5000, "Minimum co-applicant income is ₹5,000 p.m."),
    coApplicantConsent: z.boolean().refine(val => val === true, "Co-applicant authorization consent is mandatory"),
    coApplicantSignature: z.string().nonempty("Co-applicant digital signature is mandatory")
  });

  type Step6FormInputs = z.infer<typeof step6Schema>;

  // Cross-Step validation: If Married (from Step 2), co-applicant relationship defaults to Spouse
  const defaultRelationship = formState.maritalStatus === "Married" ? "Spouse" : "";

  const {
    control,
    handleSubmit,
    watch,
    formState: { errors }
  } = useForm<Step6FormInputs>({
    resolver: zodResolver(step6Schema),
    defaultValues: {
      coApplicantName: formState.coApplicantName || "",
      coApplicantRelationship: (formState.coApplicantRelationship as any) || defaultRelationship,
      coApplicantPAN: formState.coApplicantPAN || "",
      coApplicantIncome: formState.coApplicantIncome || undefined,
      coApplicantConsent: formState.coApplicantConsent || false,
      coApplicantSignature: formState.coApplicantSignature || ""
    }
  });

  const watchCoPAN = watch("coApplicantPAN");

  // Trigger simulated PAN verification for co-applicant
  useEffect(() => {
    if (watchCoPAN && watchCoPAN.length === 10) {
      setPanVerifying(true);
      setPanVerifError(null);
      setPanVerified(false);

      // Verify as an Individual (P) entity
      const check = validatePAN(watchCoPAN, ["P"]);

      setTimeout(() => {
        setPanVerifying(false);
        if (check.isValid) {
          setPanVerified(true);
        } else {
          setPanVerifError(check.message || "Invalid Co-applicant PAN");
        }
      }, 1500);
    } else {
      setPanVerified(false);
      setPanVerifError(null);
    }
  }, [watchCoPAN]);

  const onSubmit = (data: Step6FormInputs) => {
    if (!panVerified) {
      alert("A valid, verified PAN is required for the co-applicant.");
      return;
    }
    onNext({
      ...data,
      coApplicantRequired: true
    });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200">
        <h2 className="text-[#1F4E79] font-bold text-base md:text-lg mb-1">
          Co-Applicant & Guarantor Details
        </h2>
        <p className="text-slate-500 text-xs md:text-sm">
          Please input coordinates for your co-guarantor. Their income will be pooled to enhance CIBIL and increase the Max allowable limit.
        </p>
      </div>

      <div className="space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Form Field: Co-applicant Name */}
          <Controller
            name="coApplicantName"
            control={control}
            render={({ field }) => (
              <Input id="coApplicantName" error={errors.coApplicantName?.message}>
                <Input.Label required>Co-Applicant Full Name (as per PAN)</Input.Label>
                <Input.Field {...field} placeholder="e.g. NEHA SHARMA" />
              </Input>
            )}
          />

          {/* Form Field: Co-applicant Relationship (Spouse is selected if applicant is married) */}
          <Controller
            name="coApplicantRelationship"
            control={control}
            render={({ field }) => (
              <Select
                id="coApplicantRelationship"
                label="Relationship with Applicant"
                required
                value={field.value}
                onChange={field.onChange}
                options={[
                  { value: "Spouse", label: "Spouse (Husband / Wife)" },
                  { value: "Parent", label: "Parent (Father / Mother)" },
                  { value: "Sibling", label: "Sibling (Brother / Sister)" },
                  { value: "Business Partner", label: "Business Partner" }
                ]}
                error={errors.coApplicantRelationship?.message}
                helpText={formState.maritalStatus === "Married" ? "Defaulted to Spouse from marital status Single/Married details" : undefined}
              />
            )}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Form Field: Co-applicant PAN with simulated checks */}
          <div className="relative">
            <Controller
              name="coApplicantPAN"
              control={control}
              render={({ field }) => (
                <MaskedInput
                  id="coApplicantPAN"
                  label="Co-Applicant PAN Number"
                  maskType="PAN"
                  required
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  placeholder="e.g. DEFGH5678I"
                  error={errors.coApplicantPAN?.message || panVerifError || undefined}
                  helpText="Only Individual (P) entity PAN is accepted for co-applicants"
                />
              )}
            />

            {/* Simulated verification badge for Co-Applicant PAN */}
            <div className="absolute top-8 right-3 flex items-center">
              {panVerifying && (
                <span className="flex items-center gap-1 text-xs text-[#1F4E79] font-medium bg-blue-50 px-2 py-1 rounded-md animate-pulse">
                  Verifying...
                </span>
              )}
              {panVerified && !panVerifying && (
                <span className="bg-[#27AE60]/10 text-[#27AE60] border border-[#27AE60]/20 font-bold px-2 py-1 rounded-md text-xs flex items-center gap-1 select-none animate-fade-in shadow-2xs">
                  <svg className="w-3 x-3 h-3 text-[#27AE60]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" />
                  </svg>
                  PAN Match
                </span>
              )}
            </div>
          </div>

          {/* Form Field: Co-applicant Income */}
          <Controller
            name="coApplicantIncome"
            control={control}
            render={({ field }) => (
              <CurrencyInput
                id="coApplicantIncome"
                label="Co-Applicant Regular Monthly Net Income"
                required
                value={field.value}
                onChange={field.onChange}
                error={errors.coApplicantIncome?.message}
                helpText="Pooled with primary income for financial aggregates"
              />
            )}
          />
        </div>

        {/* Digital Signature canvas for Co-Applicant */}
        <div className="pt-2">
          <Controller
            name="coApplicantSignature"
            control={control}
            render={({ field }) => (
              <SignatureCanvas
                id="coApplicantSignature"
                value={field.value}
                onChange={field.onChange}
                error={errors.coApplicantSignature?.message}
                label="Draw Co-Applicant Electronic Consent Signature"
              />
            )}
          />
        </div>

        {/* Co-Applicant regulatory consent */}
        <Controller
          name="coApplicantConsent"
          control={control}
          render={({ field }) => (
            <Checkbox
              id="coApplicantConsent"
              label="I, as the co-applicant / guarantor, confirm that all information provided in this section is true and authorized. I authorize LendSwift to run credit reference audits."
              required
              checked={field.value}
              onChange={(e) => field.onChange(e.target.checked)}
              error={errors.coApplicantConsent?.message}
            />
          )}
        />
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
