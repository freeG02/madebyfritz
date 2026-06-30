// ===== Footer year =====
const currentYear = new Date().getFullYear();
const yearEl = document.getElementById("year");
if (yearEl) yearEl.textContent = currentYear;
document.querySelectorAll(".js-year").forEach((el) => { el.textContent = currentYear; });

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// ===== Letter splitting (shared by work cards + menu items) =====
// Splits the text of an element into per-letter spans, leaving any existing
// child elements (e.g. the arrow) untouched. Sets --i per letter and --n total.
function letterize(el) {
  Array.from(el.childNodes).forEach((node) => {
    if (node.nodeType === Node.TEXT_NODE && node.textContent.trim()) {
      const frag = document.createDocumentFragment();
      [...node.textContent].forEach((char) => {
        const s = document.createElement("span");
        s.className = "ch";
        s.textContent = char;
        frag.appendChild(s);
      });
      el.replaceChild(frag, node);
    }
  });
  const chs = el.querySelectorAll(".ch");
  chs.forEach((c, i) => c.style.setProperty("--i", i));
  el.style.setProperty("--n", chs.length);
}

const ARROW_SVG =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" ' +
  'stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';

// ===== Menu overlay =====
const menuBtn = document.getElementById("menuBtn");
const overlay = document.getElementById("menu-overlay");
const menuLabel = menuBtn.querySelector(".pill-label");
const headerActions = document.querySelector(".header-actions");

// combined width of the two header buttons (chat + close): sum each pill's
// untransformed width plus the gap between them. offsetWidth is used (not
// getBoundingClientRect) so a hover scale on a pill can't skew the measurement.
function buttonsCombinedWidth() {
  if (!headerActions) return 0;
  const pills = headerActions.querySelectorAll(".pill");
  if (!pills.length) return 0;
  const hs = getComputedStyle(headerActions);
  const gap = parseFloat(hs.columnGap || hs.gap) || 0;
  let w = gap * (pills.length - 1);
  pills.forEach((p) => { w += p.offsetWidth; });
  return Math.round(w);
}
// the menu dropdown and the "Let's talk" popup both match that combined width
// — except on phones, where they should span the page (minus the CSS side
// margins) rather than hug the tiny header buttons.
function fitToButtons(el) {
  if (!el) return;
  if (window.matchMedia("(max-width: 760px)").matches) {
    el.style.width = ""; // let the CSS width (full-width minus gutters) apply
    return;
  }
  const w = buttonsCombinedWidth();
  if (w) el.style.width = w + "px";
}

// give each menu item an arrow + letter-split (same hover as the work cards),
// plus a staggered entrance delay used when the menu opens/closes
document.querySelectorAll(".menu-nav a").forEach((a, i) => {
  const arrow = document.createElement("span");
  arrow.className = "menu-arrow";
  arrow.setAttribute("aria-hidden", "true");
  arrow.innerHTML = ARROW_SVG;
  a.insertBefore(arrow, a.firstChild);
  letterize(a);
  a.style.transitionDelay = `${i * 0.05}s`;
});

let menuHideTimer;
function setMenu(open) {
  clearTimeout(menuHideTimer);
  menuBtn.setAttribute("aria-expanded", String(open));
  menuLabel.textContent = open
    ? menuLabel.dataset.labelOpen
    : menuLabel.dataset.labelClosed;
  document.body.style.overflow = open ? "hidden" : "";
  if (open) {
    overlay.hidden = false;
    fitToButtons(overlay); // measure with the "Close" label already set above
    void overlay.offsetWidth; // reflow so the open transition runs
    overlay.classList.add("is-open");
  } else {
    overlay.classList.remove("is-open");
    menuHideTimer = setTimeout(() => { overlay.hidden = true; }, 760);
  }
}

menuBtn.addEventListener("click", () => {
  setMenu(!overlay.classList.contains("is-open"));
});

// keep the dropdown matched to the buttons if the viewport changes while it's open
window.addEventListener("resize", () => {
  if (overlay.classList.contains("is-open")) fitToButtons(overlay);
});

overlay.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => setMenu(false));
});

// close when clicking outside the menu frame
document.addEventListener("click", (e) => {
  if (!overlay.classList.contains("is-open")) return;
  if (overlay.contains(e.target) || menuBtn.contains(e.target)) return;
  setMenu(false);
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && overlay.classList.contains("is-open")) setMenu(false);
});

// ===== Chat popup (email + WhatsApp), enters like the menu tab =====
const chatPopup = document.getElementById("chat-popup");
const chatTriggers = document.querySelectorAll(".js-chat");
if (chatPopup && chatTriggers.length) {
  let chatHideTimer;
  const setChat = (open) => {
    clearTimeout(chatHideTimer);
    chatTriggers.forEach((b) => b.setAttribute("aria-expanded", String(open)));
    if (open) {
      chatPopup.hidden = false;
      fitToButtons(chatPopup); // match the two header buttons combined, like the menu
      void chatPopup.offsetWidth;
      chatPopup.classList.add("is-open");
    } else {
      chatPopup.classList.remove("is-open");
      chatHideTimer = setTimeout(() => { chatPopup.hidden = true; }, 760);
    }
  };
  // keep it matched to the buttons if the viewport changes while it's open
  window.addEventListener("resize", () => {
    if (chatPopup.classList.contains("is-open")) fitToButtons(chatPopup);
  });
  chatTriggers.forEach((btn) => {
    btn.addEventListener("click", () => setChat(!chatPopup.classList.contains("is-open")));
  });
  chatPopup.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => setChat(false)));
  document.addEventListener("click", (e) => {
    if (!chatPopup.classList.contains("is-open")) return;
    if (chatPopup.contains(e.target) || e.target.closest(".js-chat")) return;
    setChat(false);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && chatPopup.classList.contains("is-open")) setChat(false);
  });
}

