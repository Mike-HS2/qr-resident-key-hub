import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, PieChart, Pie, Cell } from "recharts";

export type Stats = {
  total: number; granted: number; denied: number;
  daily: { day: string; granted: number; denied: number }[];
  hourly: { hour: number; count: number }[];
  by_entrance: { name: string; count: number; denied: number }[];
  by_reason: { reason: string; count: number }[];
  visitor_entries: number; manual_overrides: number; hardware: Record<string, number>;
};

/** Fill missing days so charts show a continuous range */
export function fillDays(daily: Stats["daily"], from: Date, days: number) {
  const map = new Map(daily.map((d) => [d.day, d]));
  return Array.from({ length: days }, (_, i) => {
    const d = new Date(from.getTime() + i * 864e5).toISOString().slice(0, 10);
    return map.get(d) ?? { day: d, granted: 0, denied: 0 };
  });
}

const empty = (label: string) => <div className="flex h-56 items-center justify-center text-sm text-muted-foreground">{label}</div>;

export function DailyChart({ data }: { data: Stats["daily"] }) {
  if (!data.some((d) => d.granted || d.denied)) return empty("No access activity in this period");
  return (
    <ResponsiveContainer width="100%" height={240}>
      <BarChart data={data.map((d) => ({ ...d, day: d.day.slice(5) }))}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
        <XAxis dataKey="day" fontSize={11} stroke="var(--muted-foreground)" />
        <YAxis allowDecimals={false} fontSize={11} stroke="var(--muted-foreground)" />
        <Tooltip contentStyle={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 8 }} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        <Bar dataKey="granted" stackId="a" fill="var(--success)" name="Granted" radius={[0, 0, 0, 0]} />
        <Bar dataKey="denied" stackId="a" fill="var(--destructive)" name="Denied" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function HourlyChart({ data }: { data: Stats["hourly"] }) {
  if (!data.length) return empty("No traffic recorded yet");
  const full = Array.from({ length: 24 }, (_, h) => ({ hour: `${h}:00`, count: data.find((d) => d.hour === h)?.count ?? 0 }));
  return (
    <ResponsiveContainer width="100%" height={240}>
      <LineChart data={full}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
        <XAxis dataKey="hour" fontSize={11} stroke="var(--muted-foreground)" interval={3} />
        <YAxis allowDecimals={false} fontSize={11} stroke="var(--muted-foreground)" />
        <Tooltip contentStyle={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 8 }} />
        <Line type="monotone" dataKey="count" stroke="var(--primary)" strokeWidth={2} dot={false} name="Scans" />
      </LineChart>
    </ResponsiveContainer>
  );
}

export function SplitChart({ granted, denied }: { granted: number; denied: number }) {
  if (!granted && !denied) return empty("No decisions yet");
  const data = [{ name: "Granted", value: granted }, { name: "Denied", value: denied }];
  return (
    <ResponsiveContainer width="100%" height={240}>
      <PieChart>
        <Pie data={data} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85} paddingAngle={2}>
          <Cell fill="var(--success)" /><Cell fill="var(--destructive)" />
        </Pie>
        <Tooltip contentStyle={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 8 }} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
      </PieChart>
    </ResponsiveContainer>
  );
}
