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

export class ResendEmailProvider implements EmailProvider {
  async sendEmail(input: EmailSendInput): Promise<EmailSendResult> {
    const apiKey = process.env.RESEND_API_KEY ?? process.env.EMAIL_API_KEY;
    const from = input.from ?? process.env.CLAIMPILOT_EMAIL_FROM;

    if (!apiKey) {
      throw new Error("RESEND_API_KEY is required when CLAIMPILOT_EMAIL_PROVIDER is resend.");
    }

    if (!from) {
      throw new Error("CLAIMPILOT_EMAIL_FROM is required to send email.");
    }

    if (!input.to) {
      throw new Error("A recipient email is required before ClaimPilot can send a claim email.");
    }

    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        from,
        to: [input.to],
        subject: input.subject,
        text: input.text,
        html: input.html
      })
    });

    const body = (await response.json().catch(() => null)) as { id?: string; message?: string; error?: string } | null;

    if (!response.ok || !body?.id) {
      throw new Error(body?.message ?? body?.error ?? "Resend could not send the email.");
    }

    return {
      provider: "resend",
      status: "sent",
      messageId: body.id,
      detail: `Email sent to ${input.to} after user approval.`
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
  const provider = process.env.CLAIMPILOT_EMAIL_PROVIDER ?? "mock";

  if (provider === "mock") {
    return new MockEmailProvider();
  }

  if (provider === "resend") {
    return new ResendEmailProvider();
  }

  return new ProductionEmailProviderPlaceholder();
}
