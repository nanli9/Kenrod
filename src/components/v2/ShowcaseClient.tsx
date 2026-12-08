'use client';

import Image from 'next/image';
import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { useInView } from '@/components/motion/useInView';

// The homepage: the lineup told in pictures and short lines, product-page
// style. The 940vh scroll through the machine that used to be the homepage is
// at /3d, linked from the hero and from "Inside". Both pages keep the same
// section ids (#products, #about, #contact), so the header's nav works on both.

const IMG = '/images/v2';
const PHOTOS = '/images/products';

// The G60, because the teardown the hero links to is the G60's insides. The
// room shot is Kenrod's 7680x5120 original, cut to 3840 wide; the band is a
// slice through the table and chairs.
const HERO_SRC = `${IMG}/g60-room-hero.jpg`;
const HERO_POS = '50% 70%';

// TODO: the store URL. Until there is one, every model's primary button is
// "Talk to sales", rather than a Buy button that goes nowhere.
const STORE_URL: string | null = null;

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const easeOut = (x: number) => 1 - Math.pow(1 - x, 3);

// Calls `apply` with how far the element is through its scroll, on each frame
// the page scrolled, and only while the element is on screen: an
// IntersectionObserver attaches the listener on the way in and drops it on the
// way out. 'pin' measures through a sticky section (0 when it pins, 1 when it
// lets go); 'pass' measures an element crossing the viewport (0 as its top
// enters at the bottom, 1 as its bottom leaves at the top). With reduced
// motion it is called once with the resting value and never again.
function useScrollProgress(
  ref: RefObject<HTMLElement | null>,
  apply: (p: number) => void,
  mode: 'pin' | 'pass',
) {
  const fn = useRef(apply);
  useEffect(() => {
    fn.current = apply;
  });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      fn.current(mode === 'pin' ? 1 : 0.5);
      return;
    }
    let raf = 0;
    let listening = false;
    const run = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight;
      if (mode === 'pin') {
        const span = r.height - vh;
        fn.current(span > 0 ? clamp01(-r.top / span) : 1);
      } else {
        fn.current(clamp01((vh - r.top) / (vh + r.height)));
      }
    };
    const request = () => {
      if (!raf) raf = requestAnimationFrame(run);
    };
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !listening) {
        window.addEventListener('scroll', request, { passive: true });
        listening = true;
        request();
      } else if (!e.isIntersecting && listening) {
        window.removeEventListener('scroll', request);
        listening = false;
      }
    });
    io.observe(el);
    window.addEventListener('resize', request);
    run();
    return () => {
      io.disconnect();
      window.removeEventListener('scroll', request);
      window.removeEventListener('resize', request);
      cancelAnimationFrame(raf);
    };
  }, [ref, mode]);
}

