import type {
  AgentClaimInput,
  AgentRecommendation,
  ClaimStatus,
  DocumentKind,
  FollowUpPlan,
  MissingDocument,
  PreferredResolution,
  RiskFlag,
  WarrantyAgentOutput,
  WarrantyEligibility
} from "./types";

const DAY_MS = 24 * 60 * 60 * 1000;

export function addMonths(date: Date, months: number) {
  const next = new Date(date);
  next.setMonth(next.getMonth() + months);
  return next;
}

export function daysBetween(from: Date, to: Date) {
  const start = Date.UTC(from.getFullYear(), from.getMonth(), from.getDate());
  const end = Date.UTC(to.getFullYear(), to.getMonth(), to.getDate());
  return Math.ceil((end - start) / DAY_MS);
}

export function estimateWarrantyEligibility(input: AgentClaimInput): WarrantyEligibility {
  if (!input.warrantyDurationMonths || input.warrantyDurationMonths <= 0) {
    return {
      status: "UNKNOWN",
      label: "Warranty duration needed",
      detail:
        "The purchase date is available, but the warranty duration is missing. Ask the brand or seller to confirm standard warranty coverage for this product."
    };
  }

  const today = input.today ?? new Date();
  const expiryDate = addMonths(input.purchaseDate, input.warrantyDurationMonths);
  const daysRemaining = daysBetween(today, expiryDate);

  if (daysRemaining >= 0) {
    return {
      status: "LIKELY_VALID",
      label: daysRemaining <= 30 ? "Likely valid, act quickly" : "Likely under warranty",
      detail: `Based on the purchase date and ${input.warrantyDurationMonths}-month warranty, coverage appears active until ${formatDate(expiryDate)}.`,
      expiryDate,
      daysRemaining
    };
  }

  return {
    status: "LIKELY_EXPIRED",
    label: "Warranty may have expired",
    detail: `Based on the purchase date and ${input.warrantyDurationMonths}-month warranty, coverage appears to have ended on ${formatDate(expiryDate)}. You can still request goodwill support if the defect was reported earlier or there was a service delay.`,
    expiryDate,
    daysRemaining
  };
}

export function detectMissingDocuments(input: AgentClaimInput): MissingDocument[] {
  const documents = new Set(input.documents ?? []);
  const missing: MissingDocument[] = [];

  if (!documents.has("INVOICE") && !input.invoiceNumber) {
    missing.push({
      kind: "INVOICE",
      label: "Invoice or order proof",
      reason: "Brands usually require purchase proof before approving warranty service.",
      severity: "required"
    });
  }

  if (!documents.has("WARRANTY_CARD") && !input.warrantyDurationMonths) {
    missing.push({
      kind: "WARRANTY_CARD",
      label: "Warranty card or policy terms",
      reason: "This helps confirm warranty duration, exclusions, and service obligations.",
      severity: "recommended"
    });
  }

  if (!documents.has("PRODUCT_PHOTO")) {
    missing.push({
      kind: "PRODUCT_PHOTO",
      label: "Product photo or serial label",
      reason: "A clear photo supports model, condition, and defect evidence.",
      severity: "recommended"
    });
  }

  if (input.serviceCenterResponse && !documents.has("SERVICE_MESSAGE")) {
    missing.push({
      kind: "SERVICE_MESSAGE",
      label: "Service-center message or job sheet",
      reason: "Attach the written rejection, delay note, estimate, or service ticket.",
      severity: "recommended"
    });
  }

  return missing;
}

export function detectRiskFlags(
  input: AgentClaimInput,
  eligibility = estimateWarrantyEligibility(input)
): RiskFlag[] {
  const text = `${input.issueDescription} ${input.serviceCenterResponse ?? ""}`.toLowerCase();
  const risks: RiskFlag[] = [];

  if (eligibility.status === "LIKELY_EXPIRED") {
    risks.push({
      label: "Warranty timing risk",
      detail: "The estimated warranty end date has passed. Focus the request on prior reporting, service delay, or goodwill support.",
      severity: "medium"
    });
  }

  if (!input.invoiceNumber && !(input.documents ?? []).includes("INVOICE")) {
    risks.push({
      label: "Purchase proof missing",
      detail: "Missing invoice details can slow the claim or lead to rejection.",
      severity: "high"
    });
  }

  if (/(physical damage|water|liquid|accidental|misuse|tamper|unauthori[sz]ed)/i.test(text)) {
    risks.push({
      label: "Possible exclusion language",
      detail: "The issue text mentions terms brands often use for exclusions. Keep the claim factual and ask for written diagnosis evidence.",
      severity: "high"
    });
  }

  if (/(delay|pending|no response|ignored|not responding|waiting|escalat)/i.test(text)) {
    risks.push({
      label: "Service delay",
      detail: "The brand or service center may already be outside a reasonable response window. Preserve dates and written communication.",
      severity: "medium"
    });
  }

  if (/(paid repair|charge|quote|estimate|cost|bill)/i.test(text)) {
    risks.push({
      label: "Paid repair dispute",
      detail: "Ask the brand to explain why the repair is chargeable despite warranty coverage.",
      severity: "medium"
    });
  }

  return risks;
}

