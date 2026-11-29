import { Type, type Schema } from "@google/genai";

// ============================================================================
// 1. Multimodal Document & Visual Signature Pre-Screening
// ============================================================================

export interface SignatureCheckResult {
  signaturesDetected: boolean;
  detectedSignatories: string[];
  missingSignatureLines: string[];
  visualNotes: string;
}

export interface ChecklistEvaluationItem {
  requirement: string;
  met: boolean;
  evidence: string;
}

export interface ExecutiveEventSummary {
  headline: string;
  overview: string;
  keyHighlights: string[];
}

export interface FormComplianceSummary {
  apfDetected: boolean;
  apfFormVersion: string;
  requisitionFormDetected: boolean;
  requisitionFormRequired: boolean;
  requisitionType: "PAYMENT" | "PURCHASE" | "BOTH" | "NONE";
  budgetRequested: boolean;
  detectedBudgetTotal: number;
  requiresDeptHeadBudgetReview: boolean;
  detectedActivityNature: string;
  conditionalFormsTriggered: string[];
}

export interface PreScreenResult {
  auditStatus: "COMPLETE" | "DEFECTIVE";
  verdictMessage: string;
  eventSummary: ExecutiveEventSummary;
  overallStatus: "PASSED" | "NEEDS_REVISION" | "FLAGGED";
  completenessScore: number;
  formCompliance: FormComplianceSummary;
  missingFiles: string[];
  missingFields: string[];
  signatureCheck: SignatureCheckResult;
  checklistEvaluation: ChecklistEvaluationItem[];
  inconsistencies: string[];
  reviewerSummary: string;
}

