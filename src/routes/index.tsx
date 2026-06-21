import { createFileRoute } from "@tanstack/react-router";
import { useMemo } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  ArrowDownRight,
  PiggyBank,
  ShieldCheck,
  TrendingUp,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import {
  expensesForMonth,
  getEffectiveSalary,
  inr,
  monthLabel,
  salaryNet,
  useStore,
} from "@/lib/store";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [{ title: "Dashboard · finflow" }] }),
  component: Dashboard,
});

function Stat({
  label,
  value,
  icon: Icon,
  hint,
  tone = "default",
}: {
  label: string;
  value: string;
  icon: LucideIcon;
  hint?: string;
  tone?: "default" | "success" | "warn";
}) {
  const toneClass =
    tone === "success" ? "text-success" : tone === "warn" ? "text-destructive" : "text-foreground";
  return (
    <Card className="overflow-hidden">
      <CardContent className="p-5">
        <div className="flex items-center justify-between">
          <span className="text-xs uppercase tracking-widest text-muted-foreground">{label}</span>
          <Icon className="h-4 w-4 text-muted-foreground" />
        </div>
        <div className={`mt-3 font-serif text-3xl ${toneClass}`}>{value}</div>
        {hint && <div className="mt-1 text-xs text-muted-foreground">{hint}</div>}
      </CardContent>
    </Card>
  );
}

function Dashboard() {
  const { state } = useStore();
  const salaryRecord = getEffectiveSalary(state);
  const salary = salaryNet(salaryRecord);
  const investAmt = Math.round((salary * state.investRatio) / 100);
  const emergencyStored = state.emergencyLocations.reduce(
    (sum, location) => sum + location.stored,
    0,
  );
  const monthExpenses = expensesForMonth(state.expenses, state.selectedMonth);
  const totalExpenses = monthExpenses.reduce((s, e) => s + e.amount, 0);
  const leftover = salary - investAmt - state.emergencyMonthly - totalExpenses;
  const totalAlloc = state.funds.reduce((sum, fund) => sum + fund.allocation, 0) || 1;

  const fundData = state.funds.map((fund) => ({
    name: fund.name,
    value: Math.round((investAmt * fund.allocation) / totalAlloc),
    fill: fund.color,
  }));
  const emergencyData = state.emergencyLocations.map((location) => ({
    name: location.name,
    value: location.stored,
    fill: location.color,
  }));

  const expensesByCat = useMemo(() => {
    const map = new Map<string, number>();
    monthExpenses.forEach((e) => map.set(e.category, (map.get(e.category) ?? 0) + e.amount));
    return Array.from(map.entries()).map(([category, amount]) => ({ category, amount }));
  }, [monthExpenses]);

  const growthData = state.growthSnapshots.slice(-8).map((snapshot) => ({
    month: monthLabel(snapshot.month),
    netWorth: snapshot.netWorth,
    assets: snapshot.assets,
  }));

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-6">
      <div>
        <h1 className="font-serif text-4xl italic">Financial dashboard</h1>
        <p className="text-sm text-muted-foreground">
          {monthLabel(state.selectedMonth)} view across income, expenses, funds, and safety money.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <Stat
          label="After deductions"
          value={inr(salary)}
          icon={Wallet}
          hint={`Locked from ${monthLabel(salaryRecord.month)}`}
        />
        <Stat
          label="Investing"
          value={inr(investAmt)}
          icon={PiggyBank}
          tone="success"
          hint={`${state.investRatio}% of salary`}
        />
        <Stat
          label="Emergency"
          value={inr(state.emergencyMonthly)}
          icon={ShieldCheck}
          hint={`${inr(emergencyStored)} stored`}
        />
        <Stat label="Expenses" value={inr(totalExpenses)} icon={ArrowDownRight} tone="warn" />
        <Stat
          label="Left over"
          value={inr(leftover)}
          icon={TrendingUp}
          tone={leftover >= 0 ? "success" : "warn"}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="font-serif text-xl italic">Growth trend</CardTitle>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={growthData}>
                <defs>
                  <linearGradient id="netWorth" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="month" stroke="var(--muted-foreground)" fontSize={12} />
                <YAxis
                  stroke="var(--muted-foreground)"
                  fontSize={12}
                  tickFormatter={(v) => `₹${(v / 100000).toFixed(1)}L`}
                />
                <Tooltip formatter={(v: number) => inr(v)} />
                <Area
                  type="monotone"
                  dataKey="netWorth"
                  stroke="var(--chart-1)"
                  fill="url(#netWorth)"
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="assets"
                  stroke="var(--chart-4)"
                  fill="transparent"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="font-serif text-xl italic">Fund split</CardTitle>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={fundData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={55}
                  outerRadius={90}
                  paddingAngle={2}
                >
                  {fundData.map((d) => (
                    <Cell key={d.name} fill={d.fill} />
                  ))}
                </Pie>
                <Tooltip formatter={(v: number) => inr(v)} />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="font-serif text-xl italic">Emergency diversification</CardTitle>
          </CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={emergencyData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={50}
                  outerRadius={85}
                  paddingAngle={2}
                >
                  {emergencyData.map((d) => (
                    <Cell key={d.name} fill={d.fill} />
                  ))}
                </Pie>
                <Tooltip formatter={(v: number) => inr(v)} />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="font-serif text-xl italic">Expenses by category</CardTitle>
          </CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={expensesByCat}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="category" stroke="var(--muted-foreground)" fontSize={12} />
                <YAxis
                  stroke="var(--muted-foreground)"
                  fontSize={12}
                  tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}k`}
                />
                <Tooltip formatter={(v: number) => inr(v)} />
                <Bar dataKey="amount" fill="var(--chart-3)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
