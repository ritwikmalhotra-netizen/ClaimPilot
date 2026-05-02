import { describe, expect, it } from "vitest";
import { canCreateClaim, canExportClaimPack, canUseAgentMode } from "./planGate";

describe("planGate", () => {
  it("limits free users to two claims", () => {
    expect(canCreateClaim({ tier: "FREE", claimCount: 1 }).allowed).toBe(true);
    expect(canCreateClaim({ tier: "FREE", claimCount: 2 }).allowed).toBe(false);
  });

  it("allows premium users to use agent mode", () => {
    expect(canUseAgentMode("PREMIUM").allowed).toBe(true);
    expect(canUseAgentMode("FREE").allowed).toBe(false);
  });

  it("gates export to premium-like tiers", () => {
    expect(canExportClaimPack("FREE").allowed).toBe(false);
    expect(canExportClaimPack("PRO").allowed).toBe(true);
  });
});