export const preScreenResponseSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    auditStatus: {
      type: Type.STRING,
      enum: ["COMPLETE", "DEFECTIVE"],
      description:
        "COMPLETE ONLY when the mandatory APC Activity Proposal Form (APF — SAO-TEMP1) is attached, all required pre-submission APF fields and signatures (Prepared by & Verified by) are present, any conditional forms triggered by APF statements (such as Requisition Form for budgets/purchases or Waivers for off-campus/MPH1) are present and complete, and zero inconsistencies exist. Otherwise DEFECTIVE.",
    },
    verdictMessage: {
      type: Type.STRING,
      description:
        "Clear, concise 1-sentence readiness verdict for the Admin Coordinator summarizing APF/RF compliance and whether Department Head budget review or Facilitator revisions are needed.",
    },
    eventSummary: {
      type: Type.OBJECT,
      properties: {
        headline: {
          type: Type.STRING,
          description:
            "Short Jira-style 1-line executive headline capturing what the event is and who is organizing it.",
        },
        overview: {
          type: Type.STRING,
          description:
            "Clear 2-3 sentence Jira-style executive summary synthesizing both the submitted proposal details and the contents of the APF (and Requisition Form / conditional attachments if present).",
        },
        keyHighlights: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description:
            "3 to 6 crisp, scannable bullet points extracted from the APF and attached files covering Nature of Activity, objectives, program schedule, venue/audience, logistical needs, and budget/requisition highlights.",
        },
      },
      required: ["headline", "overview", "keyHighlights"],
    },
    overallStatus: {
      type: Type.STRING,
      enum: ["PASSED", "NEEDS_REVISION", "FLAGGED"],
      description:
        "PASSED if auditStatus is COMPLETE; NEEDS_REVISION for fixable missing APF/RF fields, missing pre-submission signatures, missing conditional forms, or metadata mismatches; FLAGGED for missing APF, completely unsigned/blank forms, or unrelated documents.",
    },
    completenessScore: {
      type: Type.INTEGER,
      description: "Overall compliance and completeness score from 0 to 100.",
    },
    formCompliance: {
      type: Type.OBJECT,
      properties: {
        apfDetected: {
          type: Type.BOOLEAN,
          description:
            "True if the official Activity Proposal Form (APF / SAO-TEMP1) is visually present in the uploaded documents.",
        },
        apfFormVersion: {
          type: Type.STRING,
          description:
            "Detected APF template identifier/version (e.g., 'SAO-TEMP1 V3.0, August 2024', 'APF (Version Unspecified)', or 'Not Detected').",
        },
        requisitionFormDetected: {
          type: Type.BOOLEAN,
          description:
            "True if an official Requisition Form (RF — merged inside the APF PDF or uploaded separately) is visually present in the attachments.",
        },
        requisitionFormRequired: {
          type: Type.BOOLEAN,
          description:
            "True ONLY if the APF BUDGET DETAILS lists costs > 0, APF statements mention payments/purchases/funding/reimbursements, or submitted proposal budget > 0. False for zero-budget events.",
        },
        requisitionType: {
          type: Type.STRING,
          enum: ["PAYMENT", "PURCHASE", "BOTH", "NONE"],
          description:
            "Checked transaction type on the Requisition Form ([ ] PAYMENT / [ ] PURCHASE), or 'NONE' if no RF is present or neither box is checked.",
        },
        budgetRequested: {
          type: Type.BOOLEAN,
          description:
            "True if the APF BUDGET DETAILS, Requisition Form, or submitted metadata requests any funding/cost greater than 0 PHP. False for zero-budget / no-cost events.",
        },
        detectedBudgetTotal: {
          type: Type.NUMBER,
          description:
            "Numeric PHP total extracted from the APF BUDGET DETAILS TOTAL or Requisition Form TOTAL (0 when no budget/cost is requested).",
        },
        requiresDeptHeadBudgetReview: {
          type: Type.BOOLEAN,
          description:
            "True whenever budgetRequested is true OR requisitionFormDetected is true OR requisitionFormRequired is true OR detectedBudgetTotal > 0. False for zero-budget events with no Requisition Form.",
        },
        detectedActivityNature: {
          type: Type.STRING,
          description:
            "Concise summary of the checked Nature of Activity location (In-campus / Off-campus) and category checkbox(es) from the APF (e.g., 'In-campus — Seminar/Webinar/Symposium/Forum').",
        },
        conditionalFormsTriggered: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description:
            "List of conditional/as-needed supporting forms triggered by statements or selections in the APF (e.g., 'Requisition Form (RF) — Budget/Purchases Declared', 'Participant Liability Waivers — Off-campus / MPH1 Activity', 'Equipment/Facility Borrowing Form — Logistical Needs Requested', 'External Co-Organization / Guest Clearance'). Empty array [] if none are triggered.",
        },
      },
      required: [
        "apfDetected",
        "apfFormVersion",
        "requisitionFormDetected",
        "requisitionFormRequired",
        "requisitionType",
        "budgetRequested",
        "detectedBudgetTotal",
        "requiresDeptHeadBudgetReview",
        "detectedActivityNature",
        "conditionalFormsTriggered",
      ],
    },
    missingFiles: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description:
        "List of missing mandatory or APF-triggered conditional documents (e.g., 'Signed Activity Proposal Form (APF — SAO-TEMP1)', 'Requisition Form (RF) — required for declared budget/purchases', 'Participant Liability Waivers — required for off-campus / MPH1 venue'). Empty array [] if all required files are attached.",
    },
    missingFields: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description:
        "List of required APF (SAO-TEMP1) or applicable Requisition Form (RF) sections/fields that are blank, incomplete, or still contain unreplaced template placeholders (e.g., 'APF Lead Organization Mobile No. / E-mail Add', 'APF Nature of Activity checkboxes', 'APF Comprehensive Program Design', 'RF Charge to (Department/Unit)', 'RF PAYMENT/PURCHASE checkbox'). Empty array [] if all required fields are properly filled.",
    },
    signatureCheck: {
      type: Type.OBJECT,
      properties: {
        signaturesDetected: {
          type: Type.BOOLEAN,
          description:
            "Whether at least one required pre-submission handwritten/digital signature or official stamp is visually detected.",
        },
        detectedSignatories: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description:
            "List of visually detected signatories and their roles/form slots (e.g., 'APF Prepared by — Officer In Charge (Juan Dela Cruz)', 'APF Verified by — Org Adviser (Prof. Santos)', 'RF Requested by — Requestor', 'RF Verified by — Org Adviser').",
        },
        missingSignatureLines: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description:
            "List of REQUIRED pre-submission signature/date blocks that appear blank, unsigned, undated, or still show template placeholders: APF 'Prepared by' + Date, APF 'Verified by (Org Adviser)' + Date, and (ONLY when RF is present) RF 'Requested by' + Date and RF 'Verified by (Org Adviser)' + Date. NEVER include post-submission institutional slots (APF 'Endorsed by', RF 'Funding Assured by', RF 'Approved by').",
        },
        visualNotes: {
          type: Type.STRING,
          description:
            "Concise visual notes on scan legibility, checkbox markings, stamp/signature clarity, cropping, or visual anomalies.",
        },
      },
      required: [
        "signaturesDetected",
        "detectedSignatories",
        "missingSignatureLines",
        "visualNotes",
      ],
    },
    checklistEvaluation: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          requirement: {
            type: Type.STRING,
            description:
              "APC institutional requirement evaluated (e.g., 'APF (SAO-TEMP1) Activity Details & Contacts', 'APF Nature of Activity & Objectives', 'APF Comprehensive Program Design', 'APF Pre-Submission Signatures (Prepared & Verified)', 'Budget Details & Conditional Requisition Form (RF)', 'Conditional Logistical / Waiver / External Clearance Forms').",
          },
          met: {
            type: Type.BOOLEAN,
            description:
              "Whether the requirement is satisfied (or not applicable when a conditional form is not triggered by the APF).",
          },
          evidence: {
            type: Type.STRING,
            description: "Brief factual evidence cited from the APF/RF document(s).",
          },
        },
        required: ["requirement", "met", "evidence"],
      },
      description: "Evaluation of APC APF (SAO-TEMP1) and conditional form checklist items.",
    },
    inconsistencies: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description:
        "List of discrepancies between submitted proposal form metadata (title, eventDate, startTime/endTime, venue, organization, budget, expectedAttendees) and the APF/RF contents, OR arithmetic/total mismatches between APF BUDGET DETAILS and Requisition Form TOTAL. Empty array [] if completely consistent.",
    },
    reviewerSummary: {
      type: Type.STRING,
      description: "Concise 2-3 sentence summary for Admin Coordinators and Department Heads.",
    },
  },
  required: [
    "auditStatus",
    "verdictMessage",
    "eventSummary",
    "overallStatus",
    "completenessScore",
    "formCompliance",
    "missingFiles",
    "missingFields",
    "signatureCheck",
    "checklistEvaluation",
    "inconsistencies",
    "reviewerSummary",
  ],
};

