// Calendar titles sometimes carry stray whitespace (e.g. "Girl Skate Night "),
// so both strategies trim before comparing.
const directAccessStrategy = (event, sessionConfig) => {
  const foundEvent = sessionConfig[event.summary.trim().toLowerCase()];
  return foundEvent ? foundEvent : null;
};

// This strategy allows us to define alternative titles for events in the SESSION_CONFIG.
// This is useful for events like "quads & blades" which might be entered in the calendar with
// a slightly different title but we still want to match it to the same session configuration.
const alternativeTitleStrategy = (event, sessionConfig) => {
  const result = Object.entries(sessionConfig).find(
    ([key, value]) =>
      value.altTitles &&
      value.altTitles.some(
        (t) => t.toLowerCase() === event.summary.trim().toLowerCase(),
      ),
  );

  return result ? result[1] : null;
};

const applyStrategies = (event, sessionConfig) => {
  const strategies = [directAccessStrategy, alternativeTitleStrategy];
  for (const strategy of strategies) {
    const result = strategy(event, sessionConfig);
    if (result) {
      return result;
    }
  }
  return null;
};

const getEventTime = (eventTime) => eventTime.dateTime || eventTime.date;

// The park's local date for an event, as "YYYY-MM-DD". All-day events already
// carry a bare date in that format.
const getEventDateKey = (event) => {
  if (!event.start.dateTime) return event.start.date;
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/London",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date(event.start.dateTime));
  const part = (type) => parts.find((p) => p.type === type).value;
  return `${part("year")}-${part("month")}-${part("day")}`;
};

// True when a "MM-DD" day falls within a yearly range (both ends inclusive).
// A range whose `from` is later than its `to` runs over New Year.
const isInYearlyRange = (day, { from, to }) =>
  from <= to ? from <= day && day <= to : day >= from || day <= to;

// The theme for an event that starts within one of its session's `specials`
// date ranges, in any year, or null on ordinary dates.
const getEventTheme = (event, specials = []) => {
  const day = getEventDateKey(event).slice(5); // "YYYY-MM-DD" to "MM-DD"
  const special = specials.find((range) => isInYearlyRange(day, range));
  return special ? special.theme : null;
};

const themeStylesheets = new Map();

// Loads themes/<theme>.css for each theme used by `events`, once per page.
// Resolves when they're ready, so callers can wait and avoid a flash of the
// normal colours. A stylesheet that fails to load doesn't block the schedule.
const loadThemeStyles = (events) => {
  const themes = new Set(events.map((event) => event.theme).filter(Boolean));
  return Promise.all(
    [...themes].map((theme) => {
      if (!themeStylesheets.has(theme)) {
        themeStylesheets.set(
          theme,
          new Promise((resolve) => {
            const link = document.createElement("link");
            link.rel = "stylesheet";
            link.href = `/themes/${theme}.css`;
            link.onload = resolve;
            link.onerror = resolve;
            document.head.appendChild(link);
          }),
        );
      }
      return themeStylesheets.get(theme);
    }),
  );
};

const mergeAdjacentEvent = (mergedEvents, event) => {
  const previousEvent = mergedEvents.at(-1);

  if (
    previousEvent &&
    previousEvent.title === event.title &&
    getEventTime(previousEvent.end) === getEventTime(event.start)
  ) {
    previousEvent.end = event.end;
  } else {
    mergedEvents.push(event);
  }

  return mergedEvents;
};

// Private (and "confidential", which Google treats as private) events come
// back from the public API key as bare "busy" blocks. They aren't for the site.
const isPrivateEvent = (event) =>
  event.visibility === "private" || event.visibility === "confidential";

// Google omits `summary` for untitled events. Without a title an event can't be
// matched to SESSION_CONFIG or displayed, and the strategies would crash on it.
const hasTitle = (event) => Boolean(event.summary?.trim());

const isDisplayableEvent = (event) => !isPrivateEvent(event) && hasTitle(event);

const isConstructionEvent = (event) => Boolean(event.construction);

// Private hires are bookings of the whole park (e.g. "Private Hire",
// "Private booking" or "Private hire - birthday party"), not sessions the
// public can come to.
const isPrivateHireEvent = (event) =>
  /private\s*(hire|booking)/i.test(event.summary || "");

// True when two events share any time. Touching end/start (e.g. a closure
// ending at 17:00 and a session starting at 17:00) does not count.
const eventsOverlap = (a, b) =>
  new Date(getEventTime(a.start)) < new Date(getEventTime(b.end)) &&
  new Date(getEventTime(b.start)) < new Date(getEventTime(a.end));

// The construction events from `constructionEvents` that overlap `session`.
const constructionClashes = (session, constructionEvents) =>
  constructionEvents.filter((c) => eventsOverlap(session, c));

const calendarEvents = (function calendarEvents() {
  const CALENDAR_ID =
    "648a32abb0a80624c5f98e8e4bfd057578a6aed5110ba2addc6f9496fa9cabb4@group.calendar.google.com";
  const API_KEY = "AIzaSyAbxzGY7irnlqDnG9NwmLuzwVb2Q3tkr3I";

  function getCalendarEvents(
    params,
    fallbackEvents = [],
    sessionConfig = SESSION_CONFIG,
    allSessionSpecials = typeof ALL_SESSION_SPECIALS !== "undefined"
      ? ALL_SESSION_SPECIALS
      : [],
  ) {
    const defaultParams = { key: API_KEY, ...params };
    const queryParams = new URLSearchParams(defaultParams).toString();
    const url = `https://www.googleapis.com/calendar/v3/calendars/${CALENDAR_ID}/events?${queryParams}`;

    return fetch(url)
      .then((response) => {
        if (!response.ok && !location.hostname.includes("cam-skate.co.uk")) {
          return { items: fallbackEvents };
        }
        return response.json();
      })
      .then((data) => data.items || [])
      .then((events) => {
        const defaultConfig = sessionConfig["default"] || {};
        return events
          .filter(isDisplayableEvent)
          .reduce((mergedEvents, event) => {
            const eventFromConfig = applyStrategies(event, sessionConfig);
            const normalisedEvent = {
              ...defaultConfig,
              ...(eventFromConfig || {}),
              summary: eventFromConfig?.title || event.summary,
              title: eventFromConfig?.title || event.summary,
              visibility: event.visibility,
              start: event.start,
              end: event.end,
              theme:
                getEventTheme(event, allSessionSpecials) ||
                getEventTheme(event, eventFromConfig?.specials),
            };

            return mergeAdjacentEvent(mergedEvents, normalisedEvent);
          }, []);
      })
      .catch((error) => {
        console.error("Error fetching calendar events:", error);
        throw error;
      });
  }

  return { getCalendarEvents };
})();

if (typeof exports === "object") {
  module.exports = {
    calendarEvents,
    applyStrategies,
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
  };
}
