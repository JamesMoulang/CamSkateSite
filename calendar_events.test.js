import { expect, describe, it, jest, afterEach } from "@jest/globals";
import {
  directAccessStrategy,
  alternativeTitleStrategy,
  getEventTheme,
  mergeAdjacentEvent,
  isPrivateEvent,
  hasTitle,
  isDisplayableEvent,
  isConstructionEvent,
  isPrivateHireEvent,
  eventsOverlap,
  constructionClashes,
  calendarEvents,
} from "./calendar_events";

describe("Direct Access Strategy", () => {
  const sessionConfig = {
    "beginner session": {
      title: "Beginner Session",
    },
    closed: {
      title: "Closed",
    },
  };

  it("matches an exact key (lowercase input)", () => {
    const event = { summary: "closed" };
    const result = directAccessStrategy(event, sessionConfig);

    expect(result).toEqual(sessionConfig["closed"]);
  });

  it("is case-insensitive when matching event summary", () => {
    const event = { summary: "CLOSED" };
    const result = directAccessStrategy(event, sessionConfig);
    expect(result).toEqual(sessionConfig["closed"]);
  });

  it("returns null when no match is found", () => {
    const event = { summary: "Top Secret Meeting" };
    const result = directAccessStrategy(event, sessionConfig);
    expect(result).toBeNull();
  });

  it("ignores leading and trailing whitespace in the event summary", () => {
    const event = { summary: " Closed " };
    const result = directAccessStrategy(event, sessionConfig);
    expect(result).toEqual(sessionConfig["closed"]);
  });

  it("Picks the correct title from sessionConfig", () => {
    const event = { summary: "beginner session" };
    const result = directAccessStrategy(event, sessionConfig);

    expect(result.title).toBe("Beginner Session");
  });

  it("returns null when sessionConfig is empty", () => {
    const event = { summary: "Morning Swim" };
    const result = directAccessStrategy(event, {});
    expect(result).toBeNull();
  });
});

describe("Alternative Title Strategy", () => {
  const sessionConfig = {
    "quads and blades": {
      title: "Quads and Blades",
      altTitles: ["quads & blades", "quads blades"],
    },
  };

  it("returns a match when the event summary matches an altTitle", () => {
    const event = { summary: "Quads & Blades" };
    const result = alternativeTitleStrategy(event, sessionConfig);
    expect(result).toEqual({
      title: "Quads and Blades",
      altTitles: ["quads & blades", "quads blades"],
    });
  });

  it("is case-insensitive when matching altTitles", () => {
    const event = { summary: "QUADS & BLADES" };
    const result = alternativeTitleStrategy(event, sessionConfig);
    expect(result).toEqual({
      title: "Quads and Blades",
      altTitles: ["quads & blades", "quads blades"],
    });
  });

  it("uses the sessionConfig key (not the altTitle) as the returned title", () => {
    const event = { summary: "Quads & Blades" };
    const result = alternativeTitleStrategy(event, sessionConfig);
    expect(result.title).toBe("Quads and Blades");
  });

  it("ignores leading and trailing whitespace in the event summary", () => {
    const event = { summary: "Quads & Blades " };
    const result = alternativeTitleStrategy(event, sessionConfig);
    expect(result.title).toBe("Quads and Blades");
  });

  it("returns null when the event summary matches no altTitles", () => {
    const event = { summary: "Top Secret Meeting" };
    const result = alternativeTitleStrategy(event, sessionConfig);
    expect(result).toBeNull();
  });

  it("returns null when sessionConfig is empty", () => {
    const event = { summary: "Quads and Blades" };
    const result = alternativeTitleStrategy(event, {});
    expect(result).toBeNull();
  });
});

describe("Event themes", () => {
  const specials = [
    { from: "12-21", to: "12-23", theme: "christmas" },
    { from: "04-01", to: "04-05", theme: "easter" },
  ];
  const startingAt = (dateTime) => ({ start: { dateTime } });

  it("includes the first and last day of the range", () => {
    expect(getEventTheme(startingAt("2026-12-21T09:00:00Z"), specials)).toBe(
      "christmas",
    );
    expect(getEventTheme(startingAt("2026-12-23T09:00:00Z"), specials)).toBe(
      "christmas",
    );
  });

  it("has no theme either side of the range", () => {
    expect(
      getEventTheme(startingAt("2026-12-20T09:00:00Z"), specials),
    ).toBeNull();
    expect(
      getEventTheme(startingAt("2026-12-24T09:00:00Z"), specials),
    ).toBeNull();
  });

  it("picks the theme of whichever range matches", () => {
    expect(getEventTheme(startingAt("2027-04-02T09:00:00Z"), specials)).toBe(
      "easter",
    );
  });

  it("applies every year", () => {
    expect(getEventTheme(startingAt("2027-12-22T09:00:00Z"), specials)).toBe(
      "christmas",
    );
  });

  it("supports a range that runs over New Year", () => {
    const overNewYear = [{ from: "12-19", to: "01-03", theme: "christmas" }];
    const themeOn = (date) =>
      getEventTheme(startingAt(`${date}T09:00:00Z`), overNewYear);
    expect(themeOn("2026-12-18")).toBeNull();
    expect(themeOn("2026-12-19")).toBe("christmas");
    expect(themeOn("2027-01-03")).toBe("christmas");
    expect(themeOn("2027-01-04")).toBeNull();
  });

  it("uses the date in the UK, including during summer time", () => {
    // 23:30 UTC on 31 March is 00:30 BST on 1 April
    expect(getEventTheme(startingAt("2027-03-31T23:30:00Z"), specials)).toBe(
      "easter",
    );
  });

  it("handles all-day events", () => {
    expect(getEventTheme({ start: { date: "2026-12-22" } }, specials)).toBe(
      "christmas",
    );
  });

  it("has no theme when the session has no specials", () => {
    expect(getEventTheme(startingAt("2026-12-22T09:00:00Z"))).toBeNull();
  });
});