export function chooseNextAction(
  status: ClaimStatus = "DRAFT",
  input: AgentClaimInput,
  eligibility = estimateWarrantyEligibility(input)
): AgentRecommendation {
  const today = input.today ?? new Date();

  if (status === "READY_TO_SEND" || status === "ANALYZING" || status === "DRAFT") {
    return {
      type: "PREPARE_EMAIL",
      title: "Approve the warranty claim email",
      description:
        "ClaimPilot has prepared a calm support email. Review it, attach available documents, and approve the mock send when ready.",
      dueAt: today
    };
  }

  if (status === "SENT_TO_BRAND" || status === "WAITING_FOR_RESPONSE") {
    return {
      type: "WAIT",
      title: "Wait for brand response",
      description:
        "Track the response window. If the brand does not reply, prepare a follow-up with the same case number and attachment list.",
      dueAt: addDays(today, 3)
    };
  }

  if (status === "FOLLOW_UP_DUE") {
    return {
      type: "FOLLOW_UP",
      title: "Send follow-up",
      description:
        "The response window has passed. Send a concise follow-up requesting a written update and expected resolution date.",
      dueAt: today
    };
  }

  if (status === "ESCALATED") {
    return {
      type: "ESCALATE",
      title: "Track escalation docket",
      description:
        "Use the escalation pack to file or track the consumer grievance. Keep all brand replies and service records in the timeline.",
      dueAt: addDays(today, 7)
    };
  }

  return {
    type: "CLOSE",
    title: eligibility.status === "LIKELY_VALID" ? "Close after resolution" : "Archive claim",
    description: "No immediate agent action is pending.",
    dueAt: undefined
  };
}

export function createFollowUpSchedule(input: AgentClaimInput): FollowUpPlan[] {
  const start = input.today ?? new Date();

  return [
    {
      title: "First follow-up if no acknowledgement",
      dueAt: addDays(start, 3)
    },
    {
      title: "Second follow-up with firm resolution request",
      dueAt: addDays(start, 7)
    },
    {
      title: "Prepare escalation pack if unresolved",
      dueAt: addDays(start, 14)
    }
  ];
}

export function runWarrantyAgent(input: AgentClaimInput): WarrantyAgentOutput {
  const eligibility = estimateWarrantyEligibility(input);
  const missingDocuments = detectMissingDocuments(input);
  const riskFlags = detectRiskFlags(input, eligibility);
  const nextAction = chooseNextAction(input.status ?? "DRAFT", input, eligibility);
  const reminders = createFollowUpSchedule(input);

  return {
    eligibility,
    missingDocuments,
    riskFlags,
    nextAction,
    reminders,
    drafts: {
      warrantyAnalysis: generateWarrantyAnalysis(input, eligibility, missingDocuments, riskFlags),
      customerSupportEmail: generateCustomerSupportEmail(input, eligibility, missingDocuments),
      whatsappMessage: generateWhatsappMessage(input, eligibility),
      followUpEmail: generateFollowUpEmail(input),
      escalationEmail: generateEscalationEmail(input)
    },
    timelineEvents: [
      {
        title: "Agent analyzed warranty claim",
        description: `${eligibility.label}. ${missingDocuments.length} document item${missingDocuments.length === 1 ? "" : "s"} need attention.`,
        type: "analysis"
      },
      {
        title: "Drafts prepared for review",
        description: "Support email, WhatsApp message, follow-up, and escalation drafts are ready. Nothing is sent without approval.",
        type: "draft"
      }
    ]
  };
}

function generateWarrantyAnalysis(
  input: AgentClaimInput,
  eligibility: WarrantyEligibility,
  missingDocuments: MissingDocument[],
  risks: RiskFlag[]
) {
  const missing = missingDocuments.length
    ? missingDocuments.map((doc) => `- ${doc.label}: ${doc.reason}`).join("\n")
    : "- No critical document gaps detected from the information provided.";
  const riskText = risks.length
    ? risks.map((risk) => `- ${risk.label}: ${risk.detail}`).join("\n")
    : "- No major risk flags detected. Keep the message factual and attach proof.";

  return `Warranty eligibility estimate

${eligibility.label}
${eligibility.detail}

Product: ${input.brand} ${input.productName}
Preferred resolution: ${resolutionLabel(input.preferredResolution)}

Missing document checklist
${missing}

Risk flags
${riskText}

Disclaimer: ClaimPilot helps prepare and organize warranty claim communication. It is not a law firm and does not guarantee outcomes.`;
}

