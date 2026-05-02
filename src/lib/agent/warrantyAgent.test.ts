import { describe, expect, it } from "vitest";
import {
  chooseNextAction,
  detectMissingDocuments,
  estimateWarrantyEligibility,
  runWarrantyAgent
} from "./warrantyAgent";
import type { AgentClaimInput } from "./types";

const baseClaim: AgentClaimInput = {
  productName: "Test phone",
  brand: "Acme",
  category: "Phone",
  purchaseDate: new Date("2026-01-01"),
  warrantyDurationMonths: 12,
  invoiceNumber: "INV-1",
  issueDescription: "The display flickers during normal use and needs warranty support.",
  preferredResolution: "repair",
  sellerPlatform: "Online Store",
  documents: ["INVOICE"],
  today: new Date("2026-05-01")
};

describe("warrantyAgent", () => {
  it("calculates likely valid warranty eligibility", () => {
    const result = estimateWarrantyEligibility(baseClaim);

    expect(result.status).toBe("LIKELY_VALID");
    expect(result.daysRemaining).toBeGreaterThan(0);
  });

  it("detects expired warranty eligibility", () => {
    const result = estimateWarrantyEligibility({
      ...baseClaim,
      purchaseDate: new Date("2024-01-01"),
      warrantyDurationMonths: 12
    });

    expect(result.status).toBe("LIKELY_EXPIRED");
  });

  it("detects missing documents", () => {
    const result = detectMissingDocuments({
      ...baseClaim,
      invoiceNumber: null,
      documents: []
    });

    expect(result.map((item) => item.kind)).toContain("INVOICE");
    expect(result.map((item) => item.kind)).toContain("PRODUCT_PHOTO");
  });

  it("generates next action for ready claims", () => {
    const result = chooseNextAction("READY_TO_SEND", baseClaim);

    expect(result.type).toBe("PREPARE_EMAIL");
  });

  it("produces calm professional draft bundle", () => {
    const result = runWarrantyAgent(baseClaim);

    expect(result.drafts.customerSupportEmail).toContain("Dear Acme Support Team");
    expect(result.drafts.escalationEmail).toContain("does not guarantee");
  });
});