// ===== Testimonials: per-card random colour, star pop, rating count-up =====
const tCards = document.querySelectorAll(".t-card");
if (tCards.length) {
  const rootStyle = getComputedStyle(document.documentElement);
  // skip old-lace (near-white, weak as a card background)
  const paletteColors = ["--c-risd-blue", "--c-celestial", "--c-penn-blue", "--c-hunyadi", "--c-persimmon", "--c-violet"]
    .map((v) => rootStyle.getPropertyValue(v).trim());
  const luminance = (hex) => {
    const h = hex.replace("#", "");
    const c = [0, 2, 4].map((i) => parseInt(h.substr(i, 2), 16) / 255);
    const lin = (v) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
    return 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
  };

  // split each star row into individual spans for the one-by-one pop
  document.querySelectorAll(".t-stars").forEach((stars) => {
    const chars = [...stars.textContent.trim()];
    stars.textContent = "";
    chars.forEach((ch, i) => {
      const s = document.createElement("span");
      s.className = "star";
      s.textContent = ch;
      s.style.setProperty("--si", i);
      stars.appendChild(s);
    });
  });

  // random palette colour on hover, with contrast-aware text colour
  tCards.forEach((card) => {
    card.addEventListener("mouseenter", () => {
      const color = paletteColors[Math.floor(Math.random() * paletteColors.length)];
      card.style.setProperty("--t-bg", color);
      card.style.setProperty("--t-fg", luminance(color) < 0.45 ? "#ffffff" : "#0d0d0e");
      card.classList.add("is-lit");
    });
    card.addEventListener("mouseleave", () => card.classList.remove("is-lit"));
  });

  // count the 4.9 rating up when the section enters the viewport
  const ratingEl = document.querySelector(".t-rating strong");
  if (ratingEl) {
    const target = parseFloat(ratingEl.textContent) || 4.9;
    const runCount = () => {
      if (reduceMotion) { ratingEl.textContent = target.toFixed(1); return; }
      const dur = 1200, t0 = performance.now();
      const ease = (p) => 1 - Math.pow(1 - p, 3);
      const step = (now) => {
        const p = Math.min(1, (now - t0) / dur);
        ratingEl.textContent = (target * ease(p)).toFixed(1);
        if (p < 1) requestAnimationFrame(step);
        else ratingEl.textContent = target.toFixed(1);
      };
      requestAnimationFrame(step);
    };
    if ("IntersectionObserver" in window) {
      const obs = new IntersectionObserver((entries) => {
        entries.forEach((en) => { if (en.isIntersecting) { runCount(); obs.disconnect(); } });
      }, { threshold: 0.4 });
      obs.observe(document.querySelector(".testimonials"));
    } else { runCount(); }
  }
}

// ===== Titles: line-height tightens from big -> normal as they scroll in =====
const lhEls = Array.from(document.querySelectorAll(".lh-anim")).map((el) => ({
  el,
  base: parseFloat(el.dataset.lh) || 1.1,
}));
if (lhEls.length && !reduceMotion) {
  const EXTRA = 0.7; // how much taller the line-height starts before tightening
  const easeInOut = (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
  let lhTicking = false;
  const updateLH = () => {
    lhTicking = false;
    const vh = window.innerHeight;
    lhEls.forEach(({ el, base }) => {
      const top = el.getBoundingClientRect().top;
      const start = vh * 0.95; // tall when the title's top is low in the viewport
      const end = vh * 0.45;   // normal by the time the top reaches ~45%
      const raw = Math.max(0, Math.min(1, (start - top) / (start - end)));
      const progress = easeInOut(raw);
      el.style.lineHeight = (base + (1 - progress) * EXTRA).toFixed(3);
    });
  };
  const onLH = () => { if (!lhTicking) { lhTicking = true; requestAnimationFrame(updateLH); } };
  window.addEventListener("scroll", onLH, { passive: true });
  window.addEventListener("resize", onLH);
  updateLH();
}

// ===== Work titles: split into letters for the hover ripple =====
document.querySelectorAll(".work-title").forEach((title) => letterize(title));

// ===== Services stacked cards: shrink the cards being covered =====
const serviceCards = Array.from(document.querySelectorAll(".service-card"));
if (serviceCards.length > 1 && !reduceMotion) {
  let stackTicking = false;
  const updateStack = () => {
    stackTicking = false;
    const vh = window.innerHeight;
    serviceCards.forEach((card, i) => {
      const next = serviceCards[i + 1];
      if (!next) {
        card.style.transform = "";
        return;
      }
      const stickyTop = parseFloat(getComputedStyle(card).top) || 0;
      const range = vh * 0.6;
      const progress = Math.max(
        0,
        Math.min(1, 1 - (next.getBoundingClientRect().top - stickyTop) / range)
      );
      card.style.transform = `scale(${(1 - progress * 0.16).toFixed(4)})`;
    });
  };
  const onStackScroll = () => {
    if (!stackTicking) { stackTicking = true; requestAnimationFrame(updateStack); }
  };
  window.addEventListener("scroll", onStackScroll, { passive: true });
  window.addEventListener("resize", onStackScroll);
  updateStack();
}

// ===== Magnetic pills: the pill drifts toward the cursor while hovered =====
if (!reduceMotion && window.matchMedia("(pointer: fine)").matches) {
  const STRENGTH = 0.35; // how strongly the pill follows the cursor
  document.querySelectorAll(".pill, .foot-pill, .service-tags li, .ptab-tags li").forEach((pill) => {
    pill.addEventListener("pointermove", (e) => {
      const r = pill.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height / 2);
      pill.style.setProperty("--mx", (dx * STRENGTH).toFixed(1) + "px");
      pill.style.setProperty("--my", (dy * STRENGTH).toFixed(1) + "px");
    });
    pill.addEventListener("pointerleave", () => {
      pill.style.setProperty("--mx", "0px");
      pill.style.setProperty("--my", "0px");
    });
  });
}

