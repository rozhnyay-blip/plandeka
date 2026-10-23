import { useEffect, useRef, useState, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import { ArrowDownRight, ArrowUpRight, RotateCcw } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';

export const KYIV = 'Europe/Kyiv';

export const fmtDateTime = (s: string) =>
  new Date(s).toLocaleString('uk-UA', { timeZone: KYIV, day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
export const fmtTime = (s: string) =>
  new Date(s).toLocaleTimeString('uk-UA', { timeZone: KYIV, hour: '2-digit', minute: '2-digit', second: '2-digit' });
export const fmtDay = (d: string) =>
  new Date(`${d}T12:00:00Z`).toLocaleDateString('uk-UA', { day: 'numeric', month: 'short', timeZone: KYIV });
export const num = (n: number) => Math.round(n).toLocaleString('uk-UA');
export const pct = (n: number) => `${n.toLocaleString('uk-UA', { maximumFractionDigits: 1 })}%`;
export const dur = (sec: number) => {
  const s = Math.max(0, Math.round(sec));
  if (s < 60) return `${s} с`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} хв ${s % 60} с`;
  return `${Math.floor(m / 60)} год ${m % 60} хв`;
};
export function ago(s: string) {
  const diff = (Date.now() - new Date(s).getTime()) / 1000;
  if (diff < 45) return 'щойно';
  if (diff < 3600) return `${Math.round(diff / 60)} хв тому`;
  if (diff < 86400) return `${Math.round(diff / 3600)} год тому`;
  return fmtDateTime(s);
}

export const STATUS: Record<string, { label: string; cls: string; dot: string }> = {
  new: { label: 'Нове', cls: 'bg-primary text-primary-foreground', dot: 'hsl(22 96% 50%)' },
  confirmed: { label: 'Підтверджене', cls: 'bg-accent text-accent-foreground', dot: 'hsl(46 98% 54%)' },
  shipped: { label: 'Відправлене', cls: 'bg-secondary text-secondary-foreground', dot: 'hsl(215 28% 13%)' },
  completed: { label: 'Виконане', cls: 'bg-[hsl(152_42%_30%)] text-[hsl(42_40%_97%)]', dot: 'hsl(152 42% 30%)' },
  cancelled: { label: 'Скасоване', cls: 'bg-muted text-muted-foreground', dot: 'hsl(200 6% 62%)' },
};
export const STATUS_ORDER = ['new', 'confirmed', 'shipped', 'completed', 'cancelled'] as const;

export function StatusPill({ status }: { status: string }) {
  const m = STATUS[status] ?? STATUS.new;
  return <span className={`inline-flex items-center rounded-sm px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide ${m.cls}`}>{m.label}</span>;
}

export function useCountUp(target: number, ms = 900) {
  const [v, setV] = useState(0);
  const from = useRef(0);
  useEffect(() => {
    let raf = 0;
    const start = performance.now();
    const a = from.current;
    const step = (t: number) => {
      const k = Math.min(1, (t - start) / ms);
      const cur = a + (target - a) * (1 - Math.pow(1 - k, 3));
      setV(cur);
      from.current = cur;
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, ms]);
  return v;
}

export function CountUp({ value, format }: { value: number; format: (n: number) => string }) {
  const v = useCountUp(value);
  return <>{format(v)}</>;
}

export function PeriodSwitch({ value, onChange }: { value: number; onChange: (d: number) => void }) {
  return (
    <div className="inline-flex rounded-sm border-2 border-secondary bg-card p-0.5" role="tablist">
      {[7, 30, 90, 0].map((d) => (
        <button
          key={d}
          data-testid={`button-period-${d}`}
          onClick={() => onChange(d)}
          role="tab"
          aria-selected={value === d}
          className={`relative px-3 py-1.5 text-xs font-bold transition ${value === d ? 'text-secondary-foreground' : 'text-foreground/70 hover:text-foreground'}`}
        >
          {value === d && <motion.span layoutId="period-pill" className="absolute inset-0 rounded-[2px] bg-secondary" transition={{ type: 'spring', stiffness: 500, damping: 38 }} />}
          <span className="relative whitespace-nowrap">{d === 0 ? 'За весь час' : `${d} днів`}</span>
        </button>
      ))}
    </div>
  );
}

export function PageHead({ kicker, title, children }: { kicker: string; title: string; children?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="rise">
        <p className="font-num text-xs font-bold uppercase tracking-widest text-primary">{kicker}</p>
        <h1 className="font-display mt-1 text-2xl font-black sm:text-4xl">{title}</h1>
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}

export function Panel({ title, hint, action, children, className = '', i = 0, dark }: { title?: string; hint?: string; action?: ReactNode; children: ReactNode; className?: string; i?: number; dark?: boolean }) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: i * 0.05, duration: 0.45, ease: [0.2, 0.8, 0.2, 1] }}
      className={`rounded-sm border-2 ${dark ? 'border-secondary bg-secondary text-secondary-foreground' : 'border-border bg-card'} ${className}`}
    >
      {(title || action) && (
        <header className={`flex items-center justify-between gap-3 border-b px-4 py-3 ${dark ? 'border-secondary-foreground/15' : 'border-border'}`}>
          <div className="min-w-0">
            {title && <h2 className="text-xs font-extrabold uppercase tracking-[0.16em]">{title}</h2>}
            {hint && <p className={`mt-0.5 text-xs ${dark ? 'opacity-60' : 'text-muted-foreground'}`}>{hint}</p>}
          </div>
          {action}
        </header>
      )}
      <div className="p-4">{children}</div>
    </motion.section>
  );
}

export function Delta({ cur, prev }: { cur: number; prev: number }) {
  if (!prev && !cur) return <span className="text-xs text-muted-foreground">без змін</span>;
  if (!prev) return <span className="text-xs font-bold text-[hsl(152_42%_30%)]">нове</span>;
  const d = ((cur - prev) / prev) * 100;
  const up = d >= 0;
  const Icon = up ? ArrowUpRight : ArrowDownRight;
  return (
    <span className={`inline-flex items-center gap-0.5 font-num text-xs font-bold ${up ? 'text-[hsl(152_42%_30%)]' : 'text-destructive'}`}>
      <Icon className="h-3.5 w-3.5" />
      {up ? '+' : ''}
      {d.toLocaleString('uk-UA', { maximumFractionDigits: 1 })}%
    </span>
  );
}

export function Kpi({
  label, value, format, sub, delta, tone = 'card', i = 0, testId,
}: {
  label: string; value: number | null; format: (n: number) => string; sub?: ReactNode; delta?: ReactNode;
  tone?: 'card' | 'primary' | 'dark' | 'accent'; i?: number; testId: string;
}) {
  const tones = {
    card: 'border-border bg-card',
    primary: 'border-primary bg-primary text-primary-foreground',
    dark: 'border-secondary bg-secondary text-secondary-foreground',
    accent: 'border-accent bg-accent text-accent-foreground',
  };
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: i * 0.04, duration: 0.4, ease: [0.2, 0.8, 0.2, 1] }}
      className={`relative overflow-hidden rounded-sm border-2 p-3.5 ${tones[tone]}`}
      data-testid={testId}
    >
      <p className="text-[10.5px] font-extrabold uppercase tracking-[0.14em] opacity-75">{label}</p>
      <p className="font-num mt-1.5 truncate text-xl font-bold sm:text-2xl">
        {value === null ? '—' : <CountUp value={value} format={format} />}
      </p>
      <div className="mt-1 flex min-h-[18px] flex-wrap items-center gap-x-2 text-xs opacity-90">
        {delta}
        {sub && <span className="opacity-75">{sub}</span>}
      </div>
    </motion.div>
  );
}

export function Empty({ title, text, children }: { title: string; text: string; children?: ReactNode }) {
  return (
    <div className="weave flex flex-col items-center rounded-sm border-2 border-dashed border-input px-4 py-10 text-center">
      <div className="flex gap-6"><span className="eyelet" /><span className="eyelet" /><span className="eyelet" /></div>
      <p className="font-display mt-5 text-lg font-black">{title}</p>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">{text}</p>
      {children}
    </div>
  );
}

export function ErrorBox({ onRetry, text = 'Не вдалося завантажити дані' }: { onRetry: () => void; text?: string }) {
  return (
    <div className="rounded-sm border-2 border-dashed border-destructive/40 p-8 text-center">
      <p className="font-display text-lg font-black">{text}</p>
      <p className="mt-1 text-sm text-muted-foreground">Можливо, зник інтернет. Спробуйте ще раз.</p>
      <button data-testid="button-retry" onClick={onRetry} className="mt-4 inline-flex items-center gap-2 rounded-sm bg-secondary px-4 py-2.5 text-sm font-bold text-secondary-foreground">
        <RotateCcw className="h-4 w-4" /> Спробувати ще
      </button>
    </div>
  );
}

export function Skel({ className = '' }: { className?: string }) {
  return <Skeleton className={`rounded-sm bg-muted ${className}`} />;
}

export function Bars({ rows, color = 'bg-secondary', empty }: { rows: { name: string; count: number; extra?: ReactNode }[]; color?: string; empty: string }) {
  const max = Math.max(1, ...rows.map((r) => r.count));
  if (!rows.length) return <p className="py-6 text-center text-sm text-muted-foreground">{empty}</p>;
  return (
    <ul className="space-y-2.5">
      {rows.map((r, i) => (
        <li key={r.name + i}>
          <div className="flex items-baseline justify-between gap-2 text-sm">
            <span className="truncate font-semibold">{r.name}</span>
            <span className="font-num shrink-0 text-xs font-bold">{num(r.count)} {r.extra}</span>
          </div>
          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted">
            <motion.div
              className={`h-full origin-left rounded-full ${color}`}
              initial={{ scaleX: 0 }}
              animate={{ scaleX: r.count / max }}
              transition={{ delay: 0.1 + i * 0.04, duration: 0.6, ease: [0.2, 0.8, 0.2, 1] }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