function Reveal({
  children,
  className = '',
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  const { ref, inView } = useInView<HTMLDivElement>(0.15);
  return (
    <div
      ref={ref}
      className={`v2-reveal ${inView ? 'is-inview' : ''} ${className}`}
      style={delay ? { transitionDelay: `${delay}ms` } : undefined}
    >
      {children}
    </div>
  );
}

// Lines up with the header's own container (max-w-7xl, px-4/6/8), so the
// carousel starts at the same left edge as the headline above it. Below xl it
// bleeds off the right edge, which on a narrow screen says "there is more".
// From xl the track is the container itself (80rem less its 2rem gutters) and
// three cards fill it exactly, so on a wide monitor the row is as far from
// the right edge as from the left instead of indented on one side only.
const GUTTER =
  'px-4 sm:px-6 lg:px-8 scroll-px-4 sm:scroll-px-6 lg:scroll-px-8 xl:mx-auto xl:max-w-[76rem] xl:px-0 xl:scroll-px-0';
const CARD_W = 'xl:w-[calc((100%-2.5rem)/3)]';

function Hero() {
  const t = useTranslations('v2');
  const band = useRef<HTMLDivElement>(null);
  const drift = useRef<HTMLDivElement>(null);

  // The photo drifts slower than the page as the band crosses the screen, so
  // the band reads as a window onto the table rather than a picture of it.
  useScrollProgress(
    band,
    (p) => {
      if (drift.current) drift.current.style.transform = `translate3d(0, ${(p - 0.5) * 16}%, 0)`;
    },
    'pass',
  );

  return (
    <section className="relative overflow-hidden bg-void pb-16 pt-28 text-smoke md:pb-24 md:pt-36">
      <div className="mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8">
        <p className="v2-rise text-lg font-semibold text-mute md:text-2xl">{t('hero_eyebrow')}</p>
        <h1
          className="v2-rise mx-auto mt-2 max-w-5xl text-balance text-5xl font-semibold tracking-[-0.015em] md:text-7xl lg:text-8xl"
          style={{ animationDelay: '120ms' }}
        >
          {t('hero_title')}
        </h1>
        <p
          className="v2-rise mt-5 text-lg text-smoke/75 md:text-2xl"
          style={{ animationDelay: '240ms' }}
        >
          {t('hero_tagline')}
        </p>
        <div
          className="v2-rise mt-8 flex flex-wrap items-center justify-center gap-x-7 gap-y-3"
          style={{ animationDelay: '360ms' }}
        >
          <a
            href="#products"
            className="inline-flex h-11 items-center rounded-full bg-acid px-7 text-[15px] font-medium text-void transition-colors hover:bg-smoke"
          >
            {t('explore')}
          </a>
          <a href="#contact" className="text-[15px] text-acid hover:underline">
            {t('talk')} <span aria-hidden>›</span>
          </a>
        </div>
      </div>

      {/* A band, edge to edge. The S300 photos are 3:4 portraits, so the band
          is a horizontal slice of one, and HERO_POS picks which slice. The
          fades top and bottom melt it into the section instead of boxing it. */}
      <div
        ref={band}
        className="relative mt-12 h-[64vh] max-h-[760px] min-h-[420px] w-full overflow-hidden md:mt-16"
      >
        {/* Overscanned 10% top and bottom, which is the room the drift moves in.
            The drift is on this wrapper and the settle-in is on the image:
            both are transforms, and on one element the animation's held end
            state would override the drift. */}
        <div ref={drift} className="absolute inset-x-0 -inset-y-[10%] will-change-transform">
          <Image
            src={HERO_SRC}
            alt={t('g60_name')}
            fill
            priority
            sizes="100vw"
            className="v2-settle object-cover"
            style={{ objectPosition: HERO_POS, animationDelay: '200ms' }}
          />
        </div>
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-void via-transparent via-25% to-void"
        />
      </div>

      <p className="v2-rise mt-8 text-center" style={{ animationDelay: '600ms' }}>
        {/* prefetch off on both links to the 3D page: prefetching it in
            production carries its preload hints along, and the browser then
            downloads the 4 MB model for a visitor who has not asked for it. */}
        <Link
          href="/3d"
          prefetch={false}
          className="text-[15px] text-mute transition-colors hover:text-smoke"
        >
          {t('teardown')} <span aria-hidden>›</span>
        </Link>
      </p>
    </section>
  );
}

// A muted clip that plays only while it is on screen. preload="none" with a
// poster, so nothing is downloaded until it first scrolls into view. Without
// `loop` it plays through once and holds its last frame. With reduced motion
// it stays on its poster.
function InViewVideo({
  src,
  poster,
  className,
  loop = true,
}: {
  src: string;
  poster: string;
  className: string;
  loop?: boolean;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = ref.current;
    if (!v || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    // Autoplay is allowed only while muted, and React does not always reflect
    // the `muted` prop onto the element, so set it before the first play().
    v.muted = true;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          if (!v.ended) v.play().catch(() => {});
        } else v.pause();
      },
      { threshold: 0.4 },
    );
    io.observe(v);
    return () => io.disconnect();
  }, []);
  return (
    <video
      ref={ref}
      src={src}
      poster={poster}
      muted
      loop={loop}
      playsInline
      preload="none"
      aria-hidden
      className={className}
    />
  );
}

// `src` is the still: the photo, or a video's poster. `body` adds a third line,
// `${key}_text`, under the title.
type Highlight = {
  key: string;
  src: string;
  video?: string;
  render?: boolean;
  body?: boolean;
  pos?: string;
};

