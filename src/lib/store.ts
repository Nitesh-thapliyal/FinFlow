import { useEffect, useState } from "react";

export type Deduction = { id: string; label: string; amount: number };
export type SalaryRecord = {
  month: string;
  grossSalary: number;
  deductions: Deduction[];
  locked: boolean;
  updatedAt: string;
};
export type Fund = {
  id: string;
  name: string;
  allocation: number;
  color: string;
  globalRate: number;
  monthlyRates: Record<string, number>;
};
export type Expense = {
  id: string;
  category: string;
  amount: number;
  note?: string;
  date: string;
};
export type EmergencyLocation = {
  id: string;
  name: string;
  months: number;
  stored: number;
  color: string;
};
export type GrowthSnapshot = {
  id: string;
  month: string;
  income: number;
  investments: number;
  assets: number;
  netWorth: number;
};

const KEY = "finflow.v2";
const OLD_KEY = "finflow.v1";

export type AppState = {
  selectedMonth: string;
  salaryRecords: SalaryRecord[];
  investRatio: number;
  funds: Fund[];
  expenses: Expense[];
  emergencyMonthly: number;
  emergencyLocations: EmergencyLocation[];
  growthSnapshots: GrowthSnapshot[];
};

export function monthKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

export function monthLabel(month: string) {
  const [year, rawMonth] = month.split("-").map(Number);
  return new Date(year, rawMonth - 1, 1).toLocaleString("en-IN", {
    month: "short",
    year: "numeric",
  });
}

export function monthOptions(count = 30) {
  const now = new Date();
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - 18 + i, 1);
    return monthKey(d);
  });
}

const defaultState: AppState = {
  selectedMonth: monthKey(),
  investRatio: 30,
  salaryRecords: [
    {
      month: monthKey(),
      grossSalary: 80000,
      deductions: [
        { id: "pf", label: "PF / retirement", amount: 4000 },
        { id: "tax", label: "Tax", amount: 6000 },
      ],
      locked: true,
      updatedAt: new Date().toISOString(),
    },
  ],
  funds: [
    {
      id: "idx",
      name: "Index Fund",
      allocation: 40,
      color: "var(--chart-1)",
      globalRate: 12,
      monthlyRates: {},
    },
    {
      id: "liquid",
      name: "Liquid Fund",
      allocation: 15,
      color: "var(--chart-2)",
      globalRate: 6,
      monthlyRates: {},
    },
    {
      id: "debt",
      name: "Ultra Short Debt",
      allocation: 20,
      color: "var(--chart-4)",
      globalRate: 7,
      monthlyRates: {},
    },
    {
      id: "gold",
      name: "Gold",
      allocation: 10,
      color: "var(--chart-3)",
      globalRate: 8,
      monthlyRates: {},
    },
    {
      id: "equity",
      name: "Direct Equity",
      allocation: 15,
      color: "var(--chart-5)",
      globalRate: 14,
      monthlyRates: {},
    },
  ],
  expenses: [
    { id: "e1", category: "Rent", amount: 18000, date: new Date().toISOString() },
    { id: "e2", category: "Groceries", amount: 6500, date: new Date().toISOString() },
    { id: "e3", category: "Transport", amount: 3200, date: new Date().toISOString() },
  ],
  emergencyMonthly: 10000,
  emergencyLocations: [
    { id: "savings", name: "Savings account", months: 3, stored: 120000, color: "var(--chart-1)" },
    { id: "liquid", name: "Liquid fund", months: 3, stored: 80000, color: "var(--chart-2)" },
    {
      id: "debt",
      name: "Ultra short debt fund",
      months: 12,
      stored: 160000,
      color: "var(--chart-4)",
    },
  ],
  growthSnapshots: [
    {
      id: "g2025-01",
      month: "2025-01",
      income: 40000,
      investments: 120000,
      assets: 180000,
      netWorth: 200000,
    },
    {
      id: "g2025-06",
      month: "2025-06",
      income: 40000,
      investments: 180000,
      assets: 250000,
      netWorth: 285000,
    },
    {
      id: "g2025-12",
      month: "2025-12",
      income: 50000,
      investments: 280000,
      assets: 390000,
      netWorth: 430000,
    },
    {
      id: "g2026-06",
      month: monthKey(),
      income: 70000,
      investments: 420000,
      assets: 580000,
      netWorth: 650000,
    },
  ],
};