describe("Themes from getCalendarEvents", () => {
  const originalFetch = global.fetch;
  afterEach(() => {
    global.fetch = originalFetch;
  });

  const sessionConfig = {
    "holiday skate camp": {
      title: "Holiday skate camp",
      specials: [{ from: "12-01", to: "12-31", theme: "christmas" }],
    },
  };
  const allSessionSpecials = [
    { from: "12-25", to: "12-25", theme: "christmas-day" },
  ];
  const session = (summary, date) => ({
    summary,
    start: { dateTime: `${date}T11:00:00Z` },
    end: { dateTime: `${date}T13:00:00Z` },
  });

  const themesFor = async (items) => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ items }),
    });
    const events = await calendarEvents.getCalendarEvents(
      {},
      [],
      sessionConfig,
      allSessionSpecials,
    );
    return events.map((event) => event.theme);
  };

  it("gives every session the all-session theme on its day, even sessions not in the config", async () => {
    expect(
      await themesFor([
        session("Open session", "2026-12-25"),
        session("Private Hire", "2026-12-26"),
        session("Private Hire", "2027-12-25"),
      ]),
    ).toEqual(["christmas-day", null, "christmas-day"]);
  });

  it("prefers the all-session theme over a session's own", async () => {
    expect(
      await themesFor([
        session("Holiday skate camp", "2026-12-24"),
        session("Holiday skate camp", "2026-12-25"),
      ]),
    ).toEqual(["christmas", "christmas-day"]);
  });
});

describe("Merge Adjacent Events", () => {
  const makeEvent = (title, start, end) => ({
    title,
    summary: title,
    start: { dateTime: start },
    end: { dateTime: end },
  });
  const mergeEvents = (events) => events.reduce(mergeAdjacentEvent, []);

  it("merges consecutive events with the same title", () => {
    const firstEvent = makeEvent(
      "Open Skate",
      "2026-09-07T10:00:00Z",
      "2026-09-07T12:00:00Z",
    );
    const secondEvent = makeEvent(
      "Open Skate",
      "2026-09-07T12:00:00Z",
      "2026-09-07T14:00:00Z",
    );

    expect(mergeEvents([firstEvent, secondEvent])).toEqual([
      makeEvent("Open Skate", "2026-09-07T10:00:00Z", "2026-09-07T14:00:00Z"),
    ]);
  });

  it("keeps same-title events separate when there is a gap", () => {
    const events = [
      makeEvent("Open Skate", "2026-09-07T10:00:00Z", "2026-09-07T12:00:00Z"),
      makeEvent("Open Skate", "2026-09-07T12:15:00Z", "2026-09-07T14:00:00Z"),
    ];

    expect(mergeEvents(events)).toEqual(events);
  });

  it("keeps adjacent events separate when their titles differ", () => {
    const events = [
      makeEvent("Open Skate", "2026-09-07T10:00:00Z", "2026-09-07T12:00:00Z"),
      makeEvent("Coaching", "2026-09-07T12:00:00Z", "2026-09-07T14:00:00Z"),
    ];

    expect(mergeEvents(events)).toEqual(events);
  });
});

