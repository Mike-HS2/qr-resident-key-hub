import { describe, it, expect } from "vitest";
import { groupPassStatus } from "@/lib/format";

const now = new Date("2026-06-01T12:00:00Z");
const g = { revoked_at: null, valid_from: "2026-06-01T10:00:00Z", expires_at: "2026-06-01T20:00:00Z", max_people: 3 };
describe("group pass status", () => {
  it("is active inside its window", () => expect(groupPassStatus(g, 1, now)).toBe("active"));
  it("is pending before it starts", () => expect(groupPassStatus({ ...g, valid_from: "2026-06-02T00:00:00Z", expires_at: "2026-06-03T00:00:00Z" }, 0, now)).toBe("pending"));
  it("is used once every allowed person entered", () => expect(groupPassStatus(g, 3, now)).toBe("used"));
  it("is expired after its end time", () => expect(groupPassStatus({ ...g, expires_at: "2026-06-01T11:00:00Z" }, 0, now)).toBe("expired"));
  it("is revoked when cancelled", () => expect(groupPassStatus({ ...g, revoked_at: "2026-06-01T11:00:00Z" }, 0, now)).toBe("revoked"));
});
