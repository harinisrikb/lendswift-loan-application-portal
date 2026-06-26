/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { FormState } from "../../types";
import { RadioGroup } from "../common/RadioGroup";
import { Input } from "../common/Input";
import { Select } from "../common/Select";
import { CurrencyInput } from "../common/CurrencyInput";
import { validateGST } from "../../utils/validators";

interface Step5Props {
  formState: FormState;
  onNext: (data: Partial<FormState>) => void;
  onBack: () => void;
}

const businessTypes = [
  { value: "proprietorship", label: "Sole Proprietorship" },
  { value: "partnership", label: "Partnership Firm" },
  { value: "llp", label: "Limited Liability Partnership (LLP)" },
  { value: "pvt_ltd", label: "Private Limited Company (Pvt Ltd)" },
  { value: "other", label: "Other" }
];

export const Step5Employment: React.FC<Step5Props> = ({ formState, onNext, onBack }) => {
  const loanType = formState.loanType;
  const applicantPAN = formState.panNumber;

  // Track selected employment type locally to trigger sub-form changes
  const [empType, setEmpType] = useState<string>(formState.employmentType || "");

  // Company Name autocomplete simulations list
  const companySuggestions = ["Google India", "Tata Consultancy Services (TCS)", "Infosys Ltd", "Reliance Industries", "HDFC Bank", "ICICI Bank", "Wipro", "Amazon Development Centre"];
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [typedCompany, setTypedCompany] = useState(formState.companyName || "");

  const step5Schema = z.object({
    employmentType: z.enum(["Salaried", "Self-Employed", "Business Owner"] as const, {
      message: "Please specify your employment type"
    }),
    
    // Salaried credentials
    companyName: z.string().optional(),
    designation: z.string().optional(),
    monthlyNetSalary: z.number().optional(),
    yearsOfExperience: z.number().optional(),

    // Self-Employed / Business credentials
    businessName: z.string().optional(),
    businessType: z.string().optional(),
    annualTurnover: z.number().optional(),
    yearsInBusiness: z.number().optional(),
    monthlyIncome: z.number().optional(),
    gstNumber: z.string().optional(),
    
    officeAddress: z
      .string()
      .nonempty("Office or Business workplace address block is required")
      .min(10, "Please provide complete office address details (Min 10 characters)")
  }).superRefine((data, ctx) => {
    // 1. Cross-Step Business Loan constraint: Page 36 "If loan type is Business (from Step 1), validate that employment type is Business Owner or Self-Employed (not Salaried)"
    if (loanType === "Business" && data.employmentType === "Salaried") {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Business Loans are only extended to Business Owners or Self-Employed individuals, not Salaried employees.",
        path: ["employmentType"]
      });
    }

    // 2. Salaried validation rules
    if (data.employmentType === "Salaried") {
      if (!data.companyName || data.companyName.trim() === "") {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Employer / Company Name is required",
          path: ["companyName"]
        });
      }
      if (!data.designation || data.designation.trim() === "") {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Your designation is required",
          path: ["designation"]
        });
      }
      
      // Minimum salary requirement: ₹15,000 (Page 17)
      if (data.monthlyNetSalary === undefined || data.monthlyNetSalary < 15000) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Minimum eligible salaried income is ₹15,000 per month",
          path: ["monthlyNetSalary"]
        });
      }

      if (data.yearsOfExperience === undefined || data.yearsOfExperience < 0 || data.yearsOfExperience > 50) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Experience must be between 0 and 50 years",
          path: ["yearsOfExperience"]
        });
      }
    }

    // 3. Self-Employed & Business Owner general rules
    if (data.employmentType === "Self-Employed" || data.employmentType === "Business Owner") {
      if (!data.businessName || data.businessName.trim() === "") {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Registered Business Name is required",
          path: ["businessName"]
        });
      }
      if (!data.businessType || data.businessType === "") {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Please choose a Business Legal constitution type",
          path: ["businessType"]
        });
      }
      
      // Minimum annual turnover requirement: ₹3 Lakh (Page 18)
      if (data.annualTurnover === undefined || data.annualTurnover < 300000) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Minimum business turnover required is ₹3,00,000 p.a.",
          path: ["annualTurnover"]
        });
      }

      // Minimum years in business: 2 years (Page 18)
      if (data.yearsInBusiness === undefined || data.yearsInBusiness < 2) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Minimum required tenure in current business is 2 years",
          path: ["yearsInBusiness"]
        });
      }

      if (data.monthlyIncome === undefined || data.monthlyIncome <= 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Primary monthly income draw is required to check affordability",
          path: ["monthlyIncome"]
        });
      }
    }

    // 4. Additional Business Owner rules: GSTIN checksum formatting (Page 18)
    if (data.employmentType === "Business Owner") {
      if (!data.gstNumber || data.gstNumber.trim() === "") {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "GST Registration Number is mandatory for Business Owners",
          path: ["gstNumber"]
        });
      } else {
        const gstCheck = validateGST(data.gstNumber, applicantPAN);
        if (!gstCheck.isValid) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: gstCheck.message || "Invalid GST format",
            path: ["gstNumber"]
          });
        }
      }
    }
  });

  type Step5FormInputs = z.infer<typeof step5Schema>;

  const {
    control,
    handleSubmit,
    setValue,
    formState: { errors }
  } = useForm<Step5FormInputs>({
    resolver: zodResolver(step5Schema),
    defaultValues: {
      employmentType: formState.employmentType || undefined,
      companyName: formState.companyName || "",
      designation: formState.designation || "",
      monthlyNetSalary: formState.monthlyNetSalary || undefined,
      yearsOfExperience: formState.yearsOfExperience || undefined,
      businessName: formState.businessName || "",
      businessType: formState.businessType || undefined,
      annualTurnover: formState.annualTurnover || undefined,
      yearsInBusiness: formState.yearsInBusiness || undefined,
      monthlyIncome: formState.monthlyIncome || undefined,
      gstNumber: formState.gstNumber || "",
      officeAddress: formState.officeAddress || ""
    }
  });

  const onSubmit = (data: Step5FormInputs) => {
    onNext(data);
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200">
        <h2 className="text-[#1F4E79] font-bold text-base md:text-lg mb-1">
          Employment & Income Details
        </h2>
        <p className="text-slate-500 text-xs md:text-sm">
          State your primary economic activity and verify earnings to model credit underwriting ratios.
        </p>
      </div>

      <div className="space-y-5">
        {/* Form Field: Employment Type selector */}
        <Controller
          name="employmentType"
          control={control}
          render={({ field }) => (
            <RadioGroup
              id="employmentType"
              name="employmentType"
              label="Select Current Employment Class"
              required
              selectedValue={field.value}
              onChange={(val) => {
                field.onChange(val);
                setEmpType(val);
              }}
              error={errors.employmentType?.message}
              options={[
                { value: "Salaried", label: "Salaried Employee", description: "Receive periodic monthly payouts from an employer." },
                { value: "Self-Employed", label: "Self-Employed Professional", description: "Independent billing (Doctor, Consultant, CAs, etc.)" },
                { value: "Business Owner", label: "Registered Business Owner", description: "Own/Run a firm holding valid GSTIN registrations." }
              ]}
            />
          )}
        />

        {/* -------------------- branched sub-form: Salaried -------------------- */}
        {empType === "Salaried" && (
          <div className="border border-slate-200 p-5 rounded-2xl space-y-4 bg-slate-50/20 animate-fade-in">
            <h3 className="text-sm font-bold text-[#1F4E79] border-b pb-2 mb-2">Salaried Income Specifications</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* Autocomplete-simulated Employer input */}
              <Controller
                name="companyName"
                control={control}
                render={({ field }) => (
                  <div className="relative">
                    <Input id="companyName" error={errors.companyName?.message}>
                      <Input.Label required>Current Employer Name</Input.Label>
                      <Input.Field
                        {...field}
                        value={typedCompany}
                        onChange={(e) => {
                          setTypedCompany(e.target.value);
                          field.onChange(e.target.value);
                          setShowSuggestions(true);
                        }}
                        onFocus={() => setShowSuggestions(true)}
                        onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
                        placeholder="Type employer name (e.g. TCS)"
                      />
                    </Input>

                    {/* Autocomplete list dropdown */}
                    {showSuggestions && typedCompany.length > 1 && (
                      <div className="absolute top-16 left-0 right-0 max-h-40 overflow-y-auto bg-white border border-slate-200 rounded-lg shadow-lg z-50">
                        {companySuggestions
                          .filter((c) => c.toLowerCase().includes(typedCompany.toLowerCase()))
                          .map((suggestion) => (
                            <button
                              key={suggestion}
                              type="button"
                              onClick={() => {
                                setTypedCompany(suggestion);
                                field.onChange(suggestion);
                                setShowSuggestions(false);
                              }}
                              className="w-full text-left px-3 py-2 text-sm hover:bg-blue-50 cursor-pointer transition-colors"
                            >
                              {suggestion}
                            </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              />

              <Controller
                name="designation"
                control={control}
                render={({ field }) => (
                  <Input id="designation" error={errors.designation?.message}>
                    <Input.Label required>Your Corporate Designation</Input.Label>
                    <Input.Field {...field} placeholder="e.g. Software Engineer" />
                  </Input>
                )}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <Controller
                name="monthlyNetSalary"
                control={control}
                render={({ field }) => (
                  <CurrencyInput
                    id="monthlyNetSalary"
                    label="Monthly Net Take-Home Salary (After Tax)"
                    required
                    value={field.value}
                    onChange={field.onChange}
                    error={errors.monthlyNetSalary?.message}
                    helpText="Minimum eligible earnings limit: ₹15,000 p.m."
                  />
                )}
              />

              <Controller
                name="yearsOfExperience"
                control={control}
                render={({ field }) => (
                  <Input id="yearsOfExperience" error={errors.yearsOfExperience?.message}>
                    <Input.Label required>Total Years of Work Experience</Input.Label>
                    <Input.Field
                      type="number"
                      value={field.value === undefined ? "" : field.value}
                      onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value, 10) : undefined)}
                      placeholder="e.g. 5"
                    />
                  </Input>
                )}
              />
            </div>
          </div>
        )}

        {/* -------------------- branched sub-form: Self-Employed or Business Owner -------------------- */}
        {(empType === "Self-Employed" || empType === "Business Owner") && (
          <div className="border border-slate-200 p-5 rounded-2xl space-y-4 bg-slate-50/20 animate-fade-in">
            <h3 className="text-sm font-bold text-[#1F4E79] border-b pb-2 mb-2">Corporate & Business Specifications</h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <Controller
                name="businessName"
                control={control}
                render={({ field }) => (
                  <Input id="businessName" error={errors.businessName?.message}>
                    <Input.Label required>Registered / Trade Business Name</Input.Label>
                    <Input.Field {...field} placeholder="e.g. Sharma Logistics Enterprise" />
                  </Input>
                )}
              />

              <Controller
                name="businessType"
                control={control}
                render={({ field }) => (
                  <Select
                    id="businessType"
                    label="Business Legal Structure"
                    required
                    value={field.value}
                    onChange={field.onChange}
                    options={businessTypes}
                    error={errors.businessType?.message}
                  />
                )}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <Controller
                name="annualTurnover"
                control={control}
                render={({ field }) => (
                  <CurrencyInput
                    id="annualTurnover"
                    label="Annual Turnover (INR)"
                    required
                    value={field.value}
                    onChange={field.onChange}
                    error={errors.annualTurnover?.message}
                    helpText="Minimum required turnover limit: ₹3,00,000 p.a."
                  />
                )}
              />

              <Controller
                name="monthlyIncome"
                control={control}
                render={({ field }) => (
                  <CurrencyInput
                    id="monthlyIncome"
                    label="Average Monthly Income Draw"
                    required
                    value={field.value}
                    onChange={field.onChange}
                    error={errors.monthlyIncome?.message}
                  />
                )}
              />

              <Controller
                name="yearsInBusiness"
                control={control}
                render={({ field }) => (
                  <Input id="yearsInBusiness" error={errors.yearsInBusiness?.message}>
                    <Input.Label required>Years in current Business</Input.Label>
                    <Input.Field
                      type="number"
                      value={field.value === undefined ? "" : field.value}
                      onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value, 10) : undefined)}
                      placeholder="Min 2 Years"
                    />
                  </Input>
                )}
              />
            </div>

            {/* Additional Business Owner field: GST Registration Number */}
            {empType === "Business Owner" && (
              <div className="pt-2 animate-fade-in">
                <Controller
                  name="gstNumber"
                  control={control}
                  render={({ field }) => (
                    <Input id="gstNumber" error={errors.gstNumber?.message}>
                      <Input.Label required>GST Identification Number (GSTIN)</Input.Label>
                      <Input.Field
                        {...field}
                        placeholder="e.g. 29ABCDE1234F1Z5"
                        className="uppercase font-mono font-medium tracking-widest"
                      />
                      <Input.HelpText>15-character standard format. Checked against individual PAN.</Input.HelpText>
                    </Input>
                  )}
                />
              </div>
            )}
          </div>
        )}

        {/* Global workplace/office address detail for all classes */}
        {empType && (
          <div className="animate-fade-in">
            <Controller
              name="officeAddress"
              control={control}
              render={({ field }) => (
                <Input id="officeAddress" error={errors.officeAddress?.message}>
                  <Input.Label required>Workplace / General Office Address</Input.Label>
                  <Input.Field {...field} placeholder="Full address details including building name, floor, and region" />
                </Input>
              )}
            />
          </div>
        )}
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
          className="bg-[#1F4E79] hover:bg-blue-900 text-white font-semibold text-sm md:text-base px-6 py-2.5 rounded-xl flex items-center gap-1.5 shadow-md shadow-blue-900/10 cursor-pointer transition-colors"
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
