export type EmailSendInput = {
  to?: string;
  from?: string;
  subject: string;
  text: string;
  html?: string;
  metadata?: Record<string, string>;
};

export type EmailSendResult = {
  provider: string;
  status: "mock_sent" | "queued" | "sent";
  messageId: string;
  detail: string;
};

export type EmailProvider = {
  sendEmail(input: EmailSendInput): Promise<EmailSendResult>;
};

export class MockEmailProvider implements EmailProvider {
  async sendEmail(input: EmailSendInput): Promise<EmailSendResult> {
    return {
      provider: "mock",
      status: "mock_sent",
      messageId: `mock-email-${Date.now()}`,
      detail: `Mock email prepared${input.to ? ` for ${input.to}` : ""}. No real email was sent.`
    };
  }
}

export class ProductionEmailProviderPlaceholder implements EmailProvider {
  async sendEmail(_input: EmailSendInput): Promise<EmailSendResult> {
    void _input;

    if (!process.env.EMAIL_API_KEY) {
      throw new Error("EMAIL_API_KEY is required when CLAIMPILOT_EMAIL_PROVIDER is not mock.");
    }

    throw new Error(
      "Production email provider is not implemented yet. Replace ProductionEmailProviderPlaceholder with Resend, SES, SendGrid, or another provider."
    );
  }
}

export function getEmailProvider(): EmailProvider {
  if ((process.env.CLAIMPILOT_EMAIL_PROVIDER ?? "mock") === "mock") {
    return new MockEmailProvider();
  }

  return new ProductionEmailProviderPlaceholder();
}