// ===== Service tags: ease to a random palette colour on hover, ease back on leave =====
if (window.matchMedia("(hover: hover)").matches) {
  const root = getComputedStyle(document.documentElement);
  const palette = [
    "--c-risd-blue", "--c-celestial", "--c-penn-blue", "--c-old-lace",
    "--c-hunyadi", "--c-persimmon", "--c-violet",
  ].map((v) => root.getPropertyValue(v).trim()).filter(Boolean);
  // pick black or white text so the label stays readable on any palette colour
  const readableText = (hex) => {
    const h = hex.replace("#", "");
    const r = parseInt(h.slice(0, 2), 16);
    const g = parseInt(h.slice(2, 4), 16);
    const b = parseInt(h.slice(4, 6), 16);
    return 0.299 * r + 0.587 * g + 0.114 * b > 150 ? "#111315" : "#fff";
  };
  document.querySelectorAll(".service-tags li, .ptab-tags li").forEach((tag) => {
    tag.addEventListener("pointerenter", () => {
      const color = palette[Math.floor(Math.random() * palette.length)];
      tag.style.backgroundColor = color;
      tag.style.color = readableText(color);
    });
    tag.addEventListener("pointerleave", () => {
      // clearing the inline values lets the CSS transition ease back to the original
      tag.style.backgroundColor = "";
      tag.style.color = "";
    });
  });
}

// ===== Align the hero "Scroll" with the bottom line of the headline block =====
const heroScroll = document.querySelector(".hero-scroll");
const heroHeadline = document.querySelector(".hero-headline");
const heroSection = document.querySelector(".hero");
if (heroScroll && heroHeadline && heroSection) {
  const alignScroll = () => {
    const hb = heroHeadline.getBoundingClientRect();
    const sb = heroSection.getBoundingClientRect();
    heroScroll.style.bottom = `${Math.max(0, Math.round(sb.bottom - hb.bottom))}px`;
  };
  alignScroll();
  window.addEventListener("resize", alignScroll);
  window.addEventListener("load", alignScroll);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(alignScroll);
}

// ===== Spinning sparkles: ramp speed + colour on hover, ease back on leave =====
if (!reduceMotion) {
  const TOP = 9;                  // top speed multiplier
  const lerp = (a, b, t) => Math.round(a + (b - a) * t);
  const hexToRgb = (h) => {
    h = (h || "").trim().replace("#", "");
    if (h.length !== 6) return null;
    return [0, 2, 4].map((i) => parseInt(h.substr(i, 2), 16));
  };
  // smootherstep: zero velocity AND acceleration at both ends -> very smooth
  const smootherstep = (p) => p * p * p * (p * (p * 6 - 15) + 10);

  document.querySelectorAll(".spark, .foot-spark").forEach((el) => {
    // electric colour is themed per page via --spark-electric (blue by default)
    const ELECTRIC = hexToRgb(getComputedStyle(el).getPropertyValue("--spark-electric")) || [24, 165, 232];
    let raf;
    const rampTo = (rate) => {
      const anim = el.getAnimations()[0];
      if (!anim) return;
      cancelAnimationFrame(raf);
      const from = anim.playbackRate;
      const dur = 1000;
      const t0 = performance.now();
      const step = (now) => {
        const p = Math.min(1, (now - t0) / dur);
        const cur = from + (rate - from) * smootherstep(p);
        anim.playbackRate = cur;
        // colour is tied to the (already-eased) speed, so it shifts exactly as
        // smoothly as the spin: white at normal -> electric blue at top speed
        const f = Math.max(0, Math.min(1, (cur - 1) / (TOP - 1)));
        if (rate === 1 && f < 0.02) {
          el.style.color = ""; // restore the CSS default (handles the dim footer spark)
        } else {
          el.style.color = `rgb(${lerp(255, ELECTRIC[0], f)}, ${lerp(255, ELECTRIC[1], f)}, ${lerp(255, ELECTRIC[2], f)})`;
        }
        if (p < 1) raf = requestAnimationFrame(step);
        else if (rate === 1) el.style.color = "";
      };
      raf = requestAnimationFrame(step);
    };
    el.addEventListener("pointerenter", () => rampTo(TOP));
    el.addEventListener("pointerleave", () => rampTo(1));
  });
}