// ============================================================================
// 2. Dynamic Priority Queue Triage
// ============================================================================

export interface TriageResult {
  priorityTier: "P1" | "P2" | "P3";
  complexityScore: number;
  riskFlags: string[];
  rationale: string;
}

export const triageResponseSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    priorityTier: {
      type: Type.STRING,
      enum: ["P1", "P2", "P3"],
      description:
        "P1 for Urgent / High-Complexity proposals requiring immediate review; P2 for Standard priority; P3 for Advance / Low-Risk proposals.",
    },
    complexityScore: {
      type: Type.INTEGER,
      description: "Logistical and governance complexity score from 1 (low) to 10 (very high).",
    },
    riskFlags: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "Specific logistical, safety, budget, external guest, or lead-time risks identified.",
    },
    rationale: {
      type: Type.STRING,
      description: "Brief 1-2 sentence explanation justifying the assigned priority tier.",
    },
  },
  required: ["priorityTier", "complexityScore", "riskFlags", "rationale"],
};

export interface BatchTriageItem extends TriageResult {
  eventId: number;
}

export const batchTriageResponseSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    results: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          eventId: {
            type: Type.INTEGER,
            description: "The event_id matching the input proposal.",
          },
          priorityTier: {
            type: Type.STRING,
            enum: ["P1", "P2", "P3"],
          },
          complexityScore: {
            type: Type.INTEGER,
          },
          riskFlags: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          rationale: {
            type: Type.STRING,
          },
        },
        required: ["eventId", "priorityTier", "complexityScore", "riskFlags", "rationale"],
      },
    },
  },
  required: ["results"],
};

// ============================================================================
// 3. AI-Assisted Post-Event Survey Generator
// ============================================================================

export type GeneratedQuestionType = "rating_1_to_5" | "multiple_choice" | "open_text";

