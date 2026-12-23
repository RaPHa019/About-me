// The window: its size, the type that stretches with it, and the parts that behave like a phone.
const root = document.documentElement;
const $ = <T extends Element = HTMLElement>(q: string) => document.querySelector<T>(q);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const win = $('[data-win]')!;
const view = $('[data-view]')!;
const edges = [...document.querySelectorAll<HTMLElement>('[data-edge]')];
const out = $('[data-width]');
const WATCH = 198;
const PHONE = 402;

/* ── Type that fits ──────────────────────────────────────────────
   Roboto Flex goes from 25% to 151% wide. For every [data-fit] the width axis is solved so the
   line touches both sides; only when the axis runs out does the size change. Widths are measured
   once per text, so a drag never reads layout back. */
const AXIS = [25, 50, 75, 100, 125, 151];
interface Fit { el: HTMLElement; box: HTMLElement; widths: number[]; cap: number; share: number; per: number }
let fits: Fit[] = [];
const measure = () => {
  const probe = document.createElement('span');
  probe.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap;font-size:100px';
  document.body.append(probe);
  fits = [...document.querySelectorAll<HTMLElement>('[data-fit]')].map((el) => {
    const s = getComputedStyle(el);
    probe.textContent = el.textContent;
    probe.style.fontFamily = s.fontFamily;
    probe.style.fontWeight = s.fontWeight;
    probe.style.letterSpacing = '-.02em';
    const widths = AXIS.map((w) => {
      probe.style.fontStretch = `${w}%`;
      return probe.getBoundingClientRect().width - 0.5;
    });
    return { el, box: el.parentElement!, widths, cap: Number(el.dataset.fit) || Infinity, share: Number(el.dataset.share) || 0, per: Number(el.dataset.per) || Infinity };
  });
  probe.remove();
};
const fit = (h: number) => {
  const room = fits.map((f) => {
    const s = getComputedStyle(f.box);
    return f.box.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight);
  });
  fits.forEach((f, n) => {
    const w = room[n]! * 0.985;
    if (w <= 0) return;
    let size = Math.min(f.cap, f.share ? h * f.share : Infinity, w * f.per);
    const lo = f.widths[0]!;
    const hi = f.widths[AXIS.length - 1]!;
    size = Math.min(size, (w / lo) * 100);
    if ((hi * size) / 100 < w && f.share) size = (w / hi) * 100;
    const want = (w / size) * 100;
    let axis = 151;
    for (let i = 0; i < AXIS.length - 1; i++) {
      const a = f.widths[i]!;
      const b = f.widths[i + 1]!;
      if (want <= b) {
        axis = AXIS[i]! + (Math.max(0, want - a) / (b - a)) * (AXIS[i + 1]! - AXIS[i]!);
        break;
      }
    }
    f.el.style.fontSize = `${size}px`;
    f.el.style.fontStretch = `${axis}%`;
  });
};

/* ── Size ─────────────────────────────────────────────────────── */
const framed = () => root.classList.contains('framed');
const full = () => innerWidth - 32;
const mix = (a: number, b: number, k: number) => a + (b - a) * Math.min(1, Math.max(0, k));
let width = full();
/** null while the window fills the screen, so it keeps filling it when the browser is resized. */
let kept: number | null = null;

const draw = (w: number) => {
  width = w;
  const H = innerHeight - 66;
  const phoneH = Math.min(H, 2.120 * PHONE);
  const h = w < PHONE ? mix(WATCH * 1.220, phoneH, (w - WATCH) / (PHONE - WATCH - 60)) : mix(phoneH, H, (w - 480) / 420);
  root.style.setProperty('--win-w', `${w}px`);
  root.style.setProperty('--win-h', `${h}px`);
  root.style.setProperty('--win-r', `${w < 560 ? mix(58, 34, (w - PHONE) / 158) : mix(34, 18, (w - 560) / 400)}px`);
  root.style.setProperty('--case', `${mix(10, 0, (w - 560) / 200)}px`);
  if (out) out.textContent = `${Math.round(w)}`;
  edges[1]?.setAttribute('aria-valuenow', String(Math.round(w)));
  edges[1]?.setAttribute('aria-valuemax', String(full()));
  view.inert = w < 250;
  fit(h);
};

let anim = 0;
const springTo = (goal: number, then?: () => void) => {
  cancelAnimationFrame(anim);
  if (calm) {
    draw(goal);
    then?.();
    return;
  }
  let v = 0;
  let last = performance.now();
  const step = (t: number) => {
    const dt = Math.min(0.032, (t - last) / 1000);
    last = t;
    let w = width;
    for (let i = 0; i < 4; i++) {
      v += ((goal - w) * 130 - v * 17) * (dt / 4);
      w += v * (dt / 4);
    }
    if (Math.abs(goal - w) < 0.4 && Math.abs(v) < 4) {
      draw(goal);
      then?.();
      return;
    }
    draw(Math.max(170, Math.min(w, full() + 14)));
    anim = requestAnimationFrame(step);
  };
  anim = requestAnimationFrame(step);
};
const keep = (w: number) => {
  kept = w >= full() - 8 ? null : w;
  try {
    if (kept) sessionStorage.setItem('width', String(Math.round(kept)));
    else sessionStorage.setItem('width', 'full');
  } catch {}
};
const settle = (w: number) => {
  const goal = Math.max(WATCH, Math.min(full(), w));
  keep(goal);
  springTo(goal);
};
const used = () => root.classList.add('used');

