const hamburger = document.querySelector(".hamburger-menu");
const navOverlay = document.querySelector(".nav-overlay");
const closeBtn = document.querySelector(".close-btn");

hamburger.addEventListener("click", () => {
  navOverlay.classList.add("open");
  document.body.style.overflow = "hidden";
});

closeBtn.addEventListener("click", () => {
  navOverlay.classList.remove("open");
  document.body.style.overflow = "";
});

// Close menu when clicking on a link
navOverlay.querySelectorAll("a:not(.close-btn)").forEach((link) => {
  link.addEventListener("click", () => {
    navOverlay.classList.remove("open");
    document.body.style.overflow = "";
  });
});

// Time-limited notices: once an element's data-show-until date has passed,
// remove it, or if it has data-show-until-class, just remove that class.
// Lets temporary banners take themselves down without a redeploy.
document.querySelectorAll("[data-show-until]").forEach((el) => {
  if (new Date() < new Date(el.dataset.showUntil)) return;
  if (el.dataset.showUntilClass) {
    el.classList.remove(el.dataset.showUntilClass);
  } else {
    el.remove();
  }
});

function enableCarouselButtons(containerId) {
  const container = document.getElementById(containerId);
  if (!container) {
    console.error(`Carousel container with id '${containerId}' not found.`);
    return;
  }

  const carousel = container.querySelector(".carousel, .schedule-capsules");
  const prevBtn = container.querySelector(".prev");
  const nextBtn = container.querySelector(".next");

  if (!carousel || !prevBtn || !nextBtn) {
    console.error(
      `Carousel elements not found inside container '${containerId}'.`,
    );
    return;
  }

  nextBtn.addEventListener("click", () => {
    const itemWidth = carousel.querySelector(
      ".carousel-item, .day-capsule",
    ).offsetWidth;
    carousel.scrollBy({ left: itemWidth + 20, behavior: "smooth" }); // Scroll by width of item + margin
  });

  prevBtn.addEventListener("click", () => {
    const itemWidth = carousel.querySelector(
      ".carousel-item, .day-capsule",
    ).offsetWidth;
    carousel.scrollBy({ left: -(itemWidth + 20), behavior: "smooth" }); // Scroll by width of item + margin
  });
}

document.addEventListener("DOMContentLoaded", () => {
  let slideIndex = 0;
  const slides = document.querySelector(".new-here-carousel");
  const dots = document.querySelectorAll(".new-here-dot");

  // Initially, no slides or dots mean no carousel
  if (!slides || !dots || dots.length === 0) return;

  function showSlides() {
    // Loop back to the first slide
    if (slideIndex >= slides.children.length) {
      slideIndex = 0;
    }

    // Move the carousel
    slides.style.transform = `translateX(${-slideIndex * 100}%)`;

    // Update dot activity
    dots.forEach((dot) => dot.classList.remove("active"));
    dots[slideIndex].classList.add("active");
  }

  function nextSlide() {
    slideIndex++;
    showSlides();
  }

  // Set auto-advance timer
  let slideInterval = setInterval(nextSlide, 5000);

  // Clicking dots will also reset the timer
  dots.forEach((dot, index) => {
    dot.onclick = function () {
      slideIndex = index;
      showSlides();
      clearInterval(slideInterval);
      slideInterval = setInterval(nextSlide, 5000);
    };
  });

  // Initial call
  showSlides();
});

// Specials that apply to every session, whatever its type, including ones not
// in SESSION_CONFIG. Same format as a session's own `specials` (see "holiday
// skate camp" below), and checked first, so these win on the days they cover.
const ALL_SESSION_SPECIALS = [
  { from: "12-25", to: "12-25", theme: "christmas-day" },
  { from: "01-01", to: "01-01", theme: "new-year" },
];

