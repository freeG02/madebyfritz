// ===== Footer year =====
const currentYear = new Date().getFullYear();
document.getElementById("year").textContent = currentYear;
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