// ===== About story gallery: floating tiles -> lightbox =====
const storyGallery = document.getElementById("story-gallery");
if (storyGallery) {
  // demo images (grayscale, to match the monochrome look) — swap for your own
  const storySteps = [
    { eyebrow: "Chapter 01", title: "Where it started", text: "I was the kid redrawing logos on the back of my notebooks instead of taking notes. Long before it was a job, it was just the thing I couldn't stop doing.", img: "https://picsum.photos/seed/fritz-1/900/1200" },
    { eyebrow: "Chapter 02", title: "Learning the craft", text: "Mostly self-taught, a lot of late nights, and more redos than I'd like to admit. That's where I learned that the details nobody points to are the ones everybody feels.", img: "https://picsum.photos/seed/fritz-2/900/1200" },
    { eyebrow: "Chapter 03", title: "The first leap", text: "My first real clients trusted me before I fully trusted myself. They taught me design isn't decoration, it's how a brand earns belief.", img: "https://picsum.photos/seed/fritz-3/900/1200" },
    { eyebrow: "Chapter 04", title: "Finding the voice", text: "Somewhere along the way the work stopped looking like everyone else's and started looking like mine: calm, intentional, a little obsessed with type.", img: "https://picsum.photos/seed/fritz-4/900/1200" },
    { eyebrow: "Chapter 05", title: "Right now", text: "Freelance, working with founders and teams who care how things feel, not just how they look. Based wherever the wifi is good and the coffee is strong.", img: "https://picsum.photos/seed/fritz-5/900/1200" },
  ];
  const total = storySteps.length;
  const stage = storyGallery.querySelector(".gallery-stage");
  const figure = storyGallery.querySelector(".gallery-img");
  const eyebrowEl = storyGallery.querySelector(".gallery-eyebrow");
  const titleEl = storyGallery.querySelector(".gallery-title");
  const textEl = storyGallery.querySelector(".gallery-text");
  const counterEl = storyGallery.querySelector(".gallery-counter");
  const SWAP = 48;
  let current = 0;
  let animating = false;
  let hideTimer;
  const pad = (n) => String(n).padStart(2, "0");

  const populate = (i) => {
    const s = storySteps[i];
    eyebrowEl.textContent = s.eyebrow;
    titleEl.textContent = s.title;
    textEl.textContent = s.text;
    counterEl.textContent = `${pad(i + 1)} / ${pad(total)}`;
    if (s.img) {
      figure.innerHTML = `<img src="${s.img}" alt="">`;
      figure.removeAttribute("data-placeholder");
    } else {
      figure.innerHTML = "";
      figure.setAttribute("data-placeholder", s.title);
    }
  };

  // vertical scroll triggers a horizontal swap: image + copy slide out one side
  // and the next one slides in from the other (smooth, weighted, in sync)
  const slide = (dir) => {
    if (animating) return;
    const ni = (current + dir + total) % total;
    if (ni === current) return;
    if (reduceMotion) { current = ni; populate(current); return; }
    animating = true;
    const outX = dir > 0 ? -SWAP : SWAP;
    stage.style.setProperty("--swap-x", `${outX}px`);
    stage.classList.add("swapping");                 // ease out to one side
    setTimeout(() => {
      current = ni;
      populate(current);
      stage.classList.add("no-trans");                // jump to the in-start side
      stage.style.setProperty("--swap-x", `${-outX}px`);
      void stage.offsetWidth;
      stage.classList.remove("no-trans");             // re-enable transitions
      stage.classList.remove("swapping");             // ease in to rest
      setTimeout(() => { animating = false; }, 520);
    }, 320);
  };

  const openGallery = (i) => {
    clearTimeout(hideTimer);
    current = i;
    populate(current);
    storyGallery.hidden = false;
    void storyGallery.offsetWidth;
    storyGallery.classList.add("is-open");
    document.body.style.overflow = "hidden";
  };
  const closeGallery = () => {
    storyGallery.classList.remove("is-open");
    document.body.style.overflow = "";
    hideTimer = setTimeout(() => { storyGallery.hidden = true; }, 450);
  };

  // tiles share the same steps (label + image) and open at their own step
  document.querySelectorAll(".story-tile").forEach((tile) => {
    const i = parseInt(tile.dataset.step, 10) || 0;
    const s = storySteps[i];
    if (s) {
      if (s.img) tile.innerHTML = `<img src="${s.img}" alt="">`;
      else tile.setAttribute("data-placeholder", s.eyebrow);
    }
    tile.addEventListener("click", () => openGallery(i));
  });
  document.querySelectorAll(".js-explore").forEach((b) => b.addEventListener("click", () => openGallery(0)));
  storyGallery.querySelector(".js-gallery-close").addEventListener("click", closeGallery);

  // vertical scroll / swipe / arrow keys move through the story
  storyGallery.addEventListener("wheel", (e) => {
    e.preventDefault();
    if (animating) return;
    if (e.deltaY > 8) slide(1);
    else if (e.deltaY < -8) slide(-1);
  }, { passive: false });
  let touchY = null;
  storyGallery.addEventListener("touchstart", (e) => { touchY = e.touches[0].clientY; }, { passive: true });
  storyGallery.addEventListener("touchend", (e) => {
    if (touchY === null) return;
    const dy = e.changedTouches[0].clientY - touchY;
    if (Math.abs(dy) > 40) slide(dy < 0 ? 1 : -1);
    touchY = null;
  });
  document.addEventListener("keydown", (e) => {
    if (storyGallery.hidden) return;
    if (e.key === "Escape") closeGallery();
    else if (e.key === "ArrowDown" || e.key === "ArrowRight") { e.preventDefault(); slide(1); }
    else if (e.key === "ArrowUp" || e.key === "ArrowLeft") { e.preventDefault(); slide(-1); }
  });
}