describe("Construction clashes", () => {
  const at = (start, end, extra = {}) => ({
    start: { dateTime: start },
    end: { dateTime: end },
    ...extra,
  });
  const streetClosed = at("2026-11-26T07:00:00Z", "2026-11-26T19:00:00Z", {
    construction: { level: "street" },
  });
  const contingency = at("2026-11-26T19:00:00Z", "2026-11-26T22:00:00Z", {
    construction: { level: "possible" },
  });

  it("identifies construction events by their config", () => {
    expect(isConstructionEvent(streetClosed)).toBe(true);
    expect(
      isConstructionEvent(at("2026-11-26T19:00:00Z", "2026-11-26T22:00:00Z")),
    ).toBe(false);
  });

  it("flags a session running during a closure", () => {
    const scooterClub = at("2026-11-26T16:15:00Z", "2026-11-26T18:15:00Z");
    expect(
      constructionClashes(scooterClub, [streetClosed, contingency]),
    ).toEqual([streetClosed]);
  });

  it("does not flag a session that starts exactly when a closure ends", () => {
    const parkClosed = at("2026-11-18T07:00:00Z", "2026-11-18T17:00:00Z");
    const beginners = at("2026-11-18T17:00:00Z", "2026-11-18T19:00:00Z");
    expect(eventsOverlap(beginners, parkClosed)).toBe(false);
  });

  it("flags only the contingency window for the Thursday evening session", () => {
    const openSession = at("2026-11-26T19:00:00Z", "2026-11-26T22:00:00Z");
    expect(
      constructionClashes(openSession, [streetClosed, contingency]),
    ).toEqual([contingency]);
  });
});

describe("Filtering events for display", () => {
  const start = { dateTime: "2026-12-01T10:00:00Z" };
  const end = { dateTime: "2026-12-01T12:00:00Z" };

  // What the Calendar API returns for a private event when queried with an
  // API key: a busy block with no summary.
  const privateEvent = { id: "p1", visibility: "private", start, end };
  const confidentialEvent = {
    id: "c1",
    visibility: "confidential",
    start,
    end,
  };

  describe("isPrivateEvent", () => {
    it("flags private and confidential events", () => {
      expect(isPrivateEvent(privateEvent)).toBe(true);
      expect(isPrivateEvent(confidentialEvent)).toBe(true);
    });

    it("does not flag public, default or unset visibility", () => {
      expect(isPrivateEvent({ visibility: "public" })).toBe(false);
      expect(isPrivateEvent({ visibility: "default" })).toBe(false);
      expect(isPrivateEvent({})).toBe(false);
    });
  });

  describe("hasTitle", () => {
    it("is true for an event with a summary", () => {
      expect(hasTitle({ summary: "Open Session" })).toBe(true);
    });

    it("is false when the summary is missing, empty or whitespace", () => {
      expect(hasTitle({})).toBe(false);
      expect(hasTitle({ summary: "" })).toBe(false);
      expect(hasTitle({ summary: "   " })).toBe(false);
    });
  });

  describe("isDisplayableEvent", () => {
    it("keeps titled, non-private events", () => {
      expect(
        isDisplayableEvent({ summary: "Open Session", visibility: "public" }),
      ).toBe(true);
      expect(isDisplayableEvent({ summary: "Open Session" })).toBe(true);
    });

    it("drops private events even if they have a title", () => {
      expect(
        isDisplayableEvent({ summary: "Staff Meeting", visibility: "private" }),
      ).toBe(false);
    });

    it("drops untitled public events", () => {
      expect(isDisplayableEvent({ visibility: "public", start, end })).toBe(
        false,
      );
    });
  });

  describe("getCalendarEvents", () => {
    const originalFetch = global.fetch;
    afterEach(() => {
      global.fetch = originalFetch;
    });

    it("drops private, confidential and untitled events instead of failing the whole fetch", async () => {
      global.fetch = jest.fn().mockResolvedValue({
        ok: true,
        json: () =>
          Promise.resolve({
            items: [
              privateEvent,
              confidentialEvent,
              { id: "u1", visibility: "public", start, end },
              {
                summary: "Open Session",
                start: { dateTime: "2026-12-01T13:00:00Z" },
                end: { dateTime: "2026-12-01T15:00:00Z" },
              },
            ],
          }),
      });

      const events = await calendarEvents.getCalendarEvents({}, [], {}, []);

      expect(events).toHaveLength(1);
      expect(events[0].title).toBe("Open Session");
    });
  });
});

describe("isPrivateHireEvent", () => {
  it("flags private hire bookings, whatever the casing or suffix", () => {
    expect(isPrivateHireEvent({ summary: "Private Hire" })).toBe(true);
    expect(isPrivateHireEvent({ summary: "private hire " })).toBe(true);
    expect(isPrivateHireEvent({ summary: "Private booking" })).toBe(true);
    expect(isPrivateHireEvent({ summary: "PRIVATE BOOKING - Scouts" })).toBe(
      true,
    );
    expect(
      isPrivateHireEvent({ summary: "Private Hire - Birthday Party" }),
    ).toBe(true);
  });

  it("leaves other sessions alone", () => {
    expect(isPrivateHireEvent({ summary: "Open Session" })).toBe(false);
    expect(isPrivateHireEvent({ summary: "Private Lessons" })).toBe(false);
    expect(isPrivateHireEvent({})).toBe(false);
  });
});