const HIGHLIGHTS: Highlight[] = [
  // Kenrod's own clip: a drone folds into the G60's four-rotor shuffle, which
  // is what "rotary-wing" in the hero means. Cut square around the mechanism.
  { key: 'h0', src: `${IMG}/g60-rotor-poster.jpg`, video: '/videos/g60-rotor.mp4' },
  { key: 'h1', src: `${IMG}/s300-watercube.jpg`, pos: '50% 60%' },
  { key: 'h2', src: `${IMG}/g60-one-touch.jpg`, pos: '50% 60%' },
  { key: 'h3', src: `${IMG}/g60-folding-scene.jpg`, pos: '50% 70%' },
  { key: 'h4', src: `${IMG}/s300-dining-scene.jpg`, pos: '50% 60%' },
  { key: 'h5', src: `${IMG}/g60-quiet-core.jpg`, pos: '50% 60%' },
  { key: 'h6', src: `${IMG}/factory-building.jpg`, pos: '28% 50%', body: true },
];


function Highlights() {
  const t = useTranslations('v2');
  const track = useRef<HTMLDivElement>(null);
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(false);

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    // Two booleans rather than one object, so a scroll event that changes
    // neither does not re-render the carousel.
    const update = () => {
      setAtStart(el.scrollLeft < 8);
      setAtEnd(el.scrollLeft + el.clientWidth > el.scrollWidth - 8);
    };
    update();
    el.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      el.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, []);

  const step = (dir: 1 | -1) => {
    const el = track.current;
    if (!el) return;
    const card = el.querySelector<HTMLElement>('[data-card]');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollBy({
      left: dir * (card ? card.offsetWidth + 20 : el.clientWidth * 0.8),
      behavior: reduced ? 'auto' : 'smooth',
    });
  };

  return (
    <section className="bg-void py-20 text-smoke md:py-28">
      <Reveal className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <h2 className="text-4xl font-semibold tracking-[-0.015em] md:text-6xl">
          {t('highlights_title')}
        </h2>
      </Reveal>

      <div
        ref={track}
        role="region"
        aria-label={t('highlights_title')}
        tabIndex={0}
        // overflow-y-hidden is load-bearing: an overflow-x scroller computes its
        // other axis to auto, and any vertical overflow at all (a hover zoom, a
        // card mid-reveal) then makes the row a vertical scroller that latches
        // a trackpad gesture and stops the page under the pointer.
        className={`no-scrollbar mt-10 flex snap-x snap-mandatory gap-5 overflow-x-auto overflow-y-hidden overscroll-x-contain pb-4 outline-none focus-visible:ring-2 focus-visible:ring-acid/60 md:mt-14 ${GUTTER}`}
      >
        {HIGHLIGHTS.map((h, i) => (
          <Reveal key={h.key} delay={Math.min(i, 3) * 90} className={`v2-reveal-x shrink-0 snap-start ${CARD_W}`}>
            <article
              data-card
              className="group relative h-[480px] w-[300px] overflow-hidden rounded-[28px] bg-void-raised text-smoke ring-1 ring-inset ring-white/10 md:h-[600px] md:w-[380px] xl:w-full"
            >
              {h.video ? (
                // Like the CAD renders, the clip sits in the space under the
                // title instead of behind it, centred, its top and bottom
                // edges faded into the card.
                <div className="absolute inset-x-0 bottom-0 top-[22%] flex items-center">
                  <InViewVideo
                    src={h.video}
                    poster={h.src}
                    className="aspect-square w-full object-cover transition-transform duration-700 ease-out [mask-image:linear-gradient(to_bottom,transparent,black_14%,black_86%,transparent)] group-hover:scale-[1.04]"
                  />
                </div>
              ) : h.render ? (
                <Image
                  src={h.src}
                  alt=""
                  fill
                  sizes="(min-width: 1280px) 400px, 380px"
                  className="object-contain object-bottom p-6 pb-10 transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                />
              ) : (
                <>
                  <Image
                    src={h.src}
                    alt=""
                    fill
                    sizes="(min-width: 1280px) 400px, 380px"
                    className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                    style={{ objectPosition: h.pos }}
                  />
                  <div
                    aria-hidden
                    className="absolute inset-0 bg-gradient-to-b from-black/75 via-black/20 to-transparent"
                  />
                </>
              )}
              <div className="relative p-7 md:p-8">
                <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-smoke/65">
                  {t(`${h.key}_eyebrow`)}
                </p>
                <h3 className="mt-2.5 text-[24px] font-semibold leading-[1.15] tracking-[-0.01em] md:text-[28px]">
                  {t(`${h.key}_title`)}
                </h3>
                {h.body && (
                  <p className="mt-3 text-[15px] leading-snug text-smoke/80 md:text-[17px]">
                    {t(`${h.key}_text`)}
                  </p>
                )}
              </div>
            </article>
          </Reveal>
        ))}
      </div>

      <div className="mx-auto mt-4 flex max-w-7xl justify-end gap-3 px-4 sm:px-6 lg:px-8">
        {([-1, 1] as const).map((dir) => (
          <button
            key={dir}
            type="button"
            onClick={() => step(dir)}
            disabled={dir < 0 ? atStart : atEnd}
            aria-label={dir < 0 ? t('prev') : t('next')}
            className="grid h-9 w-9 place-items-center rounded-full bg-white/10 text-smoke transition-colors hover:bg-white/20 disabled:opacity-30 disabled:hover:bg-white/10"
          >
            <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={1.8}>
              <path d={dir < 0 ? 'M10 3 5 8l5 5' : 'M6 3l5 5-5 5'} strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        ))}
      </div>
    </section>
  );
}

