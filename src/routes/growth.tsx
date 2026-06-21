import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  getEffectiveSalary,
  inr,
  monthKey,
  monthLabel,
  monthOptions,
  salaryNet,
  useStore,
} from "@/lib/store";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

export const Route = createFileRoute("/growth")({
  head: () => ({ meta: [{ title: "Growth · finflow" }] }),
  component: GrowthPage,
});

function GrowthPage() {
  const { state, upsertGrowthSnapshot } = useStore();
  const currentIncome = salaryNet(getEffectiveSalary(state));
  const [month, setMonth] = useState(monthKey());
  const existing = state.growthSnapshots.find((snapshot) => snapshot.month === month);
  const [income, setIncome] = useState(existing?.income ?? currentIncome);
  const [investments, setInvestments] = useState(existing?.investments ?? 0);
  const [assets, setAssets] = useState(existing?.assets ?? 0);
  const [netWorth, setNetWorth] = useState(existing?.netWorth ?? 0);

  const chartData = state.growthSnapshots.map((snapshot) => ({
    month: monthLabel(snapshot.month),
    year: snapshot.month.slice(0, 4),
    income: snapshot.income,
    investments: snapshot.investments,
    assets: snapshot.assets,
    netWorth: snapshot.netWorth,
  }));

  const first = state.growthSnapshots[0];
  const latest = state.growthSnapshots[state.growthSnapshots.length - 1];
  const growth = first && latest ? latest.netWorth - first.netWorth : 0;

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-6">
      <div>
        <h1 className="font-serif text-4xl italic">Growth</h1>
        <p className="text-sm text-muted-foreground">
          Compare each year and month against where you started.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="p-5">
            <div className="text-xs uppercase tracking-widest text-muted-foreground">
              Latest income
            </div>
            <div className="mt-3 font-serif text-3xl">
              {latest ? inr(latest.income) : inr(currentIncome)}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <div className="text-xs uppercase tracking-widest text-muted-foreground">
              Latest net worth
            </div>
            <div className="mt-3 font-serif text-3xl text-success">
              {latest ? inr(latest.netWorth) : inr(0)}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <div className="text-xs uppercase tracking-widest text-muted-foreground">
              Progress since start
            </div>
            <div className="mt-3 font-serif text-3xl text-success">{inr(growth)}</div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="font-serif text-xl italic">Yearly monthly progress</CardTitle>
        </CardHeader>
        <CardContent className="h-96">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="month" stroke="var(--muted-foreground)" fontSize={12} />
              <YAxis
                stroke="var(--muted-foreground)"
                fontSize={12}
                tickFormatter={(v) => `₹${(v / 100000).toFixed(1)}L`}
              />
              <Tooltip formatter={(v: number) => inr(v)} />
              <Bar dataKey="income" fill="var(--chart-2)" radius={[6, 6, 0, 0]} />
              <Bar dataKey="investments" fill="var(--chart-4)" radius={[6, 6, 0, 0]} />
              <Line type="monotone" dataKey="assets" stroke="var(--chart-3)" strokeWidth={2} dot />
              <Line
                type="monotone"
                dataKey="netWorth"
                stroke="var(--chart-1)"
                strokeWidth={3}
                dot
              />
            </ComposedChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="font-serif text-xl italic">Record a month</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-12 sm:items-end">
            <div className="sm:col-span-2">
              <Label className="mb-1.5 block text-xs uppercase tracking-widest text-muted-foreground">
                Month
              </Label>
              <select
                value={month}
                onChange={(e) => {
                  const nextMonth = e.target.value;
                  const next = state.growthSnapshots.find(
                    (snapshot) => snapshot.month === nextMonth,
                  );
                  setMonth(nextMonth);
                  setIncome(next?.income ?? currentIncome);
                  setInvestments(next?.investments ?? 0);
                  setAssets(next?.assets ?? 0);
                  setNetWorth(next?.netWorth ?? 0);
                }}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                {monthOptions(36).map((option) => (
                  <option key={option} value={option}>
                    {monthLabel(option)}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <Label className="mb-1.5 block text-xs uppercase tracking-widest text-muted-foreground">
                Income
              </Label>
              <Input
                type="number"
                value={income}
                onChange={(e) => setIncome(Number(e.target.value))}
              />
            </div>
            <div className="sm:col-span-2">
              <Label className="mb-1.5 block text-xs uppercase tracking-widest text-muted-foreground">
                Investments
              </Label>
              <Input
                type="number"
                value={investments}
                onChange={(e) => setInvestments(Number(e.target.value))}
              />
            </div>
            <div className="sm:col-span-2">
              <Label className="mb-1.5 block text-xs uppercase tracking-widest text-muted-foreground">
                Assets
              </Label>
              <Input
                type="number"
                value={assets}
                onChange={(e) => setAssets(Number(e.target.value))}
              />
            </div>
            <div className="sm:col-span-2">
              <Label className="mb-1.5 block text-xs uppercase tracking-widest text-muted-foreground">
                Net worth
              </Label>
              <Input
                type="number"
                value={netWorth}
                onChange={(e) => setNetWorth(Number(e.target.value))}
              />
            </div>
            <div className="sm:col-span-2">
              <Button
                className="w-full"
                onClick={() => {
                  upsertGrowthSnapshot({ month, income, investments, assets, netWorth });
                  toast.success(`${monthLabel(month)} snapshot saved`);
                }}
              >
                Save snapshot
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