// ===== About intro tiles: very subtle parallax on vertical scroll =====
const introTiles = document.querySelectorAll(".story-tile");
if (introTiles.length && !reduceMotion) {
  const factors = [0.03, -0.022, 0.04, -0.028, 0.018];
  let ticking = false;
  const update = () => {
    ticking = false;
    const y = window.scrollY;
    introTiles.forEach((t, i) => {
      t.style.translate = `0 ${(y * (factors[i % factors.length])).toFixed(1)}px`;
    });
  };
  window.addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  update();
}

// ===== Live Pinterest board -> moodboard tiles =====
// Pulls the latest pins from a public board's RSS feed and drops the newest 6
// into the .mood-tile slots. Add a pin on Pinterest and it shows here on reload.
// Falls back silently to the placeholder images already in the markup.
const pinboard = document.getElementById("pinboard");
if (pinboard) {
  const board = (pinboard.dataset.board || "").replace(/\/+$/, "");
  const rssUrl = board + ".rss";
  // grab the first <img> out of an RSS description/content blob
  const imgFrom = (html) => {
    const m = (html || "").match(/<img[^>]+src=["']([^"']+)["']/i);
    return m ? m[1] : "";
  };
  // bump Pinterest's tiny 236px thumbnails up to a crisp 736px
  const upscale = (url) => (url || "").replace(/\/\d+x\//, "/736x/");

  const loadPins = async () => {
    // 1) rss2json: handles CORS + returns clean JSON
    try {
      const r = await fetch(
        "https://api.rss2json.com/v1/api.json?rss_url=" + encodeURIComponent(rssUrl)
      );
      const j = await r.json();
      if (j && j.status === "ok" && Array.isArray(j.items) && j.items.length) {
        return j.items
          .map((it) => it.thumbnail || (it.enclosure && it.enclosure.link) || imgFrom(it.content) || imgFrom(it.description))
          .filter(Boolean);
      }
    } catch (e) { /* fall through */ }
    // 2) allorigins: raw RSS we parse ourselves
    try {
      const r = await fetch("https://api.allorigins.win/raw?url=" + encodeURIComponent(rssUrl));
      const xml = await r.text();
      const doc = new DOMParser().parseFromString(xml, "text/xml");
      return [...doc.querySelectorAll("item")]
        .map((item) => {
          const enc = item.querySelector("enclosure");
          return (enc && enc.getAttribute("url")) || imgFrom(item.querySelector("description")?.textContent);
        })
        .filter(Boolean);
    } catch (e) { /* keep the static fallbacks */ }
    return [];
  };

  loadPins().then((urls) => {
    if (!urls.length) return;
    const pins = urls.slice(0, 6).map(upscale);
    const tiles = pinboard.querySelectorAll(".mood-tile");
    tiles.forEach((tile, i) => {
      if (pins[i]) {
        const img = tile.querySelector("img") || tile.appendChild(document.createElement("img"));
        img.loading = "lazy";
        img.alt = "";
        img.src = pins[i];
        tile.hidden = false;
      } else {
        // fewer than 10 pins on the board: hide the leftover slots
        tile.hidden = true;
      }
    });
  });
}

// ===== How I work: scroll-driven rotating wheel =====
// The .values-scroll track is taller than the viewport; while it's pinned, scroll
// progress rotates the wheel so each step rides the top half of the ellipse up to
// the apex, where its two-line title (line-height animated, like the hero titles)
// and description appear. Edit the four steps here:
const WHEEL_STEPS = [
  { a: "Listen", b: "first", d: "Understand the goal before touching a pixel." },
  { a: "Show the", b: "thinking", d: "Share the why, not just the what." },
  { a: "Sweat the", b: "details", d: "The last 1% is what makes it feel finished." },
  { a: "Ship with", b: "care", d: "Hand it off clean, tested and ready to live." },
];

const valuesScroll = document.querySelector(".values-scroll");
const wheelSvg = valuesScroll && valuesScroll.querySelector(".wheel-svg");
if (valuesScroll && wheelSvg) {
  const SP = 90;          // degrees between steps
  const CX = 340, CY = 380, R = 300; // ellipse geometry (matches the viewBox/arc)
  const LIM = 94;         // hide steps past this angle from the apex
  const LH_BASE = 1, LH_EXTRA = 0.65; // line-height: settled -> spread
  const N = WHEEL_STEPS.length;
  const NS = "http://www.w3.org/2000/svg";
  const smoother = (t) => t * t * t * (t * (6 * t - 15) + 10);
  const easeIO = (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);

  // build a dot + number ring for each step
  const dotsG = wheelSvg.querySelector(".wheel-dots");
  const nodes = WHEEL_STEPS.map((step, i) => {
    const g = document.createElementNS(NS, "g");
    const ring = document.createElementNS(NS, "circle");
    ring.setAttribute("r", "14"); ring.setAttribute("class", "wheel-ring");
    const dot = document.createElementNS(NS, "circle");
    dot.setAttribute("r", "4"); dot.setAttribute("class", "wheel-dot");
    const num = document.createElementNS(NS, "text");
    num.setAttribute("text-anchor", "middle"); num.setAttribute("class", "wheel-num");
    num.textContent = i + 1;
    g.append(ring, dot, num);
    dotsG.appendChild(g);
    return { g, ring, dot, num };
  });

  const active = wheelSvg.querySelector(".wheel-active");
  const apexRing = wheelSvg.querySelector(".wheel-apexring");
  const apexNum = wheelSvg.querySelector(".wheel-apexnum");
  const conn = wheelSvg.querySelector(".wheel-conn");
  const centre = valuesScroll.querySelector(".wheel-centre");
  const cTitle = valuesScroll.querySelector(".wheel-title");
  const cDesc = valuesScroll.querySelector(".wheel-desc");
  let shownIdx = -1;

  const render = (v) => {
    const cont = v * (N - 1);
    const idx = Math.floor(cont);
    const frac = cont - idx;
    const pos = cont >= N - 1 ? N - 1 : idx + smoother(Math.min(1, frac));

    let nearest = 0, nearAbs = 999;
    nodes.forEach((n, i) => {
      const deg = (pos - i) * SP;
      const a = Math.abs(deg);
      if (a > LIM) { n.g.style.display = "none"; }
      else {
        n.g.style.display = "";
        const rad = (deg * Math.PI) / 180;
        const x = CX + R * Math.sin(rad), y = CY - R * Math.cos(rad);
        const rx = CX + (R + 26) * Math.sin(rad), ry = CY - (R + 26) * Math.cos(rad);
        const fade = a <= 90 ? 1 : 1 - (a - 90) / (LIM - 90);
        n.g.setAttribute("opacity", Math.max(0, fade).toFixed(3));
        n.dot.setAttribute("cx", x.toFixed(1)); n.dot.setAttribute("cy", y.toFixed(1));
        n.ring.setAttribute("cx", rx.toFixed(1)); n.ring.setAttribute("cy", ry.toFixed(1));
        n.num.setAttribute("x", rx.toFixed(1)); n.num.setAttribute("y", (ry + 4).toFixed(1));
        const atApex = a < SP * 0.5;
        n.dot.setAttribute("opacity", atApex ? 0 : 1);
        n.ring.setAttribute("opacity", atApex ? 0 : 1);
        n.num.setAttribute("opacity", atApex ? 0 : 1);
      }
      if (a < nearAbs) { nearAbs = a; nearest = i; }
    });

    const closeness = 1 - Math.min(1, nearAbs / (SP * 0.5));
    const eased = easeIO(closeness);
    centre.style.opacity = closeness.toFixed(3);
    cTitle.style.lineHeight = reduceMotion ? 1 : (LH_BASE + (1 - eased) * LH_EXTRA).toFixed(3);
    apexNum.textContent = nearest + 1;
    active.setAttribute("opacity", closeness);
    apexRing.setAttribute("opacity", closeness);
    apexNum.setAttribute("opacity", closeness);
    conn.setAttribute("opacity", closeness);
    if (nearest !== shownIdx) {
      shownIdx = nearest;
      cTitle.innerHTML = `${WHEEL_STEPS[nearest].a}<br>${WHEEL_STEPS[nearest].b}`;
      cDesc.textContent = WHEEL_STEPS[nearest].d;
    }
  };

  // scroll drives a target 0..1; the wheel eases toward it for a weighted feel
  let target = 0, cur = 0, raf = null;
  const computeTarget = () => {
    const total = valuesScroll.offsetHeight - window.innerHeight;
    const scrolled = Math.min(Math.max(-valuesScroll.getBoundingClientRect().top, 0), Math.max(total, 0));
    target = total > 0 ? scrolled / total : 0;
  };
  const tick = () => {
    raf = null;
    cur += (target - cur) * 0.12;
    if (Math.abs(target - cur) < 0.0008 || reduceMotion) cur = target;
    render(cur);
    if (cur !== target) raf = requestAnimationFrame(tick);
  };
  const onValues = () => { computeTarget(); if (!raf) raf = requestAnimationFrame(tick); };
  window.addEventListener("scroll", onValues, { passive: true });
  window.addEventListener("resize", onValues);
  computeTarget();
  cur = target;
  render(cur);
}

// ===== Project hero: popup height = 55% of the frame (container) height =====
const projectFrame = document.querySelector(".project-frame");
if (projectFrame) {
  const setPopHeight = () => {
    const h = Math.round(projectFrame.getBoundingClientRect().height * 0.55);
    document.documentElement.style.setProperty("--pop-h", h + "px");
  };
  setPopHeight();
  window.addEventListener("resize", setPopHeight);
  window.addEventListener("load", setPopHeight);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(setPopHeight);
}

// ===== Project page: reveal the floating link only AFTER the hero/cover =====
// (keeps it from covering the category tabs on the first screen)
const projectHero = document.querySelector(".project-hero");
const viewBtn = document.querySelector(".view-website");
if (projectHero && viewBtn) {
  if ("IntersectionObserver" in window) {
    // show the button between the hero and the next-project section (so it never
    // covers the cover tabs above or the next-project title below)
    let heroVisible = true;
    let nextVisible = false;
    const updateBtn = () => viewBtn.classList.toggle("is-shown", !heroVisible && !nextVisible);
    new IntersectionObserver((entries) => {
      entries.forEach((e) => { heroVisible = e.isIntersecting; });
      updateBtn();
    }, { threshold: 0 }).observe(projectHero);
    const npSection = document.querySelector(".next-project");
    if (npSection) {
      new IntersectionObserver((entries) => {
        entries.forEach((e) => { nextVisible = e.isIntersecting; });
        updateBtn();
      }, { threshold: 0 }).observe(npSection);
    }
  } else {
    viewBtn.classList.add("is-shown");
  }
}

// ===== Project page: category tabs open on tap (hover handled by CSS) =====
// Lets touch users open a tab, and pins it open on click for pointer users.
const projectTabs = document.querySelectorAll(".project-tabs .ptab");
if (projectTabs.length) {
  projectTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const willOpen = !tab.classList.contains("is-open");
      projectTabs.forEach((t) => {
        t.classList.toggle("is-open", t === tab && willOpen);
        t.setAttribute("aria-expanded", String(t === tab && willOpen));
      });
    });
  });
  // tap/click outside the tabs closes any pinned panel
  document.addEventListener("click", (e) => {
    if (e.target.closest(".project-tabs")) return;
    projectTabs.forEach((t) => {
      t.classList.remove("is-open");
      t.setAttribute("aria-expanded", "false");
    });
  });
}