function generateCustomerSupportEmail(
  input: AgentClaimInput,
  eligibility: WarrantyEligibility,
  missingDocuments: MissingDocument[]
) {
  return `Subject: Warranty claim request for ${input.brand} ${input.productName}

Dear ${input.brand} Support Team,

I am writing to request support for my ${input.productName}. I purchased the product on ${formatDate(input.purchaseDate)}${input.sellerPlatform ? ` from ${input.sellerPlatform}` : ""}${input.invoiceNumber ? ` under invoice/order number ${input.invoiceNumber}` : ""}.

Issue reported:
${input.issueDescription}

Requested resolution:
${resolutionLabel(input.preferredResolution)}

Warranty context:
${eligibility.detail}

${input.serviceCenterResponse ? `Service-center response so far:\n${input.serviceCenterResponse}\n\n` : ""}Documents available:
${documentLine(input.documents)}

${missingDocuments.length ? `Documents I am still arranging:\n${missingDocuments.map((doc) => `- ${doc.label}`).join("\n")}\n\n` : ""}Please register this as a warranty claim, confirm the case or ticket number, and share the expected timeline for inspection and resolution. If the claim is rejected or treated as chargeable, please provide the written reason and supporting diagnosis.

Regards,
Customer`;
}

function generateWhatsappMessage(input: AgentClaimInput, eligibility: WarrantyEligibility) {
  return `Hello ${input.brand} Support, I need warranty help for my ${input.productName}. Purchased on ${formatDate(input.purchaseDate)}${input.invoiceNumber ? `, invoice/order ${input.invoiceNumber}` : ""}. Issue: ${compact(input.issueDescription, 260)} Requested resolution: ${resolutionLabel(input.preferredResolution)}. ${eligibility.label}. Please register a claim and share ticket number plus resolution timeline.`;
}

function generateFollowUpEmail(input: AgentClaimInput) {
  return `Subject: Follow-up on warranty claim for ${input.brand} ${input.productName}

Dear ${input.brand} Support Team,

I am following up on my warranty claim for ${input.productName}${input.invoiceNumber ? `, invoice/order number ${input.invoiceNumber}` : ""}. I have already shared the issue details and supporting documents.

Please provide a written update with:
1. Current claim or service status
2. Expected inspection or repair date
3. Reason for any delay or chargeable estimate
4. Final resolution timeline

I would appreciate a response within the next two working days.

Regards,
Customer`;
}

function generateEscalationEmail(input: AgentClaimInput) {
  return `Subject: Escalation request: unresolved warranty claim for ${input.brand} ${input.productName}

Dear Grievance / Escalation Team,

I am escalating my unresolved warranty claim for ${input.productName}. The product was purchased on ${formatDate(input.purchaseDate)}${input.sellerPlatform ? ` from ${input.sellerPlatform}` : ""}${input.invoiceNumber ? ` under invoice/order number ${input.invoiceNumber}` : ""}.

Issue summary:
${input.issueDescription}

Service-center / company response so far:
${input.serviceCenterResponse || "No satisfactory written response has been provided yet."}

Requested resolution:
${resolutionLabel(input.preferredResolution)}

Please review this case, provide a written decision, and share the resolution timeline. If the claim is denied or converted to paid repair, please provide the exact warranty clause, diagnosis report, and reason for denial.

This message is a consumer communication record prepared by ClaimPilot. It is not legal advice and does not guarantee any specific outcome.

Regards,
Customer`;
}

function addDays(date: Date, days: number) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function documentLine(documents: DocumentKind[] = []) {
  if (!documents.length) {
    return "- No files attached yet";
  }

  return documents
    .map((doc) => {
      const labels: Record<DocumentKind, string> = {
        INVOICE: "Invoice/order proof",
        WARRANTY_CARD: "Warranty card or policy terms",
        PRODUCT_PHOTO: "Product photo",
        SERVICE_MESSAGE: "Service-center message or job sheet",
        OTHER: "Additional supporting document"
      };
      return `- ${labels[doc]}`;
    })
    .join("\n");
}

function resolutionLabel(value: PreferredResolution | string) {
  const labels: Record<string, string> = {
    repair: "Free repair",
    replacement: "Replacement",
    refund: "Refund",
    service_visit: "Service visit",
    other: "Appropriate resolution"
  };

  return labels[value] ?? value;
}

function compact(value: string, maxLength: number) {
  return value.length > maxLength ? `${value.slice(0, maxLength - 3)}...` : value;
}

function formatDate(date: Date) {
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  }).format(date);
}
