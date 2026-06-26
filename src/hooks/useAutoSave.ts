/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef, useState } from "react";
import { FormState, LoanType } from "../types";
import { encryptData } from "../utils/encryption";

interface AutoSaveProps {
  formState: FormState;
  loanType: LoanType;
  currentStep: number;
  interval?: number; // Defaults to 30,000ms (30 seconds)
  onSaveSuccess?: (timestamp: string) => void;
}

export function useAutoSave({
  formState,
  loanType,
  currentStep,
  interval = 30000,
  onSaveSuccess
}: AutoSaveProps) {
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Keep latest state references to prevent premature timer resets
  const stateRef = useRef({ formState, loanType, currentStep });
  useEffect(() => {
    stateRef.current = { formState, loanType, currentStep };
  }, [formState, loanType, currentStep]);

  useEffect(() => {
    // Reset timer on change to debounce and prevent multiple simultaneous triggers
    if (timerRef.current) {
      clearInterval(timerRef.current);
    }

    const performSave = async () => {
      const { formState: currentForm, loanType: currentType, currentStep: currentStepNum } = stateRef.current;
      
      try {
        const json = JSON.stringify(currentForm);
        const encrypted = await encryptData(json);
        const isoString = new Date().toISOString();

        // 1. Write the encrypted draft string to localStorage
        localStorage.setItem(`lendswift_draft_${currentType}`, encrypted);

        // 2. Store metadata alongside as specified in Section C3.4
        const metadata = {
          version: "1.0",
          timestamp: isoString,
          step: currentStepNum,
          loanType: currentType
        };
        localStorage.setItem(`lendswift_draft_${currentType}_meta`, JSON.stringify(metadata));

        // 3. Callback to update toast UI with formatted short time
        const shortTime = new Date().toLocaleTimeString("en-IN", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit"
        });
        
        onSaveSuccess?.(shortTime);
      } catch (error) {
        console.error("LendSwift automatic auto-save error:", error);
      }
    };

    // Establish periodic save trigger
    timerRef.current = setInterval(performSave, interval);

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [interval, onSaveSuccess]);
}
