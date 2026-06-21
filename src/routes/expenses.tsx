import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { expensesForMonth, inr, monthKey, monthLabel, monthOptions, useStore } from "@/lib/store";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export const Route = createFileRoute("/expenses")({
  head: () => ({ meta: [{ title: "Expenses · finflow" }] }),
  component: ExpensesPage,
});

const CATS = [
  "Rent",
  "Groceries",
  "Transport",
  "Utilities",
  "Dining",
  "Shopping",
  "Health",
  "Other",
];

function ExpensesPage() {
  const { state, addExpense, removeExpense, setSelectedMonth } = useStore();
  const [category, setCategory] = useState("Groceries");
  const [amount, setAmount] = useState<number | "">("");
  const [note, setNote] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));

  const monthExpenses = useMemo(
    () => expensesForMonth(state.expenses, state.selectedMonth),
    [state.expenses, state.selectedMonth],
  );
  const total = monthExpenses.reduce((s, e) => s + e.amount, 0);
  const dailyData = useMemo(() => {
    const map = new Map<string, number>();
    monthExpenses.forEach((expense) => {
      const day = new Date(expense.date).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
      });
      map.set(day, (map.get(day) ?? 0) + expense.amount);
    });
    return Array.from(map.entries()).map(([day, spent]) => ({ day, spent }));
  }, [monthExpenses]);
  const categoryData = useMemo(() => {
    const map = new Map<string, number>();
    monthExpenses.forEach((expense) =>
      map.set(expense.category, (map.get(expense.category) ?? 0) + expense.amount),
    );
    return Array.from(map.entries()).map(([category, amount]) => ({ category, amount }));
  }, [monthExpenses]);

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-serif text-4xl italic">Expenses</h1>
          <p className="text-sm text-muted-foreground">
            Track daily spending and review any month later.
          </p>
        </div>
        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-end">
          <div className="sm:w-56">
            <Label className="mb-1.5 block text-xs uppercase tracking-widest text-muted-foreground">
              View month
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
          <div className="rounded-md border bg-card px-4 py-2 text-right">
            <div className="text-xs uppercase tracking-widest text-muted-foreground">
              Month total
            </div>
            <div className="font-serif text-2xl text-destructive">{inr(total)}</div>
          </div>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="font-serif text-xl italic">Add expense</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-12 sm:items-end">
            <div className="sm:col-span-2">
              <Label className="mb-1.5 block text-xs uppercase tracking-widest text-muted-foreground">
                Date
              </Label>
              <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
            <div className="sm:col-span-3">
              <Label className="mb-1.5 block text-xs uppercase tracking-widest text-muted-foreground">
                Category
              </Label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                {CATS.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <Label className="mb-1.5 block text-xs uppercase tracking-widest text-muted-foreground">
                Amount
              </Label>
              <Input
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value === "" ? "" : Number(e.target.value))}
                placeholder="0"
              />
            </div>
            <div className="sm:col-span-3">
              <Label className="mb-1.5 block text-xs uppercase tracking-widest text-muted-foreground">
                Note
              </Label>
              <Input value={note} onChange={(e) => setNote(e.target.value)} />
            </div>
            <div className="sm:col-span-2">
              <Button
                className="w-full"
                onClick={() => {
                  if (!amount || amount <= 0) {
                    toast.error("Enter an amount");
                    return;
                  }
                  addExpense({
                    category,
                    amount: Number(amount),
                    note: note || undefined,
                    date: new Date(`${date}T12:00:00`).toISOString(),
                  });
                  setSelectedMonth(monthKey(new Date(`${date}T12:00:00`)));
                  setAmount("");
                  setNote("");
                  toast.success("Expense logged");
                }}
              >
                <Plus className="mr-1 h-4 w-4" /> Add
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="font-serif text-xl italic">Daily spend</CardTitle>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dailyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="day" stroke="var(--muted-foreground)" fontSize={12} />
                <YAxis
                  stroke="var(--muted-foreground)"
                  fontSize={12}
                  tickFormatter={(v) => `₹${v / 1000}k`}
                />
                <Tooltip formatter={(v: number) => inr(v)} />
                <Bar dataKey="spent" fill="var(--chart-3)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="font-serif text-xl italic">Category total</CardTitle>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="category" stroke="var(--muted-foreground)" fontSize={12} />
                <YAxis
                  stroke="var(--muted-foreground)"
                  fontSize={12}
                  tickFormatter={(v) => `₹${v / 1000}k`}
                />
                <Tooltip formatter={(v: number) => inr(v)} />
                <Bar dataKey="amount" fill="var(--chart-2)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="font-serif text-xl italic">
            Entries for {monthLabel(state.selectedMonth)}
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {monthExpenses.length === 0 ? (
            <div className="p-6 text-sm text-muted-foreground">No expenses for this month.</div>
          ) : (
            <ul className="divide-y divide-border">
              {monthExpenses.map((expense) => (
                <li key={expense.id} className="flex items-center justify-between gap-3 px-6 py-3">
                  <div>
                    <div className="font-medium">{expense.category}</div>
                    <div className="text-xs text-muted-foreground">
                      {new Date(expense.date).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                      {expense.note && ` · ${expense.note}`}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-serif text-lg">{inr(expense.amount)}</span>
                    <Button variant="ghost" size="icon" onClick={() => removeExpense(expense.id)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