const MODELS = [
  { key: 's300', imgs: [`${IMG}/s300-watercube.jpg`, `${IMG}/s300-walnut.jpg`] },
  { key: 's90', imgs: [`${PHOTOS}/product-6.jpg`, `${PHOTOS}/product-1.jpg`] },
  { key: 'g60', imgs: [`${IMG}/g60-dining.jpg`, `${IMG}/g60-folding.jpg`] },
] as const;

function ModelCard({ model, index }: { model: (typeof MODELS)[number]; index: number }) {
  const t = useTranslations('v2');
  const [variant, setVariant] = useState(0);
  const k = model.key;

  return (
    <Reveal delay={index * 120} className="flex flex-col">
      {/* Both variants stay mounted and cross-fade, so switching is instant
          after the first view and the frame never collapses while one loads. */}
      <div className="relative aspect-[4/5] overflow-hidden rounded-[24px] bg-graphite-raised">
        {model.imgs.map((src, i) => (
          <Image
            key={src}
            src={src}
            alt={`${t(`${k}_name`)} · ${t(`${k}_v${i + 1}`)}`}
            fill
            sizes="(max-width: 768px) 100vw, 33vw"
            className={`object-cover transition-opacity duration-500 ${
              variant === i ? 'opacity-100' : 'opacity-0'
            }`}
            aria-hidden={variant !== i}
          />
        ))}
      </div>

      <div
        role="radiogroup"
        aria-label={t(`${k}_name`)}
        className="mt-5 inline-flex self-center rounded-full bg-white/[0.08] p-1"
      >
        {[0, 1].map((i) => (
          <button
            key={i}
            type="button"
            role="radio"
            aria-checked={variant === i}
            onClick={() => setVariant(i)}
            className={`h-8 rounded-full px-4 text-[13px] transition-colors ${
              variant === i ? 'bg-smoke text-void' : 'text-smoke/60 hover:text-smoke'
            }`}
          >
            {t(`${k}_v${i + 1}`)}
          </button>
        ))}
      </div>

      <div className="mt-6 text-center">
        <h3 className="text-3xl font-semibold tracking-[-0.015em] md:text-4xl">{t(`${k}_name`)}</h3>
        <p className="mt-2 text-[17px] text-smoke/65">{t(`${k}_tagline`)}</p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-3">
          {STORE_URL ? (
            <>
              <a
                href={STORE_URL}
                className="inline-flex h-10 items-center rounded-full bg-smoke px-6 text-[15px] font-medium text-void transition-colors hover:bg-acid"
              >
                {t('buy')}
              </a>
              <a href="#contact" className="text-[15px] text-acid hover:underline">
                {t('talk')} <span aria-hidden>›</span>
              </a>
            </>
          ) : (
            <a
              href="#contact"
              className="inline-flex h-10 items-center rounded-full bg-smoke px-6 text-[15px] font-medium text-void transition-colors hover:bg-acid"
            >
              {t('talk')}
            </a>
          )}
        </div>
      </div>

      <ul className="mt-8 space-y-4 border-t border-white/10 pt-8">
        {[1, 2, 3, 4].map((n) => (
          <li key={n} className="flex items-start gap-3 text-[15px] leading-snug text-smoke/80">
            <svg viewBox="0 0 20 20" className="mt-px h-5 w-5 shrink-0" fill="none" aria-hidden>
              <circle cx="10" cy="10" r="9" stroke="currentColor" strokeOpacity={0.25} />
              <path d="m6.5 10.2 2.3 2.3 4.7-4.9" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            {t(`${k}_f${n}`)}
          </li>
        ))}
      </ul>
    </Reveal>
  );
}

