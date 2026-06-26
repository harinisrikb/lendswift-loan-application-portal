/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { FormState, LoanType } from "../../types";
import { RadioGroup } from "../common/RadioGroup";
import { CurrencyInput } from "../common/CurrencyInput";
import { Select } from "../common/Select";
import { Input } from "../common/Input";

const personalPurposes = [
  { value: "wedding", label: "Wedding/Marriage Expenses" },
  { value: "medical", label: "Medical Emergency" },
  { value: "renovation", label: "Home Renovation" },
  { value: "travel", label: "Vacation / Travel" },
  { value: "education", label: "Higher Education Fees" },
  { value: "debt", label: "Debt Consolidation" }
];

const homePurposes = [
  { value: "flat_purchase", label: "Flat/Apartment Purchase" },
  { value: "construction", label: "Self-Construction of House" },
  { value: "plot", label: "Plot Land Purchase & Construction" },
  { value: "renovation", label: "Home Repair / Renovation" }
];

const businessPurposes = [
  { value: "expansion", label: "Business Expansion" },
  { value: "working_capital", label: "Working Capital Needs" },
  { value: "machinery", label: "Machinery / Equipment Purchase" },
  { value: "inventory", label: "Inventory Procurement" }
];

interface Step1Props {
  formState: FormState;
  onNext: (data: Partial<FormState>) => void;
}

