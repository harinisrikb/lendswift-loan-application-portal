/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { FormState } from "../../types";
import { Input } from "../common/Input";
import { Select } from "../common/Select";
import { RadioGroup } from "../common/RadioGroup";

interface Step2Props {
  formState: FormState;
  onNext: (data: Partial<FormState>) => void;
  onBack: () => void;
}

export const Step2PersonalInfo: React.FC<Step2Props> = ({ formState, onNext, onBack }) => {
  // Local verification simulation states
  const [mobileOtpSent, setMobileOtpSent] = useState(false);
  const [mobileOtp, setMobileOtp] = useState("");
  const [mobileVerified, setMobileVerified] = useState(formState.mobileVerified || false);
  const [mobileVerifying, setMobileVerifying] = useState(false);

  const [emailOtpSent, setEmailOtpSent] = useState(false);
  const [emailOtp, setEmailOtp] = useState("");
  const [emailVerified, setEmailVerified] = useState(formState.emailVerified || false);
  const [emailVerifying, setEmailVerifying] = useState(false);

  // Age calculation and constraint check:
  // Required: Age 21 - 65 years (Page 15)
  const validateAge = (dobString: string): boolean => {
    if (!dobString) return false;
    const dob = new Date(dobString);
    const today = new Date();
    
    let age = today.getFullYear() - dob.getFullYear();
    const monthDiff = today.getMonth() - dob.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) {
      age--;
    }
    return age >= 21 && age <= 65;
  };

  const step2Schema = z.object({
    fullName: z
      .string()
      .nonempty("Full name is required")
      .min(2, "Name must be at least 2 characters")
      .max(100, "Name must not exceed 100 characters")
      .regex(/^[a-z\s.]+$/i, "No special characters allowed except spaces and periods"),
    dateOfBirth: z
      .string()
      .nonempty("Date of birth is required")
      .refine(validateAge, "Applicant age must be strictly between 21 and 65 years"),
    gender: z.enum(["Male", "Female", "Other"] as const, { message: "Please select your gender" }),
    maritalStatus: z.enum(["Single", "Married", "Divorced", "Widowed"] as const, { message: "Please select marital status" }),
    fatherName: z
      .string()
      .nonempty("Father's Name is required")
      .min(2, "Father's name must be at least 2 characters")
      .max(100, "Father's name must not exceed 100 characters")
      .regex(/^[a-z\s.]+$/i, "No special characters allowed except spaces and periods"),
    motherName: z
      .string()
      .nonempty("Mother's Name is required")
      .min(2, "Mother's name must be at least 2 characters")
      .max(100, "Mother's name must not exceed 100 characters")
      .regex(/^[a-z\s.]+$/i, "No special characters allowed except spaces and periods"),
    email: z
      .string()
      .nonempty("Email is required")
      .email("A valid email format is required"),
    mobileNumber: z
      .string()
      .nonempty("Mobile Number is required")
      .regex(/^[6-9]\d{9}$/, "Mobile must be a valid 10-digit Indian number starting with 6, 7, 8 or 9"),
    alternateMobile: z
      .string()
      .optional()
  }).refine((data) => !data.alternateMobile || data.alternateMobile !== data.mobileNumber, {
    message: "Alternate mobile number must be completely different from primary number",
    path: ["alternateMobile"]
  });

  type Step2FormInputs = z.infer<typeof step2Schema>;

  const {
    control,
    handleSubmit,
    watch,
    formState: { errors }
  } = useForm<Step2FormInputs>({
    resolver: zodResolver(step2Schema),
    defaultValues: {
      fullName: formState.fullName,
      dateOfBirth: formState.dateOfBirth,
      gender: formState.gender || undefined,
      maritalStatus: formState.maritalStatus || undefined,
      fatherName: formState.fatherName,
      motherName: formState.motherName,
      email: formState.email,
      mobileNumber: formState.mobileNumber,
      alternateMobile: formState.alternateMobile || ""
    }
  });

  const watchMobile = watch("mobileNumber");
  const watchEmail = watch("email");

  // Simulated OTP verification handlers
  const simulateMobileVerificationSend = () => {
    if (!/^[6-9]\d{9}$/.test(watchMobile)) return;
    setMobileVerifying(true);
    setTimeout(() => {
      setMobileVerifying(false);
      setMobileOtpSent(true);
    }, 1200);
  };

  const verifyMobileOtp = () => {
    if (mobileOtp === "1234" || mobileOtp.length === 4) {
      setMobileVerified(true);
      setMobileOtpSent(false);
    } else {
      alert("Invalid OTP! Try typing '1234' for successful simulation.");
    }
  };

  const simulateEmailVerificationSend = () => {
    if (!watchEmail || !watchEmail.includes("@")) return;
    setEmailVerifying(true);
    setTimeout(() => {
      setEmailVerifying(false);
      setEmailOtpSent(true);
    }, 1200);
  };

  const verifyEmailOtp = () => {
    if (emailOtp === "1234" || emailOtp.length === 4) {
      setEmailVerified(true);
      setEmailOtpSent(false);
    } else {
      alert("Invalid Code! Try typing '1234' for successful simulation.");
    }
  };

  const onSubmit = (data: Step2FormInputs) => {
    if (!mobileVerified) {
      alert("Please simulate verification of your Mobile Number before proceeding.");
      return;
    }
    if (!emailVerified) {
      alert("Please simulate verification of your Email ID before proceeding.");
      return;
    }
    onNext({
      ...data,
      mobileVerified,
      emailVerified
    });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200">
        <h2 className="text-[#1F4E79] font-bold text-base md:text-lg mb-1">
          Tell us about yourself
        </h2>
        <p className="text-slate-500 text-xs md:text-sm">
          Please input details matching your tax profiles. Verify your coordinates to secure communication.
        </p>
      </div>

      <div className="space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Form Field: Full Name */}
          <Controller
            name="fullName"
            control={control}
            render={({ field }) => (
              <Input id="fullName" error={errors.fullName?.message}>
                <Input.Label required>Full Name (as per PAN)</Input.Label>
                <Input.Field {...field} placeholder="e.g. ARJUN ARVIND SHARMA" />
                <Input.HelpText>Do not use special characters or prefixes.</Input.HelpText>
              </Input>
            )}
          />

          {/* Form Field: Date of Birth */}
          <Controller
            name="dateOfBirth"
            control={control}
            render={({ field }) => (
              <Input id="dateOfBirth" error={errors.dateOfBirth?.message}>
                <Input.Label required>Date of Birth</Input.Label>
                <Input.Field type="date" {...field} />
                <Input.HelpText>Allowed age: 21 to 65 years.</Input.HelpText>
              </Input>
            )}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Form Field: Gender */}
          <Controller
            name="gender"
            control={control}
            render={({ field }) => (
              <RadioGroup
                id="gender"
                name="gender"
                label="Gender"
                required
                selectedValue={field.value}
                onChange={field.onChange}
                error={errors.gender?.message}
                options={[
                  { value: "Male", label: "Male" },
                  { value: "Female", label: "Female" },
                  { value: "Other", label: "Other" }
                ]}
              />
            )}
          />

          {/* Form Field: Marital Status */}
          <Controller
            name="maritalStatus"
            control={control}
            render={({ field }) => (
              <Select
                id="maritalStatus"
                label="Marital Status"
                required
                value={field.value}
                onChange={field.onChange}
                options={[
                  { value: "Single", label: "Single" },
                  { value: "Married", label: "Married" },
                  { value: "Divorced", label: "Divorced" },
                  { value: "Widowed", label: "Widowed" }
                ]}
                error={errors.maritalStatus?.message}
              />
            )}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Form Field: Father's Name */}
          <Controller
            name="fatherName"
            control={control}
            render={({ field }) => (
              <Input id="fatherName" error={errors.fatherName?.message}>
                <Input.Label required>Father's Full Name</Input.Label>
                <Input.Field {...field} placeholder="e.g. ARVIND SHARMA" />
              </Input>
            )}
          />

          {/* Form Field: Mother's Name */}
          <Controller
            name="motherName"
            control={control}
            render={({ field }) => (
              <Input id="motherName" error={errors.motherName?.message}>
                <Input.Label required>Mother's Full Name</Input.Label>
                <Input.Field {...field} placeholder="e.g. MEERA SHARMA" />
              </Input>
            )}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Form Field: Email with integrated Verification Simulation */}
          <Controller
            name="email"
            control={control}
            render={({ field }) => (
              <Input id="email" error={errors.email?.message}>
                <Input.Label required>Email Address</Input.Label>
                <div className="flex gap-2">
                  <Input.Field
                    {...field}
                    placeholder="name@example.com"
                    disabled={emailVerified}
                    className="flex-1"
                  />
                  {emailVerified ? (
                    <span className="bg-[#27AE60]/10 text-[#27AE60] border border-[#27AE60]/20 font-bold px-3 py-2 rounded-xl flex items-center gap-1.5 text-xs select-none">
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
                      </svg>
                      Verified
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={emailVerifying || !watchEmail}
                      onClick={simulateEmailVerificationSend}
                      className="bg-[#1F4E79] hover:bg-blue-900 disabled:bg-slate-100 disabled:text-slate-400 text-white text-xs font-bold px-4 py-2 rounded-xl h-10 transition-colors cursor-pointer"
                    >
                      {emailVerifying ? "Sending..." : "Verify"}
                    </button>
                  )}
                </div>

                {emailOtpSent && !emailVerified && (
                  <div className="mt-2 bg-blue-50/50 border border-blue-200 p-3 rounded-xl flex flex-col sm:flex-row gap-2 items-center animate-fade-in">
                    <span className="text-xs text-[#1F4E79] font-medium flex-1">
                      Enter any 4-digit verification code sent to your email (e.g. 1234):
                    </span>
                    <div className="flex gap-1.5 w-full sm:w-auto">
                      <input
                        type="text"
                        maxLength={4}
                        placeholder="••••"
                        value={emailOtp}
                        onChange={(e) => setEmailOtp(e.target.value)}
                        className="w-20 px-2 py-1.5 text-center font-mono border rounded-lg border-slate-300 focus:outline-[#1F4E79] text-sm"
                      />
                      <button
                        type="button"
                        onClick={verifyEmailOtp}
                        className="bg-[#27AE60] hover:bg-green-700 text-white text-xs font-bold px-3 py-1.5 rounded-lg cursor-pointer"
                      >
                        Confirm
                      </button>
                    </div>
                  </div>
                )}
              </Input>
            )}
          />

          {/* Form Field: Phone with integrated OTP simulation */}
          <Controller
            name="mobileNumber"
            control={control}
            render={({ field }) => (
              <Input id="mobileNumber" error={errors.mobileNumber?.message}>
                <Input.Label required>Mobile Number</Input.Label>
                <div className="flex gap-2">
                  <Input.Field
                    {...field}
                    placeholder="e.g. 9876543210"
                    disabled={mobileVerified}
                    className="flex-1"
                  />
                  {mobileVerified ? (
                    <span className="bg-[#27AE60]/10 text-[#27AE60] border border-[#27AE60]/20 font-bold px-3 py-2 rounded-xl flex items-center gap-1.5 text-xs select-none">
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
                      </svg>
                      Verified
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={mobileVerifying || !watchMobile}
                      onClick={simulateMobileVerificationSend}
                      className="bg-[#1F4E79] hover:bg-blue-900 disabled:bg-slate-100 disabled:text-slate-400 text-white text-xs font-bold px-4 py-2 rounded-xl h-10 transition-colors cursor-pointer"
                    >
                      {mobileVerifying ? "Sending..." : "Verify"}
                    </button>
                  )}
                </div>

                {mobileOtpSent && !mobileVerified && (
                  <div className="mt-2 bg-blue-50/50 border border-blue-200 p-3 rounded-xl flex flex-col sm:flex-row gap-2 items-center animate-fade-in">
                    <span className="text-xs text-[#1F4E79] font-medium flex-1">
                      Enter any 4-digit OTP SMS sent to your phone (e.g. 1234):
                    </span>
                    <div className="flex gap-1.5 w-full sm:w-auto">
                      <input
                        type="text"
                        maxLength={4}
                        placeholder="••••"
                        value={mobileOtp}
                        onChange={(e) => setMobileOtp(e.target.value)}
                        className="w-20 px-2 py-1.5 text-center font-mono border rounded-lg border-slate-300 focus:outline-[#1F4E79] text-sm"
                      />
                      <button
                        type="button"
                        onClick={verifyMobileOtp}
                        className="bg-[#27AE60] hover:bg-green-700 text-white text-xs font-bold px-3 py-1.5 rounded-lg cursor-pointer"
                      >
                        Confirm
                      </button>
                    </div>
                  </div>
                )}
              </Input>
            )}
          />
        </div>

        {/* Form Field: Alternate Mobile Number */}
        <Controller
          name="alternateMobile"
          control={control}
          render={({ field }) => (
            <Input id="alternateMobile" error={errors.alternateMobile?.message}>
              <Input.Label>Alternate Contact Phone (Optional)</Input.Label>
              <Input.Field {...field} placeholder="e.g. 9811223344" />
              <Input.HelpText>Must refer to a different device coordinate from your primary number.</Input.HelpText>
            </Input>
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
