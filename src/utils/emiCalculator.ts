/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { LoanType } from '../types';

export interface EMICalculationResult {
  loanAmount: number;
  tenureMonths: number;
  annualRate: number;
  monthlyRate: number;
  emi: number;
  totalInterest: number;
  processingFee: number;
  totalPayable: number;
}

/**
 * Returns the fixed indicative interest rate for each loan type.
 * - Personal Loan: 10.5% p.a.
 * - Home Loan: 8.5% p.a.
 * - Business Loan: 14% p.a.
 */
export function getIndicativeInterestRate(loanType: LoanType): number {
  switch (loanType) {
    case 'Personal':
      return 10.5;
    case 'Home':
      return 8.5;
    case 'Business':
      return 14.0;
    default:
      return 10.5;
  }
}

/**
 * Computes standard reducing-balance EMI and associated commercial aggregates.
 * Formulates:
 * - EMI = P * r * (1 + r)^n / ((1 + r)^n - 1)
 * - Processing Fee = 1% of loan amount (min ₹2000, max ₹25000)
 * - Total Cost of Borrowing = (EMI * n) - P
 */
export function calculateEMI(loanAmount: number, tenureMonths: number, loanType: LoanType): EMICalculationResult {
  const annualRate = getIndicativeInterestRate(loanType);
  const monthlyRate = annualRate / 12 / 100;
  
  let emi = 0;
  if (monthlyRate === 0) {
    emi = loanAmount / tenureMonths;
  } else {
    const factor = Math.pow(1 + monthlyRate, tenureMonths);
    emi = (loanAmount * monthlyRate * factor) / (factor - 1);
  }

  // Round up to nearest rupee as standard in banking
  const emiRounded = Math.ceil(emi);

  // Total Cost of Borrowing as defined in Page 29: (EMI * n) - P
  const totalCostOfBorrowing = Math.round((emiRounded * tenureMonths) - loanAmount);
  
  // Processing Fee calculation: 1% of loanAmount, bounded by ₹2,000 and ₹25,000
  let processingFee = Math.round(loanAmount * 0.01);
  if (processingFee < 2000) {
    processingFee = 2000;
  } else if (processingFee > 25000) {
    processingFee = 25000;
  }

  const totalPayable = emiRounded * tenureMonths;

  return {
    loanAmount,
    tenureMonths,
    annualRate,
    monthlyRate,
    emi: emiRounded,
    totalInterest: totalCostOfBorrowing,
    processingFee,
    totalPayable
  };
}
