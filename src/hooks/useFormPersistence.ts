/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from "react";
import { FormState, LoanType } from "../types";
import { decryptData } from "../utils/encryption";

interface SavedDraftMeta {
  version: string;
  timestamp: string;
  step: number;
  loanType: LoanType;
}

export function useFormPersistence(
  onRestore: (savedState: FormState, step: number) => void,
  onPurge: () => void
) {
  const [activeDraft, setActiveDraft] = useState<{
    meta: SavedDraftMeta;
    encryptedData: string;
  } | null>(null);

  const [showPrompt, setShowPrompt] = useState(false);

  useEffect(() => {
    // 1. Scan across the three distinct loan products for valid drafts in LocalStorage
    const products: LoanType[] = ["Personal", "Home", "Business"];
    let latestDraftMeta: SavedDraftMeta | null = null;
    let latestDraftPayload = "";

    for (const prod of products) {
      const metaStr = localStorage.getItem(`lendswift_draft_${prod}_meta`);
      const payload = localStorage.getItem(`lendswift_draft_${prod}`);

      if (metaStr && payload) {
        try {
          const parsedMeta = JSON.parse(metaStr) as SavedDraftMeta;
          
          // Check TTL: 72 hours Time-To-Live = 259,200,000 milliseconds (Page 5/Section A1.5)
          const timeElapsed = Date.now() - new Date(parsedMeta.timestamp).getTime();
          const TTL_72_HOURS_MS = 259200000;

          if (timeElapsed > TTL_72_HOURS_MS) {
            // Delete expired draft to satisfy data minimisation rules
            localStorage.removeItem(`lendswift_draft_${prod}`);
            localStorage.removeItem(`lendswift_draft_${prod}_meta`);
          } else {
            // Found active draft, select the most recent one if multiple files exist
            if (!latestDraftMeta || new Date(parsedMeta.timestamp) > new Date(latestDraftMeta.timestamp)) {
              latestDraftMeta = parsedMeta;
              latestDraftPayload = payload;
            }
          }
        } catch (e) {
          console.error("Failed to parse draft metadata:", e);
        }
      }
    }

    if (latestDraftMeta && latestDraftPayload) {
      setActiveDraft({
        meta: latestDraftMeta,
        encryptedData: latestDraftPayload
      });
      setShowPrompt(true);
    }
  }, []);

  const handleResume = async () => {
    if (!activeDraft) return;

    try {
      const decryptedJson = await decryptData(activeDraft.encryptedData);
      const parsedState = JSON.parse(decryptedJson) as FormState;

      // Restore form state and transition to saved step
      onRestore(parsedState, activeDraft.meta.step);
      setShowPrompt(false);
    } catch (e) {
      console.error("Restoration failed due to decryption/corruption:", e);
      alert("The saved application draft is corrupted or unreadable. Starting fresh.");
      handleStartFresh();
    }
  };

  const handleStartFresh = () => {
    if (activeDraft) {
      localStorage.removeItem(`lendswift_draft_${activeDraft.meta.loanType}`);
      localStorage.removeItem(`lendswift_draft_${activeDraft.meta.loanType}_meta`);
    }
    onPurge();
    setShowPrompt(false);
    setActiveDraft(null);
  };

  return {
    showPrompt,
    draftMeta: activeDraft?.meta || null,
    handleResume,
    handleStartFresh,
    closePrompt: () => setShowPrompt(false)
  };
}
