import { describe, expect, it } from "vitest";
import { enquirySchema } from "@/lib/validation";

const future = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);
const base = { name: "Priya", phone: "+91 98200 12345", consent: "on" };

describe("enquiry form validation", () => {
  it("accepts a minimal enquiry (dates are optional)", () => {
    expect(enquirySchema.safeParse(base).success).toBe(true);
  });
  it("accepts a full enquiry", () => {
    const r = enquirySchema.safeParse({ ...base, email: "p@example.com", checkIn: future(5), checkOut: future(7), guests: "8", message: "Hi" });
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.guests).toBe(8);
  });
  it.each([
    [{ ...base, phone: "12345" }, "phone"],
    [{ ...base, email: "nope" }, "email"],
    [{ ...base, consent: undefined }, "consent"],
    [{ ...base, checkIn: future(5), checkOut: future(4) }, "checkOut"],
    [{ ...base, checkIn: "2020-01-01" }, "checkIn"],
    [{ ...base, name: "" }, "name"],
  ])("rejects bad input (%#)", (input, field) => {
    const r = enquirySchema.safeParse(input);
    expect(r.success).toBe(false);
    if (!r.success) expect(r.error.issues.map((i) => i.path[0])).toContain(field);
  });
});
