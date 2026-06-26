/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type LoanType = 'Personal' | 'Home' | 'Business';

export interface FileData {
  name: string;
  size: number;
  originalSize: number;
  compressedSize: number;
  type: string;
  progress: number;
  url: string;
  base64Data?: string;
  error?: string;
}

export type DocumentType =
  | 'pan'
  | 'aadhaar'
  | 'salarySlips'
  | 'bankStatements'
  | 'itr'
  | 'propertyDocs'
  | 'businessReg'
  | 'gstReturns'
  | 'photo';

export interface FormState {
  // Step 1: Basic Info
  loanType: LoanType;
  loanAmount: number;
  loanTenure: number;
  loanPurpose: string;
  referralCode?: string;

  // Step 2: Personal Info
  fullName: string;
  dateOfBirth: string;
  gender: 'Male' | 'Female' | 'Other' | '';
  maritalStatus: 'Single' | 'Married' | 'Divorced' | 'Widowed' | '';
  fatherName: string;
  motherName: string;
  email: string;
  mobileNumber: string;
  alternateMobile?: string;
  mobileVerified?: boolean;
  emailVerified?: boolean;

  // Step 3: Identity Verification (KYC)
  panNumber: string;
  panVerified?: boolean;
  aadhaarNumber: string;
  aadhaarVerified?: boolean;
  aadhaarConsent: boolean;
  voterId?: string;
  passport?: string;

  // Step 4: Address Information
  currentAddress1: string;
  currentAddress2?: string;
  pinCode: string;
  city: string;
  state: string;
  residenceType: 'Owned' | 'Rented' | 'Company' | 'Family' | '';
  yearsAtCurrentAddress: number;
  rentAmount?: number;
  sameAsPermanentAddress: boolean;
  permanentAddress1?: string;
  permanentAddress2?: string;
  permanentPinCode?: string;
  permanentCity?: string;
  permanentState?: string;

  // Step 5: Employment & Income
  employmentType: 'Salaried' | 'Self-Employed' | 'Business Owner' | '';
  companyName?: string;
  designation?: string;
  monthlyNetSalary?: number;
  yearsOfExperience?: number;
  businessName?: string;
  businessType?: string;
  annualTurnover?: number;
  yearsInBusiness?: number;
  monthlyIncome?: number;
  gstNumber?: string;
  officeAddress: string;

  // Step 6: Co-Applicant
  coApplicantRequired: boolean;
  coApplicantName?: string;
  coApplicantRelationship?: 'Spouse' | 'Parent' | 'Sibling' | 'Business Partner' | '';
  coApplicantPAN?: string;
  coApplicantIncome?: number;
  coApplicantConsent?: boolean;
  coApplicantSignature?: string; // base64

  // Step 7: Documents & Signs
  documents: Record<string, FileData[]>;
  primarySignature?: string; // base64

  // Step 8: Consents & Validation
  consentInfoAccurate: boolean;
  consentCreditBureau: boolean;
  consentTermsConditions: boolean;
  consentMarketing: boolean;
}

export const initialFormState: FormState = {
  loanType: 'Personal',
  loanAmount: 100000,
  loanTenure: 12,
  loanPurpose: '',
  referralCode: '',

  fullName: '',
  dateOfBirth: '',
  gender: '',
  maritalStatus: '',
  fatherName: '',
  motherName: '',
  email: '',
  mobileNumber: '',
  alternateMobile: '',
  mobileVerified: false,
  emailVerified: false,

  panNumber: '',
  panVerified: false,
  aadhaarNumber: '',
  aadhaarVerified: false,
  aadhaarConsent: false,
  voterId: '',
  passport: '',

  currentAddress1: '',
  currentAddress2: '',
  pinCode: '',
  city: '',
  state: '',
  residenceType: '',
  yearsAtCurrentAddress: 0,
  rentAmount: undefined,
  sameAsPermanentAddress: true,
  permanentAddress1: '',
  permanentAddress2: '',
  permanentPinCode: '',
  permanentCity: '',
  permanentState: '',

  employmentType: '',
  companyName: '',
  designation: '',
  monthlyNetSalary: undefined,
  yearsOfExperience: undefined,
  businessName: '',
  businessType: '',
  annualTurnover: undefined,
  yearsInBusiness: undefined,
  monthlyIncome: undefined,
  gstNumber: '',
  officeAddress: '',

  coApplicantRequired: false,
  coApplicantName: '',
  coApplicantRelationship: '',
  coApplicantPAN: '',
  coApplicantIncome: undefined,
  coApplicantConsent: false,
  coApplicantSignature: '',

  documents: {},
  primarySignature: '',

  consentInfoAccurate: false,
  consentCreditBureau: false,
  consentTermsConditions: false,
  consentMarketing: false
};