function Lineup() {
  const t = useTranslations('v2');
  return (
    <section id="products" className="v2-fade-graphite scroll-mt-16 py-20 text-smoke md:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <h2 className="text-4xl font-semibold tracking-[-0.015em] md:text-6xl">{t('lineup_title')}</h2>
        </Reveal>
        <div className="mt-12 grid gap-16 md:mt-16 md:grid-cols-3 md:gap-8 lg:gap-12">
          {MODELS.map((m, i) => (
            <ModelCard key={m.key} model={m} index={i} />
          ))}
        </div>
      </div>
    </section>
  );
}

// Vertical centre of each layer in inside-exploded.png, as a percentage of the
// image's height. Measured from the sprite placements in the Blender demo's
// sprites_web.json after cropping, so the labels sit on the parts and not near
// them. Order is top to bottom, which is also layer 1..8.
const LAYER_Y = [13.1, 33.1, 45.0, 54.9, 65.3, 75.2, 85.6, 95.8];

function Inside() {
  const t = useTranslations('v2');
  const ts = useTranslations('scroll_scene');
  const sec = useRef<HTMLElement>(null);
  const art = useRef<HTMLDivElement>(null);
  const labels = useRef<(HTMLLIElement | null)[]>([]);

  useScrollProgress(
    sec,
    (p) => {
      if (art.current) {
        const k = easeOut(clamp01(p / 0.3));
        art.current.style.transform = `scale(${0.86 + 0.14 * k})`;
        art.current.style.opacity = String(0.2 + 0.8 * k);
      }
      labels.current.forEach((l, i) => {
        if (!l) return;
        const a = easeOut(clamp01((p - 0.22 - i * 0.07) / 0.08));
        l.style.opacity = String(a);
        l.style.transform = `translate(${(1 - a) * 12}px, -50%)`;
      });
    },
    'pin',
  );

  return (
    <section ref={sec} className="relative bg-void text-smoke" style={{ height: '280vh' }}>
      <div className="sticky top-0 h-screen overflow-hidden">
        <div className="mx-auto grid h-full max-w-7xl grid-rows-[auto_minmax(0,1fr)] items-center gap-6 px-4 pb-8 pt-20 sm:px-6 lg:grid-cols-[1fr_1.1fr] lg:grid-rows-1 lg:px-8 lg:py-0">
          <Reveal>
            <p className="text-sm font-semibold text-acid md:text-base">{t('inside_eyebrow')}</p>
            <h2 className="mt-2 text-4xl font-semibold tracking-[-0.015em] md:text-6xl">
              {t('inside_title')}
            </h2>
            <p className="mt-4 max-w-md text-base text-mute md:mt-6 md:text-xl">{t('inside_text')}</p>
            <Link
              href="/3d"
              prefetch={false}
              className="mt-5 inline-block text-[15px] text-acid hover:underline md:mt-8"
            >
              {t('teardown')} <span aria-hidden>›</span>
            </Link>
          </Reveal>

          <div className="flex h-full min-h-0 items-center justify-start sm:justify-center lg:justify-start lg:pl-8">
            <div
              ref={art}
              className="relative aspect-[806/2124] h-full max-h-[78vh] origin-center will-change-transform"
            >
              <Image
                src={`${IMG}/inside-exploded.png`}
                alt={t('inside_title')}
                fill
                sizes="(max-width: 1024px) 40vw, 300px"
                className="object-contain"
              />
              <ol>
                {LAYER_Y.map((y, i) => (
                  <li
                    key={i}
                    ref={(n) => {
                      labels.current[i] = n;
                    }}
                    className="absolute left-full flex items-center gap-2 opacity-0 md:gap-3"
                    style={{ top: `${y}%`, transform: 'translate(12px, -50%)' }}
                  >
                    <span aria-hidden className="h-px w-5 bg-white/30 md:w-14" />
                    {/* An explicit width, not a max: hung off the right edge of a narrow
                        box, an auto-width label gets no room and wraps one
                        character per line. */}
                    <span className="w-32 text-[11px] leading-tight text-smoke/85 sm:w-auto sm:whitespace-nowrap md:text-sm">
                      {ts(`layer${i + 1}_title`)}
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Why() {
  const t = useTranslations('v2');
  return (
    <section id="about" className="v2-fade-graphite scroll-mt-16 py-20 text-smoke md:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <h2 className="text-4xl font-semibold tracking-[-0.015em] md:text-6xl">{t('why_title')}</h2>
        </Reveal>
        <div className="mt-12 grid gap-5 sm:grid-cols-2 md:mt-16 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((n, i) => (
            <Reveal key={n} delay={(i % 3) * 100}>
              <div className="h-full rounded-[24px] bg-graphite-raised p-8 md:p-10">
                <h3 className="text-2xl font-semibold tracking-[-0.015em] md:text-[28px]">
                  {t(`w${n}_title`)}
                </h3>
                <p className="mt-3 text-[17px] leading-relaxed text-smoke/65">{t(`w${n}_text`)}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

// On large screens a bento: the tall assembly-hall shot down the left, the
// production line across the bottom two columns. Below lg, plain 4:3 tiles.
const FACTORY_PHOTOS = [
  { key: 'f4', src: `${IMG}/factory-line-tall.jpg`, span: 'lg:row-span-2' },
  { key: 'f2', src: `${IMG}/factory-moulding.jpg`, span: '' },
  { key: 'f3', src: `${IMG}/factory-showroom.jpg`, span: '' },
  { key: 'f1', src: `${IMG}/factory-line.jpg`, span: 'lg:col-span-2' },
];

function Factory() {
  const t = useTranslations('v2');
  return (
    <section id="factory" className="scroll-mt-16 bg-void py-20 text-smoke md:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <p className="text-sm font-semibold text-acid md:text-base">{t('factory_eyebrow')}</p>
          <h2 className="mt-2 text-4xl font-semibold tracking-[-0.015em] md:text-6xl">
            {t('factory_title')}
          </h2>
          <p className="mt-4 max-w-2xl text-base text-mute md:mt-6 md:text-xl">{t('factory_text')}</p>
        </Reveal>

        {/* The clean opening shot of Kenrod's own factory film, before the
            Alibaba overlays start: a tilt down the new plant to the sign. It
            plays once and rests on the sign. */}
        <Reveal className="mt-12 md:mt-16">
          <figure className="relative aspect-[4/3] overflow-hidden rounded-[28px] bg-void-raised ring-1 ring-inset ring-white/10 sm:aspect-[16/9] lg:aspect-[21/9]">
            <InViewVideo
              src="/videos/factory-building.mp4"
              poster={`${IMG}/factory-building-poster.jpg`}
              loop={false}
              className="absolute inset-0 h-full w-full object-cover object-[50%_70%]"
            />
            <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-6 pb-5 pt-16 text-[15px] font-medium md:px-8 md:pb-6">
              {t('factory_video_caption')}
            </figcaption>
          </figure>
        </Reveal>

        <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:auto-rows-[300px] lg:grid-cols-3">
          {FACTORY_PHOTOS.map((f, i) => (
            <Reveal key={f.key} delay={i * 90} className={f.span}>
              <figure className="relative aspect-[4/3] h-full overflow-hidden rounded-[24px] bg-void-raised lg:aspect-auto">
                <Image
                  src={f.src}
                  alt={t(f.key)}
                  fill
                  sizes="(min-width: 1024px) 66vw, (min-width: 640px) 50vw, 100vw"
                  className="object-cover"
                />
                <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-6 pb-4 pt-12 text-[15px] font-medium">
                  {t(f.key)}
                </figcaption>
              </figure>
            </Reveal>
          ))}
        </div>

        <div className="mt-16 grid gap-x-8 gap-y-10 sm:grid-cols-2 md:mt-20 lg:grid-cols-4">
          {[1, 2, 3, 4].map((n, i) => (
            <Reveal key={n} delay={i * 90}>
              <div className="h-full border-t border-white/10 pt-6">
                <svg viewBox="0 0 20 20" className="h-5 w-5 text-acid" fill="none" aria-hidden>
                  <circle cx="10" cy="10" r="9" stroke="currentColor" strokeOpacity={0.4} />
                  <path d="m6.5 10.2 2.3 2.3 4.7-4.9" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <h3 className="mt-4 text-xl font-semibold tracking-[-0.01em]">{t(`factory_a${n}_title`)}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-smoke/65">{t(`factory_a${n}_text`)}</p>
              </div>
            </Reveal>
          ))}
        </div>

        <Reveal className="mt-12">
          <a href="#contact" className="text-[15px] text-acid hover:underline">
            {t('factory_cta')} <span aria-hidden>›</span>
          </a>
        </Reveal>
      </div>
    </section>
  );
}

function Contact() {
  const t = useTranslations('v2');
  const c = useTranslations('contact');
  const locale = useLocale();
  // Amap for Chinese visitors, Google Maps otherwise. Both search the Chinese
  // address, which is the form either service resolves for a street in Guali.
  const query = encodeURIComponent(c('map_query'));
  const map =
    locale === 'zh'
      ? `https://uri.amap.com/search?keyword=${query}`
      : `https://www.google.com/maps/search/?api=1&query=${query}`;

  const cards = [
    {
      label: t('contact_email_label'),
      value: c('email_address'),
      href: `mailto:${c('email_address')}`,
      cta: t('contact_email_cta'),
    },
    {
      label: t('contact_phone_label'),
      value: c('phone'),
      href: `tel:${c('phone').replace(/[^\d+]/g, '')}`,
      cta: t('contact_phone_cta'),
    },
    {
      label: t('contact_visit_label'),
      value: c('address'),
      href: map,
      cta: t('contact_visit_cta'),
      external: true,
    },
  ];

  return (
    <section id="contact" className="scroll-mt-16 bg-void py-20 text-smoke md:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <h2 className="text-4xl font-semibold tracking-[-0.015em] md:text-6xl">{t('contact_title')}</h2>
          <p className="mt-4 max-w-xl text-lg text-mute md:mt-6 md:text-xl">{t('contact_text')}</p>
        </Reveal>
        <div className="mt-12 grid gap-5 md:mt-16 md:grid-cols-3">
          {cards.map((k, i) => (
            <Reveal key={k.label} delay={i * 100}>
              <a
                href={k.href}
                {...(k.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                className="group flex h-full flex-col rounded-[24px] border border-white/10 bg-void-raised p-8 transition-colors hover:border-white/30 md:p-10"
              >
                <span className="text-sm font-semibold text-mute">{k.label}</span>
                <span
                  className={`mt-3 font-semibold tracking-[-0.015em] ${
                    k.external ? 'text-lg leading-snug md:text-xl' : 'text-2xl md:text-[28px]'
                  }`}
                >
                  {k.value}
                </span>
                <span className="mt-auto pt-8 text-[15px] text-acid group-hover:underline">
                  {k.cta} <span aria-hidden>{k.external ? '↗' : '›'}</span>
                </span>
              </a>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

export default function ShowcaseClient() {
  return (
    <div className="font-apple">
      <Hero />
      <Highlights />
      <Lineup />
      <Inside />
      <Why />
      <Factory />
      <Contact />
    </div>
  );
}
