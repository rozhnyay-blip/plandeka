import { Bar, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { DailyPoint } from '@workspace/api-client-react';
import { uah } from '@/lib/cart';
import { fmtDay, num } from './ui';

function Tip({ active, payload }: { active?: boolean; payload?: { payload: DailyPoint }[] }) {
  if (!active || !payload?.length) return null;
  const p = payload[0].payload;
  return (
    <div className="rounded-sm border-2 border-secondary bg-card px-3 py-2 text-xs shadow-lg">
      <p className="font-bold">{fmtDay(p.date)}</p>
      <p className="font-num mt-1 text-primary">{uah(p.revenue)}</p>
      <p className="font-num">{num(p.orders)} замовл. · {num(p.visitors)} відвід.</p>
    </div>
  );
}

export function DailyChart({ data, showRevenue = true }: { data: DailyPoint[]; showRevenue?: boolean }) {
  const quiet = data.every((d) => !d.revenue && !d.orders && !d.visitors);
  return (
    <div className="relative">
      <div className="mb-3 flex flex-wrap gap-4 text-xs font-semibold text-muted-foreground">
        {showRevenue && <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-[2px] bg-primary" />Виручка</span>}
        <span className="flex items-center gap-1.5"><i className="h-0.5 w-4 bg-secondary" />Відвідувачі</span>
        <span className="flex items-center gap-1.5"><i className="h-0.5 w-4 bg-[hsl(46_98%_45%)]" />Замовлення</span>
      </div>
      <div className="h-[240px]">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 4, right: 4, left: 4, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke="hsl(40 14% 82%)" strokeDasharray="3 4" />
            <XAxis dataKey="date" tickFormatter={fmtDay} tick={{ fontSize: 11, fill: 'hsl(215 12% 38%)' }} tickLine={false} axisLine={false} minTickGap={24} />
            <YAxis yAxisId="m" hide />
            <YAxis yAxisId="c" hide orientation="right" allowDecimals={false} />
            <Tooltip content={<Tip />} cursor={{ fill: 'hsl(215 28% 13% / 0.05)' }} />
            {showRevenue && <Bar yAxisId="m" dataKey="revenue" fill="hsl(22 96% 50%)" radius={[2, 2, 0, 0]} maxBarSize={22} />}
            <Line yAxisId="c" type="monotone" dataKey="visitors" stroke="hsl(215 28% 13%)" strokeWidth={2} dot={false} />
            <Line yAxisId="c" type="monotone" dataKey="orders" stroke="hsl(46 98% 45%)" strokeWidth={2.5} dot={{ r: 2.5 }} />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      {quiet && (
        <div className="pointer-events-none absolute inset-0 top-8 grid place-items-center">
          <p className="rounded-sm bg-card/90 px-4 py-2 text-center text-sm font-semibold text-muted-foreground">Поки тихо — графік оживе з першими відвідувачами</p>
        </div>
      )}
    </div>
  );
}
