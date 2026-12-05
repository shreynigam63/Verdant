import { beforeEach, describe, expect, it, vi } from "vitest";

// In-memory stand-in for the database.
const state = vi.hoisted(() => ({
  settings: null as null | Record<string, unknown>,
  blocks: [] as Record<string, unknown>[],
}));

vi.mock("@/lib/db", () => {
  const db = {
    bookingSettings: {
      findUnique: async () => state.settings,
      updateMany: async ({ where }: { where: { OR: [unknown, { airbnbSyncedAt: { lt: Date } }] } }) => {
        const last = state.settings?.airbnbSyncedAt as Date | null;
        if (last && last >= where.OR[1].airbnbSyncedAt.lt) return { count: 0 };
        state.settings = { ...state.settings, airbnbSyncedAt: new Date() };
        return { count: 1 };
      },
      update: async ({ data }: { data: Record<string, unknown> }) => (state.settings = { ...state.settings, ...data }),
    },
    calendarBlock: {
      findMany: async () => state.blocks.filter((b) => b.source === "DIRECT"),
      deleteMany: async () => (state.blocks = state.blocks.filter((b) => b.source !== "AIRBNB")),
      createMany: async ({ data }: { data: Record<string, unknown>[] }) => state.blocks.push(...data),
    },
    $transaction: async (ops: Promise<unknown>[]) => Promise.all(ops),
  };
  return { db };
});

import { syncAirbnb } from "@/lib/calendar/airbnb-sync";

const ICS = "BEGIN:VCALENDAR\r\nBEGIN:VEVENT\r\nDTSTART;VALUE=DATE:20990110\r\nDTEND;VALUE=DATE:20990112\r\nUID:a@airbnb.com\r\nSUMMARY:Reserved\r\nEND:VEVENT\r\nEND:VCALENDAR\r\n";
const okFetch = vi.fn(async () => new Response(ICS, { status: 200 }));

beforeEach(() => {
  state.settings = { id: 1, airbnbIcalUrl: "https://www.airbnb.co.in/calendar/ical/1.ics?s=x", airbnbSyncedAt: null };
  state.blocks = [{ source: "AIRBNB", externalUid: "old" }, { source: "DIRECT", startDate: new Date("2099-03-01"), endDate: new Date("2099-03-02") }];
  okFetch.mockClear();
});

describe("Airbnb sync", () => {
  it("does nothing until a link is saved", async () => {
    state.settings = { id: 1, airbnbIcalUrl: "" };
    expect(await syncAirbnb({ fetchImpl: okFetch })).toEqual({ status: "not-set" });
    expect(okFetch).not.toHaveBeenCalled();
  });

  it("replaces old Airbnb dates and keeps the owner's own", async () => {
    expect(await syncAirbnb({ fetchImpl: okFetch })).toEqual({ status: "ok", count: 1 });
    expect(state.blocks.filter((b) => b.source === "AIRBNB").map((b) => b.externalUid)).toEqual(["a@airbnb.com"]);
    expect(state.blocks.filter((b) => b.source === "DIRECT")).toHaveLength(1);
    expect(state.settings).toMatchObject({ airbnbSyncError: null, airbnbEventCount: 1 });
  });

  it("won't run again within the waiting time", async () => {
    await syncAirbnb({ fetchImpl: okFetch });
    expect(await syncAirbnb({ fetchImpl: okFetch })).toEqual({ status: "skipped" });
    expect(okFetch).toHaveBeenCalledTimes(1);
  });

  it("records a friendly error and keeps existing dates when Airbnb fails", async () => {
    const res = await syncAirbnb({ fetchImpl: async () => new Response("nope", { status: 404 }) });
    expect(res.status).toBe("error");
    expect(String(state.settings?.airbnbSyncError)).toContain("copy it again");
    expect(state.blocks.some((b) => b.externalUid === "old")).toBe(true);
  });

  it("rejects pages that aren't calendars", async () => {
    const res = await syncAirbnb({ fetchImpl: async () => new Response("<html>login</html>", { status: 200 }) });
    expect(res).toMatchObject({ status: "error" });
  });
});
