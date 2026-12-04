'use client';

import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useTranslations } from 'next-intl';
import { Component, FileText, Pointer, ScanSearch, type LucideIcon } from 'lucide-react';

const EASE = [0.16, 1, 0.3, 1] as const;

type ToolKey = 'research' | 'prd' | 'figma' | 'designSystem' | 'claude' | 'react' | 'vue' | 'clickup';
type Ring = 'inner' | 'outer';

type Tool = {
  key: ToolKey;
  ring: Ring;
  /** Degrees from 3 o'clock, clockwise (screen y points down). */
  angle: number;
} & (
  | { kind: 'brand'; name: string; src: string }
  // Practices, not products — drawn with a Lucide glyph in their own hue.
  | { kind: 'practice'; icon: LucideIcon; tone: string }
);

/**
 * Everything I work with, each tile sitting ON one of the two "connector"
 * rings so the dashed orbit visibly links them. Read top→bottom it's my process:
 *   left  — Research → PRD → Figma → Design System   (discover & design)
 *   right — Claude → React → Vue → ClickUp           (build & ship)
 * Tiles alternate outer/inner ring so neighbours never crowd each other, and
 * inner-ring angles stay within ±22° of horizontal so they clear the headline.
 */
const TOOLS: Tool[] = [
  {
    key: 'research',
    kind: 'practice',
    icon: ScanSearch,
    tone: 'text-amber-500',
    ring: 'outer',
    angle: 208,
  },
  {
    key: 'prd',
    kind: 'practice',
    icon: FileText,
    tone: 'text-sky-500',
    ring: 'inner',
    angle: 193,
  },
  {
    key: 'figma',
    kind: 'brand',
    name: 'Figma',
    src: '/brands/figma.svg',
    ring: 'outer',
    angle: 168,
  },
  {
    key: 'designSystem',
    kind: 'practice',
    icon: Component,
    tone: 'text-violet-500',
    ring: 'inner',
    angle: 160,
  },
  {
    key: 'claude',
    kind: 'brand',
    name: 'Claude',
    src: '/brands/claude.svg',
    ring: 'outer',
    angle: -28,
  },
  {
    key: 'react',
    kind: 'brand',
    name: 'React',
    src: '/brands/react.svg',
    ring: 'inner',
    angle: -13,
  },
  { key: 'vue', kind: 'brand', name: 'Vue', src: '/brands/vue.svg', ring: 'outer', angle: 12 },
  {
    key: 'clickup',
    kind: 'brand',
    name: 'ClickUp',
    src: '/brands/clickup.svg',
    ring: 'inner',
    angle: 20,
  },
];

/* ------------------------------------------------------------------ */
/* Geometry — one coordinate space shared by the rings and the tiles    */
/* ------------------------------------------------------------------ */

type Geo = {
  /** Ring centre, px from the top of the hero section (≈ the headline). */
  cy: number;
  inner: number;
  outer: number;
  /** Every ring drawn, smallest → largest. */
  rings: number[];
};

/** Rings scale with the section width so the outer tiles never leave the
 * screen and the inner ones never touch the headline (~600px wide at lg+). */
function geometry(width: number): Geo {
  const hw = width / 2;
  if (width >= 1024) {
    const outer = Math.min(540, hw - 46);
    const inner = Math.min(420, outer - 95);
    return {
      cy: 315,
      inner,
      outer,
      rings: [inner - 135, inner, outer, outer + 165, outer + 340],
    };
  }
  // Below lg the tiles become a grid and the rings stay decorative.
  const cy = width >= 768 ? 315 : 240;
  return {
    cy,
    inner: hw * 1.1,
    outer: hw * 1.5,
    rings: [hw * 0.75, hw * 1.1, hw * 1.5, hw * 2],
  };
}

function useOrbitGeometry() {
  const ref = useRef<HTMLDivElement>(null);
  // Deterministic first render (SSR = client) — corrected on mount.
  const [geo, setGeo] = useState<Geo>(() => geometry(1440));

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let lastWidth = 1440;
    const update = () => {
      const width = el.clientWidth;
      if (!width || width === lastWidth) return;
      lastWidth = width;
      setGeo(geometry(width));
    };
    update();
    if (!('ResizeObserver' in window)) return;
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return { ref, geo };
}

const polar = (r: number, deg: number) => {
  const a = (deg * Math.PI) / 180;
  return { x: Math.cos(a) * r, y: Math.sin(a) * r };
};

/* ------------------------------------------------------------------ */
/* Tile                                                                 */
/* ------------------------------------------------------------------ */

/** Display name — brand name, or the translated practice name. */
function useToolName() {
  const t = useTranslations('heroShowcase');
  return (tool: Tool) => (tool.kind === 'brand' ? tool.name : t(`toolNames.${tool.key}`));
}