const SESSION_CONFIG = {
  "absolute beginners": {
    title: "Absolute Beginners",
    links: [{ href: "/coaching", text: "Book Coaching" }],
    color: "#FF9800",
    disciplines: ["🛹 Skateboard"],
    images: ["img/beginners.jpg"],
    tags: ["coached", "kids", "booking required"],
  },
  "adult beginners": {
    title: "Adult Beginners",
    links: [{ href: "/sessions#beginner_sessions", text: "More info" }],
    color: "#4CAF50",
    disciplines: ["🛹 Skateboard", "🛼 Roller"],
    images: ["img/beginners.jpg"],
    supports: ["openings_display"],
  },
  "under 21s": {},
  "full moon (open session)": {
    supports: ["openings_display"],
  },
  "roller disco (family)": {
    supports: ["openings_display"],
  },
  "roller disco (adults)": {
    supports: ["openings_display"],
  },
  "beginners session": {
    title: "Beginners session",
    links: [{ href: "/sessions#beginner_sessions", text: "More info" }],
    color: "#4CAF50",
    disciplines: ["🛹 Skateboard", "🛼 Roller"],
    images: ["img/beginners.jpg"],
    altTitles: ["beginner session", "beginners"],
    supports: ["openings_display"],
  },
  "beginners evening": {
    title: "Beginners evening",
    links: [{ href: "/sessions#beginner_sessions", text: "More info" }],
    color: "#4CAF50",
    disciplines: ["🛹 Skateboard", "🛼 Roller"],
    images: ["img/beginners.jpg"],
    altTitles: [
      "beginners evening",
      "beginner evening",
      "saturday beginners evening",
      "saturday beginner evening",
    ],
    supports: ["openings_display"],
  },
  closed: {
    title: "Closed",
    links: [{ href: "/sessions#beginner_sessions", text: "" }],
    color: "#9E9E9E",
    disciplines: [],
    images: ["img/advanced.jpg"],
  },
  "girl skate night": {
    title: "Girl skate night",
    links: [{ href: "/sessions#girl_skate_night", text: "More info" }],
    color: "#E91E63",
    disciplines: ["🛹 Skateboard", "🛼 Roller"],
    images: ["img/girl_skate_night.jpg"],
    altTitles: ["girls skate night"],
    supports: ["openings_display"],
  },
  "queer skate night": {
    title: "Queer skate night",
    links: [{ href: "/sessions#queer_skate_night", text: "More info" }],
    color: "#673AB7",
    disciplines: ["🛹 Skateboard", "🛼 Roller"],
    images: ["img/q&b 3.jpeg"],
    supports: ["openings_display"],
  },
  "30+ (beginners)": {
    title: "30+ (beginners)",
    links: [{ href: "/sessions#pipe_and_slippers", text: "More info" }],
    color: "#795548",
    disciplines: ["🛹 Skateboard", "🛼 Roller"],
    images: ["img/pipe_and_slippers.jpg"],
    supports: ["openings_display"],
  },
  "30+ (all abilities)": {
    title: "30+ (all abilities)",
    links: [{ href: "/sessions#pipe_and_slippers", text: "More info" }],
    color: "#795548",
    disciplines: ["🛹 Skateboard", "🛼 Roller"],
    images: ["img/pipe_and_slippers.jpg"],
    altTitles: ["over 30s", "pipe & slippers", "pipe and slippers"],
    supports: ["openings_display"],
  },
  "quads and blades": {
    title: "Quads & Blades",
    links: [{ href: "/sessions#quads_and_blades", text: "More info" }],
    color: "#9C27B0",
    disciplines: ["🛼 Roller"],
    images: ["img/q&b 1.jpeg", "img/q&b 2.jpeg", "img/q&b 3.jpeg"],
    altTitles: ["quads & blades"],
    supports: ["openings_display"],
  },
  "open session": {
    title: "Open session",
    links: [
      { href: "/sessions", text: "View this week's open sessions" },
      { href: "/visit", text: "How to visit" },
    ],
    color: "#2196F3",
    disciplines: ["🛹 Skateboard", "🛼 Roller"],
    images: [
      "img/advanced.jpg",
      "img/open session 1.jpg",
      "img/open session 2.jpg",
    ],
    altTitles: ["☕ open session"],
    supports: ["openings_display"],
  },
  "after school club": {
    title: "After school club",
    links: [{ href: "/coaching", text: "Book coaching" }],
    color: "#FFC107",
    disciplines: ["🛹 Skateboard"],
    images: ["img/after_school.jpeg"],
    tags: ["coached", "kids", "booking required"],
  },
  "after school scooter club": {
    title: "After school scooter club",
    links: [{ href: "/coaching/scooter/", text: "More info" }],
    color: "#607D8B",
    disciplines: ["🛴 Scooter"],
    images: [
      "img/scooter 1.jpg",
      "img/scooter 2.jpg",
      "img/scooter 3.jpg",
      "img/scooter 4.jpg",
      "img/scooter 5.jpg",
      "img/scooter 6.jpg",
    ],
    tags: ["coached", "kids", "booking required"],
  },
  "holiday skate camp": {
    title: "Holiday skate camp",
    links: [
      {
        href: "https://membership.cam-skate.co.uk/coaching/holiday_skate_camp",
        text: "Book camp",
      },
    ],
    color: "#FF9800",
    disciplines: ["🛹 Skateboard"],
    images: ["img/after_school.jpeg"],
    tags: ["coached", "kids", "booking required"],
    // Dates ("MM-DD", inclusive) when this session gets a special look in the
    // schedule, every year. A range can run over New Year.
    // `theme` picks the matching stylesheet, themes/<theme>.css.
    specials: [
      // Easter moves between 22 March and 25 April, so this covers any year
      { from: "03-01", to: "04-30", theme: "easter" },
      // Summer half term, the week of the late May bank holiday
      { from: "05-01", to: "06-30", theme: "summer" },
      // October half term
      { from: "10-01", to: "11-30", theme: "halloween" },
      { from: "12-01", to: "01-15", theme: "christmas" },
    ],
  },
  "after work club": {
    title: "After work club",
    links: [
      {
        href: "https://membership.cam-skate.co.uk/coaching/after_work_club",
        text: "Book coaching",
      },
    ],
    color: "#4CAF50",
    disciplines: ["🛹 Skateboard"],
    images: ["img/reception group.png"],
    tags: ["coached", "adults", "booking required"],
  },
  "scooter session": {
    title: "Scooter session",
    links: [{ href: "/sessions#scooter_session", text: "More info" }],
    color: "#607D8B",
    disciplines: ["🛴 Scooter"],
    images: [
      "img/scooter 1.jpg",
      "img/scooter 2.jpg",
      "img/scooter 3.jpg",
      "img/scooter 4.jpg",
      "img/scooter 5.jpg",
      "img/scooter 6.jpg",
    ],
    altTitles: ["scooters only", "scooters only (8yrs+)"],
  },
  "under 10s": {
    title: "Under 10s",
    links: [],
    color: "#FF9800",
    disciplines: ["all wheels welcome"],
    images: ["img/junior jam 2.png"],
    altTitles: ["☕ under 10s"],
    supports: ["openings_display"],
  },
  "surf skate session": {
    title: "Surf skate session",
    links: [{ href: "/sessions#surfskate_session", text: "More info" }],
    color: "#009688",
    disciplines: [],
    images: ["img/surf_skate.jpg"],
    altTitles: ["surf skate", "surfskate session"],
    supports: ["openings_display"],
  },
  "birthday bash!": {
    title: "Birthday Bash x Plaza Fundraiser",
    links: [{ href: "/events", text: "More info" }],
    color: "#FF5722",
    disciplines: [],
    images: ["img/birthday_bash_2026_lineup.jpg"],
    altTitles: ["birthday bash", "birthday bash x plaza fundraiser"],
    // Pinned events jump to the front of the carousel until this date passes
    pinnedUntil: "2026-09-12T20:00:00+01:00",
  },
  // Construction events aren't sessions: the weekly schedule shows them as a
  // notice at the top of the day (title + `construction.detail`, highlighted
  // orange) and tags any session they overlap with the short
  // `construction.note`. Carousels skip them entirely.
  "closed for construction": {
    title: "Park closed for construction",
    color: "#E65100",
    construction: {
      level: "closed",
      note: "Park closed for construction",
    },
  },
  "street section closed due to construction": {
    title: "Street section closed for construction",
    color: "#E65100",
    construction: {
      level: "street",
      note: "Street section closed",
      detail: "Mini ramp & beginner area open",
    },
  },
  "potential closure - street section construction contingency time": {
    title: "Street section may be closed",
    color: "#E65100",
    construction: {
      level: "possible",
      note: "Street section may be closed",
      detail:
        "Contingency time in case construction overruns. Mini ramp & beginner area open",
    },
  },
  "christmas party": {
    title: "Christmas party",
    links: [],
    color: "#9E9E9E",
    disciplines: [],
    images: ["img/xmas jam poster minimal.jpg"],
  },
  default: {
    title: "Unknown session",
    links: [{ href: "/sessions", text: "More info" }],
    color: "#9E9E9E",
    disciplines: [],
    images: ["img/advanced.jpg"],
  },
};
