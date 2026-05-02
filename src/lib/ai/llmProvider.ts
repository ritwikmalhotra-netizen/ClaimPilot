import { runWarrantyAgent } from "@/lib/agent/warrantyAgent";
import type { AgentClaimInput } from "@/lib/agent/types";

export type LlmProvider = {
  generateWarrantyAnalysis(input: AgentClaimInput): Promise<string>;
  generateClaimEmail(input: AgentClaimInput): Promise<string>;
  generateFollowUp(input: AgentClaimInput): Promise<string>;
  generateEscalation(input: AgentClaimInput): Promise<string>;
};

export class MockLlmProvider implements LlmProvider {
  async generateWarrantyAnalysis(input: AgentClaimInput) {
    return runWarrantyAgent(input).drafts.warrantyAnalysis;
  }

  async generateClaimEmail(input: AgentClaimInput) {
    return runWarrantyAgent(input).drafts.customerSupportEmail;
  }

  async generateFollowUp(input: AgentClaimInput) {
    return runWarrantyAgent(input).drafts.followUpEmail;
  }

  async generateEscalation(input: AgentClaimInput) {
    return runWarrantyAgent(input).drafts.escalationEmail;
  }
}

export class OpenAiProviderPlaceholder implements LlmProvider {
  private fallback = new MockLlmProvider();

  async generateWarrantyAnalysis(input: AgentClaimInput) {
    return this.withFallback(input, "generateWarrantyAnalysis");
  }

  async generateClaimEmail(input: AgentClaimInput) {
    return this.withFallback(input, "generateClaimEmail");
  }

  async generateFollowUp(input: AgentClaimInput) {
    return this.withFallback(input, "generateFollowUp");
  }

  async generateEscalation(input: AgentClaimInput) {
    return this.withFallback(input, "generateEscalation");
  }

  private async withFallback(input: AgentClaimInput, method: keyof LlmProvider) {
    if (!process.env.OPENAI_API_KEY) {
      return this.fallback[method](input);
    }

    return [
      "OpenAI provider placeholder",
      "",
      "CLAIMPILOT_AI_PROVIDER=openai and OPENAI_API_KEY are detected, but the real model call is intentionally not wired in this MVP.",
      "The mock provider is still used so local development remains deterministic.",
      "",
      await this.fallback[method](input)
    ].join("\n");
  }
}

export function getLlmProvider(): LlmProvider {
  if (process.env.CLAIMPILOT_AI_PROVIDER === "openai" && process.env.OPENAI_API_KEY) {
    return new OpenAiProviderPlaceholder();
  }

  return new MockLlmProvider();
}
