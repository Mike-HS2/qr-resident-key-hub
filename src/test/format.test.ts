import { describe, expect, it } from "vitest";
import { credentialStatus, visitorPassStatus } from "@/lib/format";

const now = new Date("2026-05-01T12:00:00Z");

describe("visitor pass status", () => {
  it("is expired after the end of the window", () => {
    expect(visitorPassStatus({ status: "scheduled", valid_from: "2026-05-01T08:00:00Z", expires_at: "2026-05-01T11:00:00Z" }, now)).toBe("expired");
  });
  it("is active inside the window", () => {
    expect(visitorPassStatus({ status: "scheduled", valid_from: "2026-05-01T08:00:00Z", expires_at: "2026-05-01T13:00:00Z" }, now)).toBe("active");
  });
  it("is scheduled before the window opens", () => {
    expect(visitorPassStatus({ status: "scheduled", valid_from: "2026-05-02T08:00:00Z", expires_at: "2026-05-02T13:00:00Z" }, now)).toBe("scheduled");
  });
  it("stays used once consumed, even inside the window", () => {
    expect(visitorPassStatus({ status: "used", valid_from: "2026-05-01T08:00:00Z", expires_at: "2026-05-01T13:00:00Z" }, now)).toBe("used");
  });
  it("stays revoked", () => {
    expect(visitorPassStatus({ status: "revoked", valid_from: "2026-05-01T08:00:00Z", expires_at: "2026-05-01T13:00:00Z" }, now)).toBe("revoked");
  });
});

describe("credential status", () => {
  it("is expired past its expiry", () => {
    expect(credentialStatus({ status: "active", valid_from: "2026-01-01T00:00:00Z", expires_at: "2026-04-01T00:00:00Z" }, now)).toBe("expired");
  });
  it("revoked overrides dates", () => {
    expect(credentialStatus({ status: "revoked", valid_from: "2026-01-01T00:00:00Z", expires_at: "2027-01-01T00:00:00Z" }, now)).toBe("revoked");
  });
});
