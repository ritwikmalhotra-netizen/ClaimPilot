export type ClaimStatus =
  | "DRAFT"
  | "ANALYZING"
  | "READY_TO_SEND"
  | "SENT_TO_BRAND"
  | "WAITING_FOR_RESPONSE"
  | "FOLLOW_UP_DUE"
  | "ESCALATED"
  | "RESOLVED"
  | "CLOSED";

export type DocumentKind =
  | "INVOICE"
  | "WARRANTY_CARD"
  | "PRODUCT_PHOTO"
  | "SERVICE_MESSAGE"
  | "OTHER";

export type PreferredResolution =
  | "repair"
  | "replacement"
  | "refund"
  | "service_visit"
  | "other";

export type AgentClaimInput = {
  productName: string;
  brand: string;
  category: string;
  purchaseDate: Date;
  warrantyDurationMonths?: number | null;
  invoiceNumber?: string | null;
  issueDescription: string;
  preferredResolution: PreferredResolution | string;
  sellerPlatform?: string | null;
  serviceCenterResponse?: string | null;
  status?: ClaimStatus;
  documents?: DocumentKind[];
  today?: Date;
};

export type WarrantyEligibility = {
  status: "LIKELY_VALID" | "LIKELY_EXPIRED" | "UNKNOWN";
  label: string;
  detail: string;
  expiryDate?: Date;
  daysRemaining?: number;
};

export type MissingDocument = {
  kind: DocumentKind;
  label: string;
  reason: string;
  severity: "required" | "recommended";
};

export type RiskFlag = {
  label: string;
  detail: string;
  severity: "low" | "medium" | "high";
};

export type FollowUpPlan = {
  title: string;
  dueAt: Date;
};

export type DraftBundle = {
  warrantyAnalysis: string;
  customerSupportEmail: string;
  whatsappMessage: string;
  followUpEmail: string;
  escalationEmail: string;
};

export type AgentRecommendation = {
  type: "PREPARE_EMAIL" | "WAIT" | "FOLLOW_UP" | "ESCALATE" | "CLOSE";
  title: string;
  description: string;
  dueAt?: Date;
};

export type AgentTimelineEvent = {
  title: string;
  description: string;
  type: "analysis" | "draft" | "approval" | "follow_up" | "escalation";
};

export type WarrantyAgentOutput = {
  eligibility: WarrantyEligibility;
  missingDocuments: MissingDocument[];
  riskFlags: RiskFlag[];
  nextAction: AgentRecommendation;
  drafts: DraftBundle;
  reminders: FollowUpPlan[];
  timelineEvents: AgentTimelineEvent[];
};
