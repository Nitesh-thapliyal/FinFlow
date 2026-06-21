import { createFileRoute } from "@tanstack/react-router";
import { ShieldCheck } from "lucide-react";
import { getEffectiveSalary, inr, salaryNet, useStore } from "@/lib/store";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";

export const Route = createFileRoute("/emergency")({
  head: () => ({ meta: [{ title: "Emergency Fund · finflow" }] }),
  component: EmergencyPage,
});

function EmergencyPage() {
  const { state, setEmergencyMonthly, updateEmergencyLocation } = useStore();
  const monthlySalary = salaryNet(getEffectiveSalary(state));
  const totalTarget = state.emergencyLocations.reduce(
    (sum, location) => sum + location.months * monthlySalary,
    0,
  );
  const totalStored = state.emergencyLocations.reduce((sum, location) => sum + location.stored, 0);
  const afterContribution = Math.max(0, monthlySalary - state.emergencyMonthly);

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-6">
      <div>
        <h1 className="font-serif text-4xl italic">Emergency Fund</h1>
        <p className="text-sm text-muted-foreground">
          Build 18 months of safety across savings, liquid fund, and ultra short debt fund.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs uppercase tracking-widest text-muted-foreground">
                Monthly salary
              </span>
              <ShieldCheck className="h-4 w-4 text-muted-foreground" />
            </div>
            <div className="mt-3 font-serif text-3xl">{inr(monthlySalary)}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <Label className="mb-1.5 block text-xs uppercase tracking-widest text-muted-foreground">
              Monthly emergency deduction
            </Label>
            <Input
              type="number"
              value={state.emergencyMonthly}
              onChange={(e) => setEmergencyMonthly(Number(e.target.value))}
              className="h-11 font-serif text-xl"
            />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <div className="text-xs uppercase tracking-widest text-muted-foreground">
              Salary after deduction
            </div>
            <div className="mt-3 font-serif text-3xl text-success">{inr(afterContribution)}</div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="font-serif text-xl italic">Emergency locations</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          {state.emergencyLocations.map((location) => {
            const target = location.months * monthlySalary;
            const progress = target
              ? Math.min(100, Math.round((location.stored / target) * 100))
              : 0;
            return (
              <div
                key={location.id}
                className="grid grid-cols-1 gap-3 rounded-md border p-4 lg:grid-cols-12 lg:items-center"
              >
                <div className="lg:col-span-4">
                  <div className="flex items-center gap-2">
                    <span className="h-3 w-3 rounded-full" style={{ background: location.color }} />
                    <Input
                      value={location.name}
                      onChange={(e) =>
                        updateEmergencyLocation(location.id, { name: e.target.value })
                      }
                      className="h-9"
                    />
                  </div>
                </div>
                <div className="lg:col-span-2">
                  <Label className="mb-1 block text-[10px] uppercase tracking-widest text-muted-foreground">
                    Months
                  </Label>
                  <Input
                    type="number"
                    value={location.months}
                    onChange={(e) =>
                      updateEmergencyLocation(location.id, { months: Number(e.target.value) })
                    }
                    className="h-9"
                  />
                </div>
                <div className="lg:col-span-3">
                  <Label className="mb-1 block text-[10px] uppercase tracking-widest text-muted-foreground">
                    Stored amount
                  </Label>
                  <Input
                    type="number"
                    value={location.stored}
                    onChange={(e) =>
                      updateEmergencyLocation(location.id, { stored: Number(e.target.value) })
                    }
                    className="h-9"
                  />
                </div>
                <div className="lg:col-span-3">
                  <div className="mb-2 flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Target {inr(target)}</span>
                    <span className="font-serif text-lg">{progress}%</span>
                  </div>
                  <Progress value={progress} />
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="text-xs uppercase tracking-widest text-muted-foreground">
                Total emergency fund
              </div>
              <div className="font-serif text-3xl">{inr(totalStored)}</div>
            </div>
            <div className="w-full sm:max-w-md">
              <div className="mb-2 flex justify-between text-sm">
                <span className="text-muted-foreground">18 month target</span>
                <span>{inr(totalTarget)}</span>
              </div>
              <Progress
                value={totalTarget ? Math.min(100, (totalStored / totalTarget) * 100) : 0}
              />
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