for (const edge of edges) {
  const side = Number(edge.dataset.edge);
  let grab: number | null = null;
  edge.addEventListener('pointerdown', (e) => {
    cancelAnimationFrame(anim);
    grab = e.clientX * side - width / 2;
    edge.setPointerCapture(e.pointerId);
    root.classList.add('dragging');
    used();
  });
  edge.addEventListener('pointermove', (e) => {
    if (grab === null) return;
    let w = (e.clientX * side - grab) * 2;
    // Pulls back a little past each end.
    if (w > full()) w = full() + (w - full()) * 0.06;
    if (w < WATCH) w = WATCH - (WATCH - w) * 0.12;
    draw(Math.max(170, w));
  });
  const drop = () => {
    if (grab === null) return;
    grab = null;
    root.classList.remove('dragging');
    // Real devices pull gently.
    const near = [WATCH, PHONE, 834, full()].find((s) => Math.abs(s - width) < 26);
    settle(near ?? width);
  };
  edge.addEventListener('pointerup', drop);
  edge.addEventListener('pointercancel', drop);
  edge.addEventListener('keydown', (e) => {
    const by = { ArrowLeft: -40, ArrowDown: -40, ArrowRight: 40, ArrowUp: 40, PageDown: -200, PageUp: 200, Home: -9999, End: 9999 }[e.key];
    if (!by) return;
    e.preventDefault();
    used();
    settle((kept ?? full()) + by);
  });
}
document.querySelectorAll<HTMLElement>('[data-size]').forEach((b) =>
  b.addEventListener('click', () => {
    used();
    settle(Number(b.dataset.size) || full());
  }),
);
$('[data-watch]')?.addEventListener('click', () => settle(PHONE));

const relayout = () => {
  root.classList.toggle('framed', innerWidth >= 900);
  if (framed()) draw(Math.min(kept ?? full(), full()));
  else {
    root.removeAttribute('style');
    view.inert = false;
    fit(innerHeight);
  }
};
let seen = innerWidth;
addEventListener('resize', () => {
  // A phone's address bar changes the height all the time; the type should not jump with it.
  if (!framed() && innerWidth === seen && innerWidth < 900) return;
  seen = innerWidth;
  cancelAnimationFrame(anim);
  relayout();
});

/* First visit: the site arrives as a phone, then stretches to the whole screen. */
const boot = async () => {
  await Promise.race([document.fonts.load('900 100px "Roboto Flex Variable"'), new Promise((r) => setTimeout(r, 1500))]).catch(() => {});
  measure();
  let stored: string | null = null;
  try {
    stored = sessionStorage.getItem('width');
  } catch {}
  if (stored && stored !== 'full') kept = Number(stored) || null;
  const intro = framed() && !stored && !calm && !location.hash && !!$('[data-intro]');
  if (intro) {
    draw(PHONE);
    root.classList.add('ready');
    keep(full());
    setTimeout(() => width === PHONE && springTo(full()), 900);
  } else {
    relayout();
    root.classList.add('ready');
  }
  if (location.hash.length > 1) document.getElementById(location.hash.slice(1))?.scrollIntoView();
};
void boot();

/* ── Theme, clock, tabs ───────────────────────────────────────── */
$('[data-theme-toggle]')?.addEventListener('click', () => {
  const next = root.dataset.theme === 'light' ? 'dark' : 'light';
  root.dataset.theme = next;
  try {
    localStorage.setItem('theme', next);
  } catch {}
});

const clock = $('[data-clock]');
const hands = ['h', 'm', 's'].map((k) => $<SVGElement>(`[data-hand="${k}"]`));
const tick = () => {
  const d = new Date();
  const [h, m, s] = [d.getHours(), d.getMinutes(), d.getSeconds()] as const;
  if (clock) clock.textContent = `${h}:${String(m).padStart(2, '0')}`;
  [(h % 12) * 30 + m / 2, m * 6 + s / 10, s * 6].forEach((a, i) => hands[i]?.setAttribute('transform', `rotate(${a} 50 50)`));
};
tick();
setInterval(tick, 1000);

const tabs = [...document.querySelectorAll<HTMLAnchorElement>('[data-tab]')];
const marks = tabs.map((t) => document.getElementById(t.dataset.tab!));
if (marks[0]) {
  const where = () => {
    const line = (framed() ? win.getBoundingClientRect().top : 0) + innerHeight * 0.4;
    let on = 0;
    marks.forEach((m, i) => m && m.getBoundingClientRect().top < line && (on = i));
    tabs.forEach((t, i) => (i === on ? t.setAttribute('aria-current', 'true') : t.removeAttribute('aria-current')));
  };
  view.addEventListener('scroll', where, { passive: true });
  addEventListener('scroll', where, { passive: true });
  where();
}