// ===== Project page: "Next project" — scroll fills the bar + zooms the frame =====
const nextProject = document.querySelector(".next-project");
if (nextProject && !reduceMotion) {
  const npTrack = nextProject.querySelector(".np-track");
  const npCard = nextProject.querySelector(".np-card");
  const npPercent = nextProject.querySelector(".np-percent");
  const npFill = nextProject.querySelector(".np-bar-fill");
  const npLerp = (a, b, t) => a + (b - a) * t;
  const docW = () => document.documentElement.clientWidth;
  const gutterPx = () => {
    const sec = document.querySelector(".project-section");
    return sec ? parseFloat(getComputedStyle(sec).paddingLeft) || 0 : 32;
  };
  let npTicking = false;
  let npNavigated = false;
  const renderNP = (allowNav) => {
    npTicking = false;
    const total = npTrack.offsetHeight - window.innerHeight;
    const top = npTrack.getBoundingClientRect().top;
    const scrolled = Math.min(Math.max(-top, 0), Math.max(total, 0));
    const p = total > 0 ? scrolled / total : 0;
    const z = Math.min(p / 0.85, 1); // image reaches fullscreen (+ bar 100%) at 85% of the track
    const startW = docW() - 2 * gutterPx();
    npCard.style.setProperty("--np-w", npLerp(startW, docW(), z).toFixed(1) + "px");
    npCard.style.setProperty("--np-h", npLerp(window.innerHeight * 0.8, window.innerHeight, z).toFixed(1) + "px");
    npCard.style.setProperty("--np-r", npLerp(24, 0, z).toFixed(1) + "px");
    npFill.style.width = (z * 100).toFixed(1) + "%";
    npPercent.textContent = Math.round(z * 100) + "%";
    // navigate as soon as the image is fullscreen (a hair past it)
    if (allowNav && z >= 1 && p >= 0.9 && !npNavigated) {
      const href = npCard.getAttribute("href");
      if (href && href !== "#") {
        npNavigated = true;
        // hand the fullscreen image to the next page so its cover continues without a cut
        try {
          const im = npCard.querySelector(".np-media img");
          if (im && im.src) sessionStorage.setItem("npCover", im.src);
        } catch (e) {}
        window.location.href = href;
      }
    }
  };
  const onNP = () => { if (!npTicking) { npTicking = true; requestAnimationFrame(() => renderNP(true)); } };
  window.addEventListener("scroll", onNP, { passive: true });
  window.addEventListener("resize", () => renderNP(false));
  renderNP(false);
}