function uuid() {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`;
}

function toTime(month: string) {
  return new Date(`${month}-01T00:00:00`).getTime();
}

export function salaryNet(record: SalaryRecord) {
  return Math.max(0, record.grossSalary - record.deductions.reduce((sum, d) => sum + d.amount, 0));
}

export function getEffectiveSalary(state: AppState, month = state.selectedMonth) {
  const exact = state.salaryRecords.find((record) => record.month === month);
  if (exact) return exact;

  const locked = state.salaryRecords
    .filter((record) => record.locked && toTime(record.month) <= toTime(month))
    .sort((a, b) => toTime(b.month) - toTime(a.month))[0];

  return locked ?? state.salaryRecords[0] ?? defaultState.salaryRecords[0];
}

export function getEditableSalary(state: AppState, month = state.selectedMonth) {
  const effective = getEffectiveSalary(state, month);
  const exact = state.salaryRecords.find((record) => record.month === month);
  return exact
    ? { ...exact, deductions: [...exact.deductions] }
    : {
        ...effective,
        month,
        locked: false,
        deductions: effective.deductions.map((d) => ({ ...d, id: uuid() })),
      };
}

export function getFundRate(fund: Fund, month: string) {
  return fund.monthlyRates[month] ?? fund.globalRate;
}

export function expensesForMonth(expenses: Expense[], month: string) {
  return expenses.filter((expense) => monthKey(new Date(expense.date)) === month);
}

function migrate(raw: unknown): AppState {
  const parsed = raw as Partial<AppState> & {
    salary?: number;
    funds?: Array<Partial<Fund>>;
    history?: Array<{ month: string; salary: number; invested: number; expenses: number }>;
  };
  const salary = Number(parsed.salary ?? 80000);
  const current = monthKey();
  const records = parsed.salaryRecords ?? [
    {
      month: current,
      grossSalary: salary,
      deductions: [],
      locked: true,
      updatedAt: new Date().toISOString(),
    },
  ];

  return {
    ...defaultState,
    ...parsed,
    selectedMonth: parsed.selectedMonth ?? current,
    salaryRecords: records,
    funds: (parsed.funds?.length ? parsed.funds : defaultState.funds).map((fund, index) => ({
      id: fund.id ?? uuid(),
      name: fund.name ?? "Fund",
      allocation: Number(fund.allocation ?? 10),
      color: fund.color ?? defaultState.funds[index % defaultState.funds.length].color,
      globalRate: Number(fund.globalRate ?? 8),
      monthlyRates: fund.monthlyRates ?? {},
    })),
    emergencyLocations: parsed.emergencyLocations ?? defaultState.emergencyLocations,
    emergencyMonthly: Number(parsed.emergencyMonthly ?? defaultState.emergencyMonthly),
    growthSnapshots:
      parsed.growthSnapshots ??
      parsed.history?.map((h, i) => ({
        id: `migrated-${i}`,
        month: current,
        income: h.salary,
        investments: h.invested,
        assets: h.invested,
        netWorth: h.salary + h.invested - h.expenses,
      })) ??
      defaultState.growthSnapshots,
  };
}

function read(): AppState {
  if (typeof window === "undefined") return defaultState;
  try {
    const raw = localStorage.getItem(KEY) ?? localStorage.getItem(OLD_KEY);
    if (!raw) return defaultState;
    return migrate(JSON.parse(raw));
  } catch {
    return defaultState;
  }
}

let listeners: Array<() => void> = [];
let state: AppState | null = null;

function ensure(): AppState {
  if (state === null) state = read();
  return state;
}

function write(next: AppState) {
  state = next;
  if (typeof window !== "undefined") {
    localStorage.setItem(KEY, JSON.stringify(next));
  }
  listeners.forEach((l) => l());
}

export function useStore() {
  const [, setT] = useState(0);
  useEffect(() => {
    const l = () => setT((t) => t + 1);
    listeners.push(l);
    return () => {
      listeners = listeners.filter((x) => x !== l);
    };
  }, []);
  const s = ensure();
  return {
    state: s,
    setSelectedMonth: (selectedMonth: string) => write({ ...s, selectedMonth }),
    setSalaryRecord: (record: SalaryRecord) =>
      write({
        ...s,
        salaryRecords: [
          record,
          ...s.salaryRecords.filter((existing) => existing.month !== record.month),
        ].sort((a, b) => toTime(b.month) - toTime(a.month)),
      }),
    setInvestRatio: (v: number) => write({ ...s, investRatio: v }),
    setFunds: (funds: Fund[]) => write({ ...s, funds }),
    addFund: (f: Omit<Fund, "id" | "monthlyRates"> & { monthlyRates?: Record<string, number> }) =>
      write({
        ...s,
        funds: [...s.funds, { ...f, id: uuid(), monthlyRates: f.monthlyRates ?? {} }],
      }),
    removeFund: (id: string) => write({ ...s, funds: s.funds.filter((f) => f.id !== id) }),
    updateFund: (id: string, patch: Partial<Fund>) =>
      write({
        ...s,
        funds: s.funds.map((f) => (f.id === id ? { ...f, ...patch } : f)),
      }),
    setFundMonthlyRate: (id: string, month: string, rate: number | null) =>
      write({
        ...s,
        funds: s.funds.map((f) => {
          if (f.id !== id) return f;
          const monthlyRates = { ...f.monthlyRates };
          if (rate === null) delete monthlyRates[month];
          else monthlyRates[month] = rate;
          return { ...f, monthlyRates };
        }),
      }),
    addExpense: (e: Omit<Expense, "id">) =>
      write({ ...s, expenses: [{ ...e, id: uuid() }, ...s.expenses] }),
    removeExpense: (id: string) => write({ ...s, expenses: s.expenses.filter((e) => e.id !== id) }),
    setEmergencyMonthly: (emergencyMonthly: number) => write({ ...s, emergencyMonthly }),
    updateEmergencyLocation: (id: string, patch: Partial<EmergencyLocation>) =>
      write({
        ...s,
        emergencyLocations: s.emergencyLocations.map((location) =>
          location.id === id ? { ...location, ...patch } : location,
        ),
      }),
    upsertGrowthSnapshot: (snapshot: Omit<GrowthSnapshot, "id">) =>
      write({
        ...s,
        growthSnapshots: [
          {
            ...snapshot,
            id: s.growthSnapshots.find((g) => g.month === snapshot.month)?.id ?? uuid(),
          },
          ...s.growthSnapshots.filter((g) => g.month !== snapshot.month),
        ].sort((a, b) => toTime(a.month) - toTime(b.month)),
      }),
  };
}

export function inr(n: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(n || 0);
}
