import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Plus, RotateCcw, Trash2 } from "lucide-react";
import {
  getEffectiveSalary,
  getFundRate,
  inr,
  monthLabel,
  monthOptions,
  salaryNet,
  useStore,
} from "@/lib/store";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { toast } from "sonner";

export const Route = createFileRoute("/rates")({
  head: () => ({ meta: [{ title: "Rates & Funds · finflow" }] }),
  component: RatesPage,
});

const PALETTE = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
];

function RatesPage() {
  const { state, updateFund, addFund, removeFund, setFundMonthlyRate, setSelectedMonth } =
    useStore();
  const [name, setName] = useState("");
  const [alloc, setAlloc] = useState(10);
  const [rate, setRate] = useState(8);

  const salary = salaryNet(getEffectiveSalary(state));
  const investAmt = Math.round((salary * state.investRatio) / 100);
  const total = state.funds.reduce((s, f) => s + f.allocation, 0);
  const totalAlloc = total || 1;

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-serif text-4xl italic">Rates & funds</h1>
          <p className="text-sm text-muted-foreground">
            Add funds, set global expected rates, and override rates for a specific month.
          </p>
        </div>
        <div className="w-full sm:w-56">
          <Label className="mb-1.5 block text-xs uppercase tracking-widest text-muted-foreground">
            Rate month
          </Label>
          <select
            value={state.selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
          >
            {monthOptions().map((month) => (
              <option key={month} value={month}>
                {monthLabel(month)}
              </option>
            ))}
          </select>
        </div>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="font-serif text-xl italic">Your funds</CardTitle>
          <div className={`text-sm ${total === 100 ? "text-success" : "text-destructive"}`}>
            Allocation total: {total}%
          </div>
        </CardHeader>
        <CardContent className="space-y-5">
          {state.funds.map((fund) => {
            const share = (investAmt * fund.allocation) / totalAlloc;
            const effectiveRate = getFundRate(fund, state.selectedMonth);
            const hasOverride = fund.monthlyRates[state.selectedMonth] !== undefined;
            return (
              <div
                key={fund.id}
                className="grid grid-cols-12 items-center gap-3 rounded-md border p-3"
              >
                <div className="col-span-12 flex items-center gap-2 lg:col-span-3">
                  <span
                    className="h-3 w-3 shrink-0 rounded-full"
                    style={{ background: fund.color }}
                  />
                  <Input
                    value={fund.name}
                    onChange={(e) => updateFund(fund.id, { name: e.target.value })}
                    className="h-9"
                  />
                </div>
                <div className="col-span-8 sm:col-span-4 lg:col-span-2">
                  <Label className="mb-1 block text-[10px] uppercase tracking-widest text-muted-foreground">
                    Allocation
                  </Label>
                  <Slider
                    value={[fund.allocation]}
                    max={100}
                    step={1}
                    onValueChange={(v) => updateFund(fund.id, { allocation: v[0] })}
                  />
                </div>
                <div className="col-span-4 lg:col-span-1">
                  <Input
                    type="number"
                    value={fund.allocation}
                    onChange={(e) => updateFund(fund.id, { allocation: Number(e.target.value) })}
                    className="h-9"
                  />
                </div>
                <div className="col-span-6 sm:col-span-3 lg:col-span-2">
                  <Label className="mb-1 block text-[10px] uppercase tracking-widest text-muted-foreground">
                    Global rate %
                  </Label>
                  <Input
                    type="number"
                    value={fund.globalRate}
                    onChange={(e) => updateFund(fund.id, { globalRate: Number(e.target.value) })}
                    className="h-9"
                  />
                </div>
                <div className="col-span-6 sm:col-span-3 lg:col-span-2">
                  <Label className="mb-1 block text-[10px] uppercase tracking-widest text-muted-foreground">
                    {monthLabel(state.selectedMonth)} rate %
                  </Label>
                  <Input
                    type="number"
                    value={hasOverride ? fund.monthlyRates[state.selectedMonth] : ""}
                    placeholder={`${fund.globalRate}`}
                    onChange={(e) =>
                      setFundMonthlyRate(
                        fund.id,
                        state.selectedMonth,
                        e.target.value === "" ? null : Number(e.target.value),
                      )
                    }
                    className="h-9"
                  />
                </div>
                <div className="col-span-10 text-sm lg:col-span-1">
                  <div className="text-xs text-muted-foreground">Monthly split</div>
                  <div className="font-serif text-base">{inr(share)}</div>
                  <div className="text-xs text-muted-foreground">{effectiveRate}% rate</div>
                </div>
                <div className="col-span-2 flex justify-end gap-1 lg:col-span-1">
                  {hasOverride && (
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setFundMonthlyRate(fund.id, state.selectedMonth, null)}
                    >
                      <RotateCcw className="h-4 w-4" />
                    </Button>
                  )}
                  <Button variant="ghost" size="icon" onClick={() => removeFund(fund.id)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="font-serif text-xl italic">Add a new fund</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-12 sm:items-end">
            <div className="sm:col-span-5">
              <Label className="mb-1.5 block text-xs uppercase tracking-widest text-muted-foreground">
                Fund name
              </Label>
              <Input
                placeholder="e.g. Nifty 50 Index"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div className="sm:col-span-2">
              <Label className="mb-1.5 block text-xs uppercase tracking-widest text-muted-foreground">
                Allocation %
              </Label>
              <Input
                type="number"
                value={alloc}
                onChange={(e) => setAlloc(Number(e.target.value))}
              />
            </div>
            <div className="sm:col-span-2">
              <Label className="mb-1.5 block text-xs uppercase tracking-widest text-muted-foreground">
                Global rate %
              </Label>
              <Input type="number" value={rate} onChange={(e) => setRate(Number(e.target.value))} />
            </div>
            <div className="sm:col-span-3">
              <Button
                className="w-full"
                onClick={() => {
                  if (!name.trim()) {
                    toast.error("Give the fund a name");
                    return;
                  }
                  addFund({
                    name: name.trim(),
                    allocation: alloc,
                    globalRate: rate,
                    color: PALETTE[state.funds.length % PALETTE.length],
                  });
                  setName("");
                  setAlloc(10);
                  setRate(8);
                  toast.success("Fund added");
                }}
              >
                <Plus className="mr-1 h-4 w-4" /> Add fund
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
