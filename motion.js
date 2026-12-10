// Reveal the text when a project enters the viewport.
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const observer = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (!entry.isIntersecting || reducedMotion.matches) continue;
    entry.target.querySelector(".project-info").animate(
      [{ transform: "translateY(12px)", opacity: 0.65 }, { transform: "none", opacity: 1 }],
      { duration: 320, easing: "ease-out" }
    );
  }
}, { threshold: 0.55 });
document.querySelectorAll(".project").forEach(project => observer.observe(project));

const projects = [...document.querySelectorAll(".project")];
const index = document.querySelector(".work-index");
const backTop = document.querySelector(".back-top");
const markers = projects.map(project => {
  const link = document.createElement("a");
  link.href = "#" + project.id;
  const label = document.createElement("span");
  label.textContent = project.querySelector("h2").textContent;
  link.setAttribute("aria-label", label.textContent);
  link.append(label);
  index.append(link);
  return link;
});

let current = -1;
function updatePosition() {
  backTop.hidden = window.scrollY < 1;
  const middle = window.innerHeight / 2;
  const active = projects.findIndex(project => {
    const rect = project.getBoundingClientRect();
    return rect.top <= middle && rect.bottom > middle;
  });
  if (active === current) return;
  markers[current]?.removeAttribute("aria-current");
  markers[active]?.setAttribute("aria-current", "location");
  index.hidden = active < 0;
  current = active;
}
window.addEventListener("scroll", updatePosition, { passive: true });
window.addEventListener("resize", updatePosition);
window.addEventListener("pageshow", updatePosition);
updatePosition();

// Suspend snapping during animated travel so intermediate stops cannot pull it back.
let navigationFrame = 0;
function stopNavigation() {
  if (!navigationFrame) return;
  cancelAnimationFrame(navigationFrame);
  navigationFrame = 0;
  document.documentElement.classList.remove("navigating");
}

for (const type of ["touchstart", "keydown", "pointerdown", "popstate", "resize"]) {
  window.addEventListener(type, stopNavigation, { passive: true });
}

function travelTo(end, onArrival) {
  stopNavigation();
  const start = window.scrollY;
  const distance = end - start;
  const screens = Math.abs(distance) / window.innerHeight;
  const duration = reducedMotion.matches
    ? Math.min(850, 440 + 100 * screens)
    : Math.min(1350, 700 + 200 * screens);
  let started;
  document.documentElement.classList.add("navigating");

  function move(now) {
    started ??= now;
    const progress = distance === 0 ? 1 : Math.min(1, (now - started) / duration);
    const eased = (1 - Math.cos(Math.PI * progress)) / 2;
    window.scrollTo(0, start + distance * eased);
    if (progress < 1) {
      navigationFrame = requestAnimationFrame(move);
      return;
    }
    stopNavigation();
    onArrival?.();
    updatePosition();
  }
  navigationFrame = requestAnimationFrame(move);
}

document.addEventListener("click", event => {
  const link = event.target.closest('a[href^="#"]');
  if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey ||
      event.ctrlKey || event.shiftKey || event.altKey) return;
  const target = document.getElementById(link.hash.slice(1));
  if (!target) return;
  event.preventDefault();
  const end = target === document.body ? 0 : window.scrollY + target.getBoundingClientRect().top;
  travelTo(end, () => {
    if (location.hash !== link.hash) history.pushState(null, "", link.hash);
    if (!index.contains(link)) {
      target.tabIndex = -1;
      target.focus({preventScroll:true});
    }
  });
});

// Treat the momentum events from one trackpad swipe as a single page turn.
const stops = [...document.querySelectorAll(".cover, #about, .project, footer")];
let lastWheel = 0;
let direction = 0;
let accumulated = 0;
let turned = false;
window.addEventListener("wheel", event => {
  if (event.ctrlKey || event.shiftKey || event.defaultPrevented || reducedMotion.matches ||
      Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;

  const now = performance.now();
  const sign = Math.sign(event.deltaY);
  const reversed = sign !== direction;
  if (reversed || now - lastWheel > 170) {
    accumulated = 0;
    turned = false;
  }
  lastWheel = now;
  direction = sign;
  event.preventDefault();
  if (turned || (navigationFrame && !reversed)) return;
  accumulated += Math.abs(event.deltaY) * (event.deltaMode === 0 ? 1 : 16);
  if (accumulated < 10) return;

  const y = window.scrollY;
  const max = document.documentElement.scrollHeight - innerHeight;
  const positions = stops.map(section => Math.min(max, y + section.getBoundingClientRect().top));
  const next = sign > 0 ? positions.find(top => top > y + 1) : positions.reverse().find(top => top < y - 1);
  if (next === undefined) return;
  turned = true;
  travelTo(y + sign * Math.min(Math.abs(next - y), innerHeight));
}, { passive: false });
