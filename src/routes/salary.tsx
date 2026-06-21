import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Lock, Plus, Trash2, Unlock } from "lucide-react";
import {
  getEditableSalary,
  getEffectiveSalary,
  inr,
  monthLabel,
  monthOptions,
  salaryNet,
  useStore,
} from "@/lib/store";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export const Route = createFileRoute("/salary")({
  head: () => ({ meta: [{ title: "Salary & Split · finflow" }] }),
  component: SalaryPage,
});

function SalaryPage() {
  const { state, setSelectedMonth, setSalaryRecord, setInvestRatio } = useStore();
  const sourceRecord = getEditableSalary(state);
  const [draft, setDraft] = useState(sourceRecord);
  const effective = getEffectiveSalary(state);
  const netSalary = salaryNet(draft);
  const investAmt = Math.round((netSalary * state.investRatio) / 100);
  const totalAlloc = state.funds.reduce((s, f) => s + f.allocation, 0) || 1;

  const salaryRecordKey = state.salaryRecords
    .map((record) => `${record.month}:${record.updatedAt}`)
    .join("|");

  useEffect(() => {
    setDraft(sourceRecord);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.selectedMonth, salaryRecordKey]);

  const lockedFromPrevious = effective.month !== state.selectedMonth;

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-serif text-4xl italic">Salary & split</h1>
          <p className="text-sm text-muted-foreground">
            Lock a month once salary and deductions are final. The latest locked month carries
            forward.
          </p>
        </div>
        <div className="w-full sm:w-56">
          <Label className="mb-1.5 block text-xs uppercase tracking-widest text-muted-foreground">
            Month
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

      {lockedFromPrevious && (
        <Card className="border-success/40 bg-success/5">
          <CardContent className="flex items-center gap-3 p-4 text-sm">
            <Lock className="h-4 w-4 text-success" />
            <span>
              Using locked data from {monthLabel(effective.month)} until you save a new lock for{" "}
              {monthLabel(state.selectedMonth)}.
            </span>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="font-serif text-xl italic">Monthly salary</CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            <div>
              <Label className="mb-1.5 block text-xs uppercase tracking-widest text-muted-foreground">
                Monthly salary before deductions
              </Label>
              <Input
                type="number"
                value={draft.grossSalary}
                onChange={(e) => setDraft({ ...draft, grossSalary: Number(e.target.value) })}
                className="h-12 font-serif text-2xl"
              />
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label className="text-xs uppercase tracking-widest text-muted-foreground">
                  Deductions
                </Label>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setDraft({
                      ...draft,
                      deductions: [
                        ...draft.deductions,
                        { id: crypto.randomUUID(), label: "Deduction", amount: 0 },
                      ],
                    })
                  }
                >
                  <Plus className="mr-1 h-4 w-4" /> Add
                </Button>
              </div>
              {draft.deductions.map((deduction) => (
                <div key={deduction.id} className="grid grid-cols-12 gap-2">
                  <Input
                    value={deduction.label}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        deductions: draft.deductions.map((d) =>
                          d.id === deduction.id ? { ...d, label: e.target.value } : d,
                        ),
                      })
                    }
                    className="col-span-7"
                  />
                  <Input
                    type="number"
                    value={deduction.amount}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        deductions: draft.deductions.map((d) =>
                          d.id === deduction.id ? { ...d, amount: Number(e.target.value) } : d,
                        ),
                      })
                    }
                    className="col-span-4"
                  />
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        deductions: draft.deductions.filter((d) => d.id !== deduction.id),
                      })
                    }
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>

            <div className="rounded-md bg-muted p-4">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Amount after deductions</span>
                <span className="font-serif text-3xl text-success">{inr(netSalary)}</span>
              </div>
            </div>

            <Button
              className="w-full"
              onClick={() => {
                setSalaryRecord({
                  ...draft,
                  month: state.selectedMonth,
                  locked: true,
                  updatedAt: new Date().toISOString(),
                });
                toast.success(`${monthLabel(state.selectedMonth)} salary locked`);
              }}
            >
              {draft.locked ? (
                <Lock className="mr-2 h-4 w-4" />
              ) : (
                <Unlock className="mr-2 h-4 w-4" />
              )}
              Lock salary month
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="font-serif text-xl italic">Investment split</CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            <div>
              <div className="mb-2 flex items-baseline justify-between">
                <Label className="text-xs uppercase tracking-widest text-muted-foreground">
                  Investment ratio
                </Label>
                <span className="font-serif text-2xl italic">{state.investRatio}%</span>
              </div>
              <Slider
                value={[state.investRatio]}
                max={100}
                step={1}
                onValueChange={(v) => setInvestRatio(v[0])}
              />
              <div className="mt-3 flex items-center justify-between text-sm">
                <span className="text-muted-foreground">To invest</span>
                <span className="font-serif text-xl text-success">{inr(investAmt)}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Remaining after investment</span>
                <span className="font-serif text-xl">{inr(netSalary - investAmt)}</span>
              </div>
            </div>

            <ul className="space-y-3">
              {state.funds.map((fund) => {
                const share = (investAmt * fund.allocation) / totalAlloc;
                return (
                  <li key={fund.id} className="space-y-1.5">
                    <div className="flex items-center justify-between text-sm">
                      <div className="flex items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ background: fund.color }}
                        />
                        <span>{fund.name}</span>
                        <span className="text-xs text-muted-foreground">({fund.allocation}%)</span>
                      </div>
                      <span className="font-serif text-lg">{inr(share)}</span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${(fund.allocation / totalAlloc) * 100}%`,
                          background: fund.color,
                        }}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
