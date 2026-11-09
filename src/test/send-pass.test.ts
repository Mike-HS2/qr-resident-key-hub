import { describe, it, expect } from "vitest";
import { expiryFor } from "@/components/app/SendPassDialog";

const now = new Date(2026, 0, 15, 12);
describe("pass length presets", () => {
  it("1 month adds one month", () => expect(expiryFor("1m", now)!.getMonth()).toBe(1));
  it("1 year adds one year", () => expect(expiryFor("1y", now)!.getFullYear()).toBe(2027));
  it("message only issues no pass", () => expect(expiryFor("none", now)).toBeNull());
});
