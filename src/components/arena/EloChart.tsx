import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts';
import { useTheme } from '@/stores/theme';
import type { EloHistory } from '@/types/database';

export function EloChart({ eloHistory }: { eloHistory: EloHistory[] }) {
  const { isDark } = useTheme();

  if (eloHistory.length < 2) {
    return (
      <div className="h-52 flex items-center justify-center text-sm text-slate-500 dark:text-slate-400">
        Not enough rating history yet. Play at least one match to plot ELO progression.
      </div>
    );
  }

  const data = eloHistory.map((h, i) => ({
    idx: i + 1,
    elo: h.elo_value,
    change: h.change_amount,
    date: new Date(h.created_at).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    }),
  }));

  const minE = Math.min(...data.map((d) => d.elo)) - 40;
  const maxE = Math.max(...data.map((d) => d.elo)) + 40;
  const accent = isDark ? '#F97316' : '#0284c7';

  return (
    <div className="h-64 sm:h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 16, left: 0, bottom: 8 }}>
          <CartesianGrid
            strokeDasharray="3 3"
            stroke={isDark ? '#1E3A5F' : '#E2E8F0'}
            opacity={0.7}
          />
          <XAxis
            dataKey="date"
            tick={{ fontSize: 11, fill: isDark ? '#94A3B8' : '#64748B' }}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            domain={[minE, maxE]}
            tick={{ fontSize: 11, fill: isDark ? '#94A3B8' : '#64748B' }}
            tickLine={false}
            axisLine={false}
            width={44}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: isDark ? '#14253c' : '#ffffff',
              border: `1px solid ${isDark ? '#1e3a5f' : '#e2e8f0'}`,
              borderRadius: '10px',
              fontSize: '12px',
            }}
          />
          <ReferenceLine
            y={1000}
            stroke={isDark ? '#475569' : '#94A3B8'}
            strokeDasharray="4 4"
          />
          <Line
            type="monotone"
            dataKey="elo"
            stroke={accent}
            strokeWidth={2.5}
            dot={{ r: 3.5, fill: accent }}
            activeDot={{ r: 5.5, strokeWidth: 2, stroke: '#ffffff' }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
