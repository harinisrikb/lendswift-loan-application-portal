/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// Verhoeff Algorithm multiplication table d
const d = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  [1, 2, 3, 4, 0, 6, 7, 8, 9, 5],
  [2, 3, 4, 0, 1, 7, 8, 9, 5, 6],
  [3, 4, 0, 1, 2, 8, 9, 5, 6, 7],
  [4, 0, 1, 2, 3, 9, 5, 6, 7, 8],
  [5, 9, 8, 7, 6, 0, 4, 3, 2, 1],
  [6, 5, 9, 8, 7, 1, 0, 4, 3, 2],
  [7, 6, 5, 9, 8, 2, 1, 0, 4, 3],
  [8, 7, 6, 5, 9, 3, 2, 1, 0, 4],
  [9, 8, 7, 6, 5, 4, 3, 2, 1, 0]
];

// Verhoeff Algorithm permutation table p
const p = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  [1, 5, 7, 6, 2, 8, 3, 0, 9, 4],
  [5, 8, 0, 3, 7, 9, 6, 1, 4, 2],
  [8, 9, 1, 6, 0, 4, 3, 5, 2, 7],
  [9, 4, 5, 3, 1, 2, 6, 8, 7, 0],
  [4, 2, 8, 6, 5, 7, 3, 9, 0, 1],
  [2, 7, 9, 3, 8, 0, 6, 4, 1, 5],
  [7, 0, 4, 6, 9, 1, 3, 2, 5, 8]
];

/**
 * Checks if a string passes the Verhoeff algorithm.
 */
export function validateVerhoeff(value: string): boolean {
  if (!/^\d+$/.test(value)) return false;
  let c = 0;
  const reversed = value.split('').reverse().map(Number);
  for (let i = 0; i < reversed.length; i++) {
    c = d[c][p[i % 8][reversed[i]]];
  }
  return c === 0;
}

/**
 * Validates a 12-digit Indian Aadhaar number with Verhoeff checksum.
 */
export function validateAadhaar(aadhaar: string): boolean {
  const clean = aadhaar.replace(/\s/g, '');
  if (clean.length !== 12) return false;
  return validateVerhoeff(clean);
}

/**
 * Validates Permanent Account Number (PAN) based on Indian Tax Dept structure.
 * Format: AAAAA9999A
 * Where:
 * - positions 1-3 are uppercase letter combinations AAA-ZZZ
 * - position 4 indicates entity type: P=Individual, C=Company, H=HUF, A=AOP, B=BOI, G=Govt, J=Artificial Juridical Person, L=Local Authority, F=Firm, T=Trust
 * - position 5 is first letter of surname/last name
 * - positions 6-9 are digits 0001-9999
 * - position 10 is an uppercase parity check character
 */
export function validatePAN(pan: string, allowedEntityTypes: string[] = ['P']): { isValid: boolean; message?: string } {
  const clean = pan.trim().toUpperCase();
  if (!/^[A-Z]{5}\d{4}[A-Z]$/.test(clean)) {
    return { isValid: false, message: 'PAN must be 10 characters in the format AAAAA9999A' };
  }
  
  const entityChar = clean.charAt(3);
  const validEntities = ['P', 'C', 'H', 'A', 'B', 'G', 'J', 'L', 'F', 'T'];
  if (!validEntities.includes(entityChar)) {
    return {
      isValid: false,
      message: 'PAN 4th character must indicate a valid entity type (P, C, H, A, B, G, J, L, F, or T)'
    };
  }

  if (!allowedEntityTypes.includes(entityChar)) {
    const names = allowedEntityTypes.map(c => {
      if (c === 'P') return 'Individual (P)';
      if (c === 'C') return 'Company (C)';
      if (c === 'F') return 'Firm (F)';
      return c;
    }).join(' or ');
    return {
      isValid: false,
      message: `For this loan product, the allowed entity type for PAN is: ${names}. Current: ${entityChar}`
    };
  }

  return { isValid: true };
}

/**
 * Validates GSTIN (Goods and Services Tax Identification Number) in India.
 * Format: 15-character alphanumeric
 * - First 2 digits: State code (numeric 01-37, etc.)
 * - Next 10 chars: PAN of the entity
 * - 13th digit: Entity number of same PAN holder in state (alphanumeric 1-9, A-Z)
 * - 14th character: Character 'Z' by default
 * - 15th character: Checksum digit
 */
export function validateGST(gst: string, companyPAN?: string): { isValid: boolean; message?: string } {
  const clean = gst.trim().toUpperCase();
  if (clean.length !== 15) {
    return { isValid: false, message: 'GST Number must be exactly 15 characters' };
  }
  
  if (!/^\d{2}[A-Z]{5}\d{4}[A-Z][A-Z0-9]Z[A-Z0-9]$/.test(clean)) {
    return { isValid: false, message: 'Format should be: State(2) + PAN(10) + EntityNum(1) + Z + Checksum(1)' };
  }

  // Optional: check state code of GST is valid (01 - 38)
  const stateCode = parseInt(clean.substring(0, 2), 10);
  if (stateCode < 1 || stateCode > 38) {
    return { isValid: false, message: 'First two digits must be a valid Indian State/UT code (01 to 38)' };
  }

  // Optional: verify match with provided corporate/individual PAN
  if (companyPAN) {
    const parentPAN = clean.substring(2, 12);
    if (parentPAN !== companyPAN.toUpperCase()) {
      return { isValid: false, message: `GST corporate PAN (${parentPAN}) does not match applicant PAN (${companyPAN})` };
    }
  }

  return { isValid: true };
}

/**
 * Beautifully formats numbers with the Indian notation system.
 * Example: 1500000 -> 15,00,000
 */
export function formatIndianCurrency(amount: number): string {
  if (isNaN(amount) || amount === null || amount === undefined) return '0';
  const parts = amount.toFixed(0).toString().split('.');
  const num = parts[0];
  const lastThree = num.substring(num.length - 3);
  const otherNumbers = num.substring(0, num.length - 3);
  let res = lastThree;
  if (otherNumbers !== '') {
    res = otherNumbers.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' + lastThree;
  }
  return '₹' + res + (parts.length > 1 ? '.' + parts[1] : '');
}