// ===== Project page: zoom grid — 9 tiles zoom into the centre, then settle to one image =====
const zoomSection = document.querySelector(".zoom-section");
if (zoomSection && !reduceMotion) {
  const zTrack = zoomSection.querySelector(".zoom-track");
  const zGrid = zoomSection.querySelector(".zoom-grid");
  const zCenter = zoomSection.querySelector(".zoom-cell--center");
  const zLerp = (a, b, t) => a + (b - a) * t;
  const zClamp = (v) => Math.max(0, Math.min(1, v));
  const zEase = (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);

  // scroll-progress milestone: centre reaches full-screen, then holds there
  const A = 0.72; // centre fills the screen at 72% of the track, stays full to the end
  const BASE_R = 16; // visual corner radius at rest (eases to 0 at full-screen)

  // centre-cell scale needed to cover the viewport (100vh + 100vw), both sizes
  let zFull = 3;
  const zMeasure = () => {
    const cs = getComputedStyle(zGrid);
    const padX = parseFloat(cs.paddingLeft) || 0;
    const padY = parseFloat(cs.paddingTop) || 0;
    const gap = parseFloat(cs.columnGap || cs.gap) || 0;
    // resting cell size comes from the (now inset) grid box...
    const cellW = (zGrid.clientWidth - 2 * padX - 2 * gap) / 3;
    const cellH = (zGrid.clientHeight - 2 * padY - 2 * gap) / 3;
    if (cellW <= 0 || cellH <= 0) return;
    // ...but the centre must still cover the full viewport, not just the grid box
    zFull = Math.max(window.innerWidth / cellW, window.innerHeight / cellH) * 1.004;
  };

  let zTicking = false;
  const zRender = () => {
    zTicking = false;
    const total = zTrack.offsetHeight - window.innerHeight;
    const top = zTrack.getBoundingClientRect().top;
    const p = total > 0 ? zClamp(-top / total) : 0;

    let scale, visR, neighborO;
    if (p <= A) {
      const t = zEase(zClamp(p / A));
      scale = zLerp(1, zFull, t);
      visR = zLerp(BASE_R, 0, t);
      neighborO = 1 - zEase(zClamp(p / (A * 0.92))); // gone just before full-screen
    } else {
      // held full-screen until the track releases into the next section
      scale = zFull; visR = 0; neighborO = 0;
    }

    zGrid.style.setProperty("--zoom-scale", scale.toFixed(4));
    zGrid.style.setProperty("--zoom-neighbor-o", neighborO.toFixed(3));
    zCenter.style.setProperty("--zoom-center-r", (visR / scale).toFixed(2) + "px");
  };
  const onZoom = () => { if (!zTicking) { zTicking = true; requestAnimationFrame(zRender); } };
  zMeasure();
  window.addEventListener("scroll", onZoom, { passive: true });
  window.addEventListener("resize", () => { zMeasure(); zRender(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(zMeasure);
  zRender();
}

// ===== Project page: video play button starts the <video> (if present) =====
document.querySelectorAll(".video-play").forEach((btn) => {
  btn.addEventListener("click", () => {
    const card = btn.closest(".gallery-card");
    const video = card && card.querySelector("video");
    if (video) {
      video.play();
      video.setAttribute("controls", "");
      card.classList.add("is-playing");
    }
  });
});

// ===== Reveal on scroll =====
const revealEls = document.querySelectorAll(".reveal");
if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
  );
  revealEls.forEach((el) => observer.observe(el));
} else {
  revealEls.forEach((el) => el.classList.add("is-visible"));
}

// ===== Smooth (eased) wheel scrolling =====
// Gives the whole page a weighted, non-linear feel instead of the default
// 1:1 wheel jump. Desktop pointers only; touch + reduced-motion keep native.
const wantsSmooth =
  !reduceMotion &&
  window.matchMedia("(pointer: fine)").matches &&
  window.matchMedia("(hover: hover)").matches;

if (wantsSmooth) {
  const docEl = document.scrollingElement || document.documentElement;
  // we drive the easing ourselves, so disable the CSS smooth-scroll
  document.documentElement.style.scrollBehavior = "auto";
  const maxScroll = () => docEl.scrollHeight - window.innerHeight;
  const clamp = (v) => Math.max(0, Math.min(maxScroll(), v));
  let target = window.scrollY;
  let currentY = window.scrollY;
  let animating = false;

  const start = () => {
    if (!animating) {
      animating = true;
      requestAnimationFrame(tick);
    }
  };
  const tick = () => {
    currentY += (target - currentY) * 0.11; // lerp -> momentum / weight
    if (Math.abs(target - currentY) < 0.4) {
      currentY = target;
      animating = false;
    }
    window.scrollTo(0, currentY);
    if (animating) requestAnimationFrame(tick);
  };

  window.addEventListener(
    "wheel",
    (e) => {
      if (e.ctrlKey) return; // let pinch-zoom through
      e.preventDefault();
      const dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY; // lines -> px
      target = clamp(target + dy);
      start();
    },
    { passive: false }
  );

  // route in-page anchor links through the same easing
  document.querySelectorAll('a[href^="#"]').forEach((a) => {
    a.addEventListener("click", (e) => {
      const id = a.getAttribute("href");
      if (!id || id.length < 2) return;
      const el = document.querySelector(id);
      if (!el) return;
      e.preventDefault();
      target = clamp(el.getBoundingClientRect().top + window.scrollY);
      start();
    });
  });

  // keep the target in sync when scrolled by other means (keyboard, scrollbar)
  window.addEventListener(
    "scroll",
    () => {
      if (!animating) {
        target = currentY = window.scrollY;
      }
    },
    { passive: true }
  );
}