function ToolGlyph({ tool, name, className }: { tool: Tool; name: string; className: string }) {
  return tool.kind === 'brand' ? (
    // eslint-disable-next-line @next/next/no-img-element -- tiny static SVG, no optimizer needed
    <img
      src={tool.src}
      alt={name}
      width={32}
      height={32}
      className={`object-contain ${className}`}
      draggable={false}
    />
  ) : (
    <tool.icon role="img" aria-label={name} strokeWidth={1.9} className={`${className} ${tool.tone}`} />
  );
}

function ToolTile({
  tool,
  size,
  active = false,
  onHover,
}: {
  tool: Tool;
  size: 'lg' | 'sm';
  /** Touch layout: the tapped tile stays lit. */
  active?: boolean;
  onHover?: (key: ToolKey | null) => void;
}) {
  const t = useTranslations('heroShowcase');
  const lg = size === 'lg';
  const name = useToolName()(tool);
  // Orbit tiles: 56px on small laptops (lg), 68px from xl up.
  const box = lg
    ? 'h-14 w-14 rounded-2xl xl:h-[68px] xl:w-[68px] xl:rounded-[20px]'
    : 'h-12 w-12 rounded-2xl';
  const glyph = lg ? 'h-7 w-7 xl:h-8 xl:w-8' : 'h-6 w-6';
  const lit = active
    ? '-translate-y-1 scale-[1.06] border-accent/50 shadow-[0_18px_34px_-14px_rgb(37_99_235/0.55)] ring-4 ring-accent/10'
    : 'border-border/80';

  return (
    <div
      onPointerEnter={onHover ? () => onHover(tool.key) : undefined}
      onPointerLeave={onHover ? () => onHover(null) : undefined}
    >
      <div className="group/tool relative">
        {!lg && active && (
          <span aria-hidden="true" className="hero-tool-ripple pointer-events-none absolute inset-0 rounded-2xl border border-accent/50" />
        )}
        <div
          className={`grid place-items-center border bg-card shadow-[0_14px_30px_-14px_rgb(15_23_42/0.35)] transition-[transform,border-color] duration-200 ease-out group-hover/tool:-translate-y-1 group-hover/tool:scale-[1.06] group-hover/tool:border-accent/30 dark:shadow-[0_14px_30px_-14px_rgb(0_0_0/0.8)] ${box} ${lit}`}
        >
          <ToolGlyph tool={tool} name={name} className={glyph} />
        </div>
        {/* Touch gets its own caption under the grid. */}
        {lg && (
          <span className="pointer-events-none absolute left-1/2 top-full z-10 mt-2.5 -translate-x-1/2 translate-y-1 whitespace-nowrap rounded-full border border-border bg-card px-2.5 py-1 font-body text-[11px] font-medium text-foreground opacity-0 shadow-md transition-[opacity,transform] duration-200 ease-out group-hover/tool:translate-y-0 group-hover/tool:opacity-100">
            {name} <span className="text-muted-foreground">· {t(`tools.${tool.key}`)}</span>
          </span>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Orbit (rings + tiles)                                                */
/* ------------------------------------------------------------------ */

/** The rings and desktop tiles share a fixed centre while the accents revolve. */
export function Orbit() {
  const t = useTranslations('heroShowcase');
  const { ref, geo } = useOrbitGeometry();
  const radius = { inner: geo.inner, outer: geo.outer };
  const span = Math.ceil(Math.max(...geo.rings) + 8);
  const [hovered, setHovered] = useState<ToolKey | null>(null);

  return (
    <>
      <div
        ref={ref}
        data-pause-offscreen
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[1150px] overflow-hidden [mask-image:linear-gradient(to_bottom,#000_45%,transparent_90%)]"
      >
        <div
          className="hero-orbit-glow absolute left-1/2 h-[420px] w-[820px] -translate-x-1/2 -translate-y-1/2"
          style={{ top: geo.cy }}
        />
        <div className="hero-orbit-field absolute left-1/2" style={{ top: geo.cy }}>
          <svg
            width={span * 2}
            height={span * 2}
            viewBox={`${-span} ${-span} ${span * 2} ${span * 2}`}
            className="absolute overflow-visible"
            style={{ left: -span, top: -span }}
          >
            <defs>
              <linearGradient id="hero-orbit-trail" x2="100%" y2="100%">
                <stop stopColor="rgb(var(--accent))" stopOpacity="0" />
                <stop offset="50%" stopColor="rgb(var(--accent))" stopOpacity=".95" />
                <stop offset="100%" stopColor="rgb(var(--accent))" stopOpacity="0" />
              </linearGradient>
              <radialGradient id="hero-orbit-halo">
                <stop stopColor="rgb(var(--accent))" stopOpacity=".55" />
                <stop offset="100%" stopColor="rgb(var(--accent))" stopOpacity="0" />
              </radialGradient>
            </defs>
            {geo.rings.map((r) => {
              const connector = r === geo.inner || r === geo.outer;
              return (
                <circle
                  key={r}
                  r={r}
                  fill="none"
                  strokeWidth={connector ? 1.25 : 1}
                  strokeDasharray={connector ? '5 7' : '2 8'}
                  className={connector ? 'hero-orbit-dashes' : undefined}
                  style={{ stroke: `rgb(var(--foreground) / ${connector ? 0.2 : 0.08})` }}
                />
              );
            })}
            <g fill="none" stroke="rgb(var(--accent))" strokeLinecap="round">
              {(['inner', 'outer'] as const).map((ring) => {
                const outer = ring === 'outer';
                const start = outer ? -40 : 200;
                const length = 0.14;
                const head = polar(radius[ring], outer ? start : start + length * 360);
                return (
                  <g key={ring} className={`hero-orbit-turn hero-orbit-turn--${ring}`}>
                    <circle
                      r={radius[ring]}
                      pathLength={1}
                      stroke="url(#hero-orbit-trail)"
                      strokeWidth={1.75}
                      strokeDasharray={`${length} 1`}
                      transform={`rotate(${start})`}
                    />
                    <circle cx={head.x} cy={head.y} r={9} fill="url(#hero-orbit-halo)" stroke="none" />
                    <circle cx={head.x} cy={head.y} r={2.75} fill="rgb(var(--accent))" stroke="none" />
                  </g>
                );
              })}
            </g>
            {TOOLS.map((tool) => {
              const circumference = 2 * Math.PI * radius[tool.ring];
              return (
                <circle
                  key={tool.key}
                  r={radius[tool.ring]}
                  fill="none"
                  stroke="rgb(var(--accent))"
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeDasharray={`${circumference / 10} ${circumference}`}
                  transform={`rotate(${tool.angle - 18})`}
                  className={`hidden transition-opacity duration-200 ease-out lg:block ${hovered === tool.key ? 'opacity-100' : 'opacity-0'}`}
                />
              );
            })}
          </svg>
        </div>
      </div>

      <ul
        aria-label={t('toolsLabel')}
        className="pointer-events-none absolute left-1/2 z-10 hidden h-0 w-0 lg:block"
        style={{ top: geo.cy }}
      >
        {TOOLS.map((tool) => {
          const p = polar(radius[tool.ring], tool.angle);
          return (
            <li
              key={tool.key}
              className="pointer-events-auto absolute -ml-7 -mt-7 xl:-ml-[34px] xl:-mt-[34px]"
              style={{ left: p.x, top: p.y }}
            >
              <ToolTile tool={tool} size="lg" onHover={setHovered} />
            </li>
          );
        })}
      </ul>
    </>
  );
}

/**
 * Below lg (touch-first) — hover tooltips don't exist on a phone, so:
 *  - every tile carries its name underneath, always visible;
 *  - tapping a tile lights it up and shows what I use it for in a caption below
 *    (tap again to clear);
 *  - before any tap, the caption is a hint ("Tap a tool…") so it's discoverable.
 * 4 × 2 grid on phones, one row of 8 from sm up.
 */
export function ToolRow() {
  const t = useTranslations('heroShowcase');
  const nameOf = useToolName();
  const reduceMotion = useReducedMotion();
  const [picked, setPicked] = useState<ToolKey | null>(null);
  const tool = TOOLS.find((x) => x.key === picked) ?? null;

  return (
    <div className="mt-10 lg:hidden">
      <ul
        aria-label={t('toolsLabel')}
        className="mx-auto grid max-w-[340px] grid-cols-4 gap-x-2 gap-y-4 sm:max-w-[640px] sm:grid-cols-8"
      >
        {TOOLS.map((x) => {
          const on = picked === x.key;
          return (
            <li key={x.key} className="flex justify-center">
              <button
                type="button"
                aria-pressed={on}
                onClick={() => setPicked(on ? null : x.key)}
                className="group/btn flex flex-col items-center gap-2 rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background"
              >
                <ToolTile tool={x} size="sm" active={on} />
                <span
                  className={`max-w-[76px] text-center text-[11px] font-medium leading-tight transition-colors duration-200 ${
                    on ? 'text-foreground' : 'text-muted-foreground'
                  }`}
                >
                  {nameOf(x)}
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      {/* Caption: hint → what the tapped tool is for */}
      <div aria-live="polite" className="mt-5 flex h-9 justify-center">
        <AnimatePresence mode="wait" initial={false}>
          <motion.p
            key={tool?.key ?? 'hint'}
            initial={reduceMotion ? false : { opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduceMotion ? undefined : { opacity: 0, transition: { duration: 0.12 } }}
            transition={{ duration: reduceMotion ? 0 : 0.2, ease: EASE }}
            className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-[12.5px] ${
              tool
                ? 'border-accent/30 bg-card shadow-sm'
                : 'border-dashed border-border text-muted-foreground'
            }`}
          >
            {tool ? (
              <>
                <ToolGlyph tool={tool} name="" className="h-4 w-4" />
                <span className="font-semibold text-foreground">{nameOf(tool)}</span>
                <span className="text-muted-foreground">· {t(`tools.${tool.key}`)}</span>
              </>
            ) : (
              <>
                <Pointer className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                {t('toolsHint')}
              </>
            )}
          </motion.p>
        </AnimatePresence>
      </div>
    </div>
  );
}