export interface GeneratedSurveyQuestion {
  id: string;
  text: string;
  type: GeneratedQuestionType;
  required: boolean;
  options: string[];
}

export interface GeneratedSurveyResult {
  surveyTitle: string;
  description: string;
  questions: GeneratedSurveyQuestion[];
}

export const surveyGeneratorResponseSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    surveyTitle: {
      type: Type.STRING,
      description: "Concise, formal post-event evaluation survey title.",
    },
    description: {
      type: Type.STRING,
      description: "Brief 1-2 sentence instruction/introduction shown to student respondents.",
    },
    questions: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: {
            type: Type.STRING,
            description: "Unique short question identifier (e.g. 'q1', 'q2').",
          },
          text: {
            type: Type.STRING,
            description: "Clear evaluation question tailored to the event's objectives and category.",
          },
          type: {
            type: Type.STRING,
            enum: ["rating_1_to_5", "multiple_choice", "open_text"],
          },
          required: {
            type: Type.BOOLEAN,
          },
          options: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description:
              "Answer choices for multiple_choice questions (3-5 concise options). Empty array for rating_1_to_5 and open_text.",
          },
        },
        required: ["id", "text", "type", "required", "options"],
      },
      description: "5 to 8 balanced post-event evaluation questions mixing ratings, multiple choice, and open-ended feedback.",
    },
  },
  required: ["surveyTitle", "description", "questions"],
};

// ============================================================================
// 4. Post-Event Survey Sentiment & Diagnostics Synthesis
// ============================================================================

export interface SurveyDiagnosticsResult {
  overallSentiment: "Positive" | "Mixed" | "Negative";
  sentimentScore: number;
  keyStrengths: string[];
  areasForImprovement: string[];
  actionableRecommendations: string[];
  executiveSummary: string;
}

export const surveyDiagnosticsResponseSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    overallSentiment: {
      type: Type.STRING,
      enum: ["Positive", "Mixed", "Negative"],
    },
    sentimentScore: {
      type: Type.INTEGER,
      description: "Aggregate attendee sentiment score from 0 (very negative) to 100 (very positive).",
    },
    keyStrengths: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "3-5 concise bullet points highlighting the strongest aspects praised by attendees.",
    },
    areasForImprovement: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "2-5 concise bullet points identifying pain points, logistics issues, or content gaps.",
    },
    actionableRecommendations: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "3-5 concrete, practical recommendations for the organizing committee and SAO/Department Head.",
    },
    executiveSummary: {
      type: Type.STRING,
      description: "Concise, formal 3-4 sentence executive diagnostic paragraph suitable for institutional governance reports.",
    },
  },
  required: [
    "overallSentiment",
    "sentimentScore",
    "keyStrengths",
    "areasForImprovement",
    "actionableRecommendations",
    "executiveSummary",
  ],
};

// ============================================================================
// 5. Multimodal Institutional Event Email Digest Synthesizer
// ============================================================================

export interface FormattedEventEmailDigest {
  emailSubject: string;
  htmlBody: string;
  plainTextFallback: string;
}

export const emailDigestResponseSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    emailSubject: {
      type: Type.STRING,
      description:
        "Concise, clear, formal institutional email subject line announcing the approved campus event (under 110 characters, e.g. '[Official Event Announcement] Annual Tech Symposium — Dec 10, 2026').",
    },
    htmlBody: {
      type: Type.STRING,
      description:
        "Complete, self-contained, mobile-friendly HTML email body using inline CSS only (no external stylesheets, no scripts). Must feature clean institutional navy (#1C2D63 / #24408E) and white styling, full approved event details (title, organizer, date, schedule/time, venue, summary/highlights), a prominent Registration CTA button + raw fallback URL (if a registration link was provided), a prominent Post-Event Evaluation Survey CTA button + raw fallback URL, and an Institutional Authenticity Footer showing the official approval status and exact SHA-256 verification hash.",
    },
    plainTextFallback: {
      type: Type.STRING,
      description:
        "Clean plain-text version of the institutional event announcement containing all approved event details, the exact Registration URL (if provided), the exact Post-Event Survey URL, and the official approval status with the exact SHA-256 Verification Hash.",
    },
  },
  required: ["emailSubject", "htmlBody", "plainTextFallback"],
};

