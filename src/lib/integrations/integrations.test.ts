import { describe, expect, it } from "vitest";
import {
  MockDocumentExtractionProvider,
  MockEmailProvider,
  MockNotificationProvider,
  MockSubscriptionProvider
} from "./index";

describe("integration mock providers", () => {
  it("keeps email sending mocked by default", async () => {
    const result = await new MockEmailProvider().sendEmail({
      subject: "Warranty claim",
      text: "Prepared claim email"
    });

    expect(result.status).toBe("mock_sent");
    expect(result.detail).toContain("No real email was sent");
  });

  it("returns empty OCR extraction in local mock mode", async () => {
    const result = await new MockDocumentExtractionProvider().extractDocument({
      claimId: "claim-1",
      documentType: "INVOICE",
      fileName: "invoice.pdf",
      fileUrl: "/uploads/invoice.pdf",
      mimeType: "application/pdf"
    });

    expect(result.provider).toBe("mock");
    expect(result.fields).toEqual({});
  });

  it("simulates subscription changes without payment collection", async () => {
    const result = await new MockSubscriptionProvider().changePlan({
      userId: "user-1",
      email: "user@example.com",
      currentTier: "FREE",
      targetTier: "PREMIUM"
    });

    expect(result.status).toBe("mock_active");
  });

  it("simulates reminder scheduling", async () => {
    const result = await new MockNotificationProvider().scheduleReminder({
      userId: "user-1",
      claimId: "claim-1",
      title: "Follow up",
      dueAt: new Date("2026-05-04T10:00:00.000Z"),
      channels: ["email"]
    });

    expect(result.status).toBe("mock_scheduled");
  });
});
