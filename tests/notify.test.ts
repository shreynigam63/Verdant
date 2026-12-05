import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { enquiryAlertText } from "@/lib/notify/message";
import { notifyOwner } from "@/lib/notify";

const enquiry = {
  id: 7,
  kind: "Enquiry",
  name: "Priya Sharma",
  phone: "98200 12345",
  email: "priya@example.com",
  checkIn: new Date("2027-01-10T00:00:00Z"),
  checkOut: new Date("2027-01-12T00:00:00Z"),
  guests: 8,
  message: "Birthday weekend",
  dashboardUrl: "https://verdantvilla.in/admin/enquiries",
};

describe("enquiry alert text", () => {
  it("contains every detail the owner needs to call back", () => {
    const t = enquiryAlertText(enquiry);
    expect(t).toContain("Name: Priya Sharma");
    expect(t).toContain("Phone: 98200 12345");
    expect(t).toContain("Email: priya@example.com");
    expect(t).toContain("10 Jan 2027 → 12 Jan 2027 (2 nights)");
    expect(t).toContain("Guests: 8");
    expect(t).toContain("Message: Birthday weekend");
    expect(t).toContain("https://wa.me/919820012345"); // adds India code to 10-digit numbers
    expect(t).toContain("https://verdantvilla.in/admin/enquiries");
  });
});

describe("notifyOwner", () => {
  const env = { ...process.env };
  beforeEach(() => {
    process.env.CALLMEBOT_PHONE = "+919967984948";
    process.env.CALLMEBOT_API_KEY = "123456";
    process.env.RESEND_API_KEY = "re_test";
    process.env.NOTIFY_EMAIL_TO = "owner@example.com";
  });
  afterEach(() => {
    process.env = { ...env };
    vi.unstubAllGlobals();
  });

  it("sends a WhatsApp message and an email", async () => {
    const calls: { url: string; init?: RequestInit }[] = [];
    vi.stubGlobal("fetch", async (url: string | URL, init?: RequestInit) => {
      calls.push({ url: String(url), init });
      return String(url).includes("callmebot") ? new Response("Message queued. You will receive it in a few seconds.") : new Response("{\"id\":\"x\"}");
    });
    const r = await notifyOwner(enquiry);
    expect(r).toEqual({ whatsapp: true, email: true, errors: [] });

    const wa = new URL(calls.find((c) => c.url.includes("callmebot"))!.url);
    expect(wa.searchParams.get("phone")).toBe("+919967984948");
    expect(wa.searchParams.get("apikey")).toBe("123456");
    expect(wa.searchParams.get("text")).toContain("Priya Sharma");

    const em = calls.find((c) => c.url.includes("resend"))!;
    const body = JSON.parse(String(em.init!.body));
    expect(body.to).toEqual(["owner@example.com"]);
    expect(body.reply_to).toBe("priya@example.com");
    expect(body.subject).toBe("New enquiry from Priya Sharma");
  });

  it("still sends the email if WhatsApp fails, and reports the problem", async () => {
    vi.stubGlobal("fetch", async (url: string | URL) =>
      String(url).includes("callmebot") ? new Response("APIKey is invalid") : new Response("{}"),
    );
    const r = await notifyOwner(enquiry);
    expect(r.whatsapp).toBe(false);
    expect(r.email).toBe(true);
    expect(r.errors[0]).toMatch(/CallMeBot/);
  });

  it("reports when alerts are not configured instead of crashing", async () => {
    delete process.env.CALLMEBOT_API_KEY;
    delete process.env.RESEND_API_KEY;
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    const r = await notifyOwner(enquiry);
    expect(r).toEqual({ whatsapp: false, email: false, errors: ["WhatsApp alerts are not set up yet.", "Email alerts are not set up yet."] });
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