export const Step1LoanType: React.FC<Step1Props> = ({ formState, onNext }) => {
  const selectedType = formState.loanType;

  // Track loan type selection locally to trigger dynamic limits instantly
  const [loanType, setLoanType] = useState<LoanType>(selectedType);

  // Dynamic values depending on Loan Type selection
  const maxAmount = loanType === "Personal" ? 1000000 : loanType === "Home" ? 10000000 : 5000000;
  const maxLimitLabel = loanType === "Personal" ? "₹10 Lakh" : loanType === "Home" ? "₹1 Crore" : "₹50 Lakh";
  
  const minTenure = loanType === "Personal" ? 12 : loanType === "Home" ? 60 : 12;
  const maxTenure = loanType === "Personal" ? 60 : loanType === "Home" ? 360 : 120;

  // Construct dynamic Zod scheme incorporating current product validation bounds
  const step1Schema = z.object({
    loanType: z.enum(["Personal", "Home", "Business"]),
    loanAmount: z
      .number({ message: "Loan amount is required" })
      .min(50000, "Minimum eligible loan amount is ₹50,000")
      .max(maxAmount, `Maximum eligible loan amount for ${loanType} limits is ${maxLimitLabel}`),
    loanTenure: z
      .number({ message: "Loan tenure is required" })
      .min(minTenure, `Minimum tenure for this product is ${minTenure} months`)
      .max(maxTenure, `Maximum tenure for this product is ${maxTenure} months`),
    loanPurpose: z.string().nonempty("Please select a purpose for the loan"),
    referralCode: z
      .string()
      .optional()
      .refine(
        (val) => !val || /^[A-Z0-9]{6,10}$/i.test(val),
        "Referral code must be 6-10 characters, alphanumeric"
      )
  });

  type Step1FormInputs = z.infer<typeof step1Schema>;

  const {
    control,
    handleSubmit,
    setValue,
    watch,
    formState: { errors }
  } = useForm<Step1FormInputs>({
    resolver: zodResolver(step1Schema),
    defaultValues: {
      loanType: formState.loanType,
      loanAmount: formState.loanAmount,
      loanTenure: formState.loanTenure,
      loanPurpose: formState.loanPurpose,
      referralCode: formState.referralCode || ""
    }
  });

  const watchLoanType = watch("loanType");

  useEffect(() => {
    if (watchLoanType) {
      setLoanType(watchLoanType);
      
      // Auto-correct values if they fall out of dynamic limits on type toggle
      const currAmt = watch("loanAmount");
      let correctedAmt = currAmt;
      const amountCap = watchLoanType === "Personal" ? 1000000 : watchLoanType === "Home" ? 10000000 : 5000000;
      if (currAmt > amountCap) {
        correctedAmt = amountCap;
        setValue("loanAmount", amountCap);
      }

      const currTen = watch("loanTenure");
      const defaultTen = watchLoanType === "Personal" ? 24 : watchLoanType === "Home" ? 120 : 36;
      const minTen = watchLoanType === "Personal" ? 12 : watchLoanType === "Home" ? 60 : 12;
      const maxTen = watchLoanType === "Personal" ? 60 : watchLoanType === "Home" ? 360 : 120;
      
      if (currTen < minTen || currTen > maxTen) {
        setValue("loanTenure", defaultTen);
      }
      
      // Reset purpose choices since list differs
      setValue("loanPurpose", "");
    }
  }, [watchLoanType, setValue]);

  const onSubmit = (data: Step1FormInputs) => {
    onNext(data);
  };

  const getPurposeOptions = () => {
    switch (loanType) {
      case "Personal":
        return personalPurposes;
      case "Home":
        return homePurposes;
      case "Business":
        return businessPurposes;
      default:
        return personalPurposes;
    }
  };

  const tenureOptions = [];
  const spacing = loanType === "Home" ? 60 : 12;
  for (let i = minTenure; i <= maxTenure; i += spacing) {
    const years = i / 12;
    const yearStr = years >= 1 ? ` (${years} Year${years > 1 ? "s" : ""})` : "";
    tenureOptions.push({ value: String(i), label: `${i} Months${yearStr}` });
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200">
        <h2 className="text-[#1F4E79] font-bold text-base md:text-lg mb-1">
          Tell us about your requirements
        </h2>
        <p className="text-slate-500 text-xs md:text-sm">
          Select a customizable borrowing product that meets your immediate financial desires.
        </p>
      </div>

      <div className="space-y-5">
        {/* Form Field: Loan Type Selection (Custom descriptive radio cards) */}
        <Controller
          name="loanType"
          control={control}
          render={({ field }) => (
            <RadioGroup
              id="loanType"
              name="loanType"
              label="Select Desired Loan Product Type"
              required
              layout="grid-3"
              selectedValue={field.value}
              onChange={field.onChange}
              error={errors.loanType?.message}
              options={[
                {
                  value: "Personal",
                  label: "Personal Loan",
                  description: "Eligibility limit up to ₹10 Lakhs. Tenure: 1-5 Years."
                },
                {
                  value: "Home",
                  label: "Home Loan",
                  description: "Eligibility limit up to ₹1 Crore. Tenure: 5-30 Years."
                },
                {
                  value: "Business",
                  label: "Business Loan",
                  description: "Eligibility limit up to ₹50 Lakhs. Tenure: 1-10 Years."
                }
              ]}
            />
          )}
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 animate-fade-in" key={loanType}>
          {/* Form Field: Loan Amount */}
          <Controller
            name="loanAmount"
            control={control}
            render={({ field }) => (
              <CurrencyInput
                id="loanAmount"
                label={`Requested Loan Principal Amount`}
                required
                value={field.value}
                onChange={field.onChange}
                error={errors.loanAmount?.message}
                helpText={`Minimum ₹50,000, Maximum ${maxLimitLabel}`}
              />
            )}
          />

          {/* Form Field: Loan Tenure */}
          <Controller
            name="loanTenure"
            control={control}
            render={({ field }) => (
              <Select
                id="loanTenure"
                label="Required Tenure duration"
                required
                value={field.value !== undefined && field.value !== null && !Number.isNaN(field.value) ? String(field.value) : ""}
                onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value, 10) : undefined)}
                options={tenureOptions}
                error={errors.loanTenure?.message}
                helpText={`Ranges between ${minTenure} and ${maxTenure} months for ${loanType} Loans`}
              />
            )}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5" key={`${loanType}-purpose`}>
          {/* Form Field: Loan Purpose */}
          <Controller
            name="loanPurpose"
            control={control}
            render={({ field }) => (
              <Select
                id="loanPurpose"
                label={`Reason / Purpose of ${loanType} Loan`}
                required
                value={field.value}
                onChange={field.onChange}
                options={getPurposeOptions()}
                error={errors.loanPurpose?.message}
              />
            )}
          />

          {/* Form Field: Optional Referral Code */}
          <Controller
            name="referralCode"
            control={control}
            render={({ field }) => (
              <Input id="referralCode" error={errors.referralCode?.message}>
                <Input.Label>Referral Code (Optional)</Input.Label>
                <Input.Field
                  {...field}
                  placeholder="e.g. LEND100X"
                  className="uppercase font-semibold tracking-wider"
                />
                <Input.HelpText>6-10 characters, alphanumeric string</Input.HelpText>
              </Input>
            )}
          />
        </div>
      </div>

      <div className="pt-4 border-t border-slate-100 flex justify-end">
        <button
          type="submit"
          className="bg-[#1F4E79] hover:bg-blue-900 text-white font-semibold text-sm md:text-base px-6 py-2.5 rounded-xl flex items-center gap-1.5 shadow-md shadow-blue-900/10 cursor-pointer transition-colors duration-150"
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
