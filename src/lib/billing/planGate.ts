export type PlanTier = "FREE" | "PREMIUM" | "PRO";

export type PlanContext = {
  tier: PlanTier | string;
  claimCount: number;
};

export type GateResult = {
  allowed: boolean;
  reason?: string;
  upgradeLabel?: string;
};

const FREE_CLAIM_LIMIT = 2;

export function canCreateClaim(plan: PlanContext): GateResult {
  if (plan.tier !== "FREE") {
    return { allowed: true };
  }

  if (plan.claimCount < FREE_CLAIM_LIMIT) {
    return { allowed: true };
  }

  return {
    allowed: false,
    reason: "Free users can create up to 2 warranty claims.",
    upgradeLabel: "Upgrade for unlimited claims"
  };
}

export function canUseAgentMode(tier: PlanTier | string): GateResult {
  if (tier === "PREMIUM" || tier === "PRO") {
    return { allowed: true };
  }

  return {
    allowed: false,
    reason: "Agent Mode is available on Premium and Pro plans.",
    upgradeLabel: "Upgrade to activate Agent Mode"
  };
}

export function canGeneratePremiumDrafts(tier: PlanTier | string): GateResult {
  if (tier === "PREMIUM" || tier === "PRO") {
    return { allowed: true };
  }

  return {
    allowed: false,
    reason: "Follow-up and escalation drafts are Premium features.",
    upgradeLabel: "Upgrade for escalation pack"
  };
}

export function canExportClaimPack(tier: PlanTier | string): GateResult {
  if (tier === "PREMIUM" || tier === "PRO") {
    return { allowed: true };
  }

  return {
    allowed: false,
    reason: "Claim pack export is available on Premium and Pro.",
    upgradeLabel: "Upgrade to export"
  };
}

export function isPremiumLike(tier: PlanTier | string) {
  return tier === "PREMIUM" || tier === "PRO";
}
