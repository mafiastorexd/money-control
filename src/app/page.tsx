'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Wallet, ArrowUpRight, ArrowDownLeft, Flame, AlertTriangle } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import QuickAddForm from '@/components/QuickAddForm';
import TerminalSkeleton from '@/components/TerminalSkeleton';
import SparklineSVG from '@/components/SparklineSVG';
import { formatINR } from '@/lib/format';

interface Transaction {
  id: number;
  type: 'expense' | 'income';
  amount: number;
  category: string;
  payment_mode: string;
  note: string;
  is_impulse: number;
  date: string;
}

interface Budget {
  id: number;
  category: string;
  monthly_limit: number;
}

export default function DashboardPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [monthlyBudget, setMonthlyBudget] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
  }, []);

  const loadData = useCallback(async () => {
    try {
      const [txRes, bRes] = await Promise.all([fetch('/api/transactions'), fetch('/api/budgets')]);
      const txData = await txRes.json();
      const bData = await bRes.json();
      setTransactions(Array.isArray(txData) ? txData : []);
      setBudgets(Array.isArray(bData.budgets) ? bData.budgets : []);
      setMonthlyBudget(Number(bData.monthlyBudget || 0));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const stats = useMemo(() => {
    const refDate = now || new Date(2026, 0, 1);
    const ym = `${refDate.getFullYear()}-${String(refDate.getMonth() + 1).padStart(2, '0')}`;
    const daysInMonth = new Date(refDate.getFullYear(), refDate.getMonth() + 1, 0).getDate();
    const daysLeft = Math.max(1, daysInMonth - refDate.getDate() + 1);

    let totalIncome = 0;
    let totalExpense = 0;
    let impulseSpend = 0;
    const categoryTotals: Record<string, number> = {};

    for (const tx of transactions) {
      if (!tx.date.startsWith(ym)) continue;
      if (tx.type === 'income') {
        totalIncome += tx.amount;
      } else {
        totalExpense += tx.amount;
        if (tx.is_impulse) impulseSpend += tx.amount;
        categoryTotals[tx.category] = (categoryTotals[tx.category] || 0) + tx.amount;
      }
    }

    const remainingBudget = monthlyBudget - totalExpense;
    const safeToSpendToday = Math.max(0, Math.round(remainingBudget / daysLeft));
    const balance = totalIncome - totalExpense;

    const chartData = Object.entries(categoryTotals)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 6);

    const budgetAlerts = budgets
      .map((b) => {
        const spent = categoryTotals[b.category] || 0;
        const pct = Math.round((spent / b.monthly_limit) * 100);
        return { ...b, spent, pct };
      })
      .sort((a, b) => b.pct - a.pct);

    const daysElapsed = Math.max(1, refDate.getDate());
    const dailyBurnRate = totalExpense / daysElapsed;
    const daysUntilZero =
      dailyBurnRate > 0 && remainingBudget > 0 ? Math.round(remainingBudget / dailyBurnRate) : null;

    const exceededCat = budgetAlerts.find((b) => b.pct >= 100);
    const warningCat = budgetAlerts.find((b) => b.pct >= 85 && b.pct < 100);
    const impulsePct = totalExpense > 0 ? Math.round((impulseSpend / totalExpense) * 100) : 0;

    let globalAlert: { level: 'danger' | 'warning'; text: string } | null = null;
    if (exceededCat) {
      globalAlert = {
        level: 'danger',
        text: `LIMIT EXCEEDED — Stop spending in ${exceededCat.category} (${exceededCat.pct}% used).`,
      };
    } else if (impulsePct > 15) {
      globalAlert = {
        level: 'warning',
        text: `Impulse Leaks are ${impulsePct}% of your monthly spend (${formatINR(impulseSpend)}).`,
      };
    } else if (warningCat) {
      globalAlert = {
        level: 'warning',
        text: `Approaching limit in ${warningCat.category} — ${formatINR(warningCat.monthly_limit - warningCat.spent)} left.`,
      };
    }

    return {
      totalIncome,
      totalExpense,
      impulseSpend,
      balance,
      remainingBudget,
      safeToSpendToday,
      daysLeft,
      daysUntilZero,
      globalAlert,
      categoryTotals,
      chartData,
      budgetAlerts,
    };
  }, [transactions, budgets, monthlyBudget, now]);

  if (loading) {
    return (
      <div className="space-y-4">
        <TerminalSkeleton label="Querying local SQLite vault..." />
        <TerminalSkeleton label="Computing daily safe-to-spend..." />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {stats.globalAlert && (
        <div
          className={`px-4 py-2.5 rounded-sm border text-xs flex items-center gap-2.5 ${
            stats.globalAlert.level === 'danger'
              ? 'bg-[#C84B31]/10 border-[#C84B31] text-[#C84B31] font-medium'
              : 'bg-[#D97706]/10 border-[#D97706] text-[#B45309] font-medium'
          }`}
        >
          <AlertTriangle className="w-4 h-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
          <span>{stats.globalAlert.text}</span>
        </div>
      )}

      {/* Asymmetric 4/8 Editorial Header */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
        <div className="lg:col-span-4">
          <p className="text-[11px] uppercase tracking-widest text-[#5C5A55] mb-2">
            Daily Safe-to-Spend · {stats.daysLeft} days left
          </p>
          <h1 className="font-display text-5xl sm:text-6xl text-[#141413] leading-none">
            {formatINR(stats.safeToSpendToday)}
            <span className="text-xl text-[#5C5A55] font-sans font-normal"> / day</span>
          </h1>
          <div className="mt-3 flex items-center gap-4">
            <SparklineSVG />
            <p className="text-xs text-[#5C5A55]">
              {stats.remainingBudget >= 0
                ? `${formatINR(stats.remainingBudget)} left of ${formatINR(monthlyBudget)}`
                : `Over budget by ${formatINR(Math.abs(stats.remainingBudget))}`}
            </p>
          </div>
        </div>

        {/* 4-column Hairline KPI Strip */}
        <div className="lg:col-span-8 grid grid-cols-2 sm:grid-cols-4 border-t border-l border-[#D8D4CC]">
          <div className="p-4 border-r border-b border-[#D8D4CC]">
            <div className="flex items-center justify-between">
              <p className="text-[11px] uppercase tracking-wider text-[#5C5A55]">Net Balance</p>
              <Wallet className="w-4 h-4 text-[#5C5A55] shrink-0" strokeWidth={1.5} aria-hidden="true" />
            </div>
            <p className="text-lg font-semibold text-[#141413] mt-1">{formatINR(stats.balance)}</p>
          </div>
          <div className="p-4 border-r border-b border-[#D8D4CC]">
            <div className="flex items-center justify-between">
              <p className="text-[11px] uppercase tracking-wider text-[#5C5A55]">Income</p>
              <ArrowUpRight className="w-4 h-4 text-[#5C5A55] shrink-0" strokeWidth={1.5} aria-hidden="true" />
            </div>
            <p className="text-lg font-semibold text-[#141413] mt-1">{formatINR(stats.totalIncome)}</p>
          </div>
          <div className="p-4 border-r border-b border-[#D8D4CC]">
            <div className="flex items-center justify-between">
              <p className="text-[11px] uppercase tracking-wider text-[#5C5A55]">Spent</p>
              <ArrowDownLeft className="w-4 h-4 text-[#C84B31] shrink-0" strokeWidth={1.5} aria-hidden="true" />
            </div>
            <p className="text-lg font-semibold text-[#C84B31] mt-1">{formatINR(stats.totalExpense)}</p>
          </div>
          <div className="p-4 border-r border-b border-[#D8D4CC] bg-[#EFECE5]">
            <div className="flex items-center justify-between">
              <p className="text-[11px] uppercase tracking-wider text-[#C84B31]">Impulse Leaks</p>
              <Flame className="w-4 h-4 text-[#C84B31] shrink-0" strokeWidth={1.5} aria-hidden="true" />
            </div>
            <p className="text-lg font-semibold text-[#C84B31] mt-1">{formatINR(stats.impulseSpend)}</p>
          </div>
        </div>
      </div>

      {/* Quick Add Strip */}
      <QuickAddForm
        onAdded={loadData}
        budgets={budgets}
        categoryTotals={stats.categoryTotals}
        monthlyBudget={monthlyBudget}
        remainingBudget={stats.remainingBudget}
        daysLeft={stats.daysLeft}
      />

      {/* Asymmetric 60/40 Analytics & Budget Health */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7">
          <h2 className="text-xs uppercase tracking-widest text-[#5C5A55] font-medium mb-4">
            Spending by Category
          </h2>
          {stats.chartData.length === 0 ? (
            <p className="text-sm text-[#5C5A55] py-12 border-t border-[#D8D4CC]">No expenses recorded this month.</p>
          ) : (
            <div className="h-60 w-full border-t border-[#D8D4CC] pt-4">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.chartData} layout="vertical" margin={{ left: 0, right: 16 }}>
                  <XAxis type="number" hide />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={110}
                    tick={{ fill: '#141413', fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    formatter={(val) => formatINR(Number(val))}
                    contentStyle={{
                      backgroundColor: '#F7F5F0',
                      borderColor: '#D8D4CC',
                      borderRadius: '2px',
                      color: '#141413',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="value" radius={[0, 2, 2, 0]}>
                    {stats.chartData.map((_, idx) => (
                      <Cell key={idx} fill={idx === 0 ? '#C84B31' : '#141413'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="lg:col-span-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xs uppercase tracking-widest text-[#5C5A55] font-medium">Budget Health</h2>
            <Link href="/budgets" className="text-xs text-[#C84B31] hover:underline">
              Manage →
            </Link>
          </div>
          <div className="border-t border-[#D8D4CC] divide-y divide-[#D8D4CC]">
            {stats.budgetAlerts.slice(0, 5).map((b) => {
              const isOver = b.pct >= 100;
              return (
                <div key={b.id} className="py-3">
                  <div className="flex justify-between text-xs mb-1.5">
                    <span className="font-medium text-[#141413]">{b.category}</span>
                    <span className={isOver ? 'text-[#C84B31] font-semibold' : 'text-[#5C5A55]'}>
                      {formatINR(b.spent)} / {formatINR(b.monthly_limit)}
                    </span>
                  </div>
                  <div className="h-1 bg-[#D8D4CC] overflow-hidden">
                    <div
                      className={`h-full ${isOver ? 'bg-[#C84B31]' : 'bg-[#141413]'}`}
                      style={{ width: `${Math.min(100, b.pct)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Recent Ledger */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-xs uppercase tracking-widest text-[#5C5A55] font-medium">Recent Entries</h2>
          <Link href="/transactions" className="text-xs text-[#C84B31] hover:underline">
            Full Ledger →
          </Link>
        </div>
        <div className="border-t border-[#D8D4CC] divide-y divide-[#D8D4CC]">
          {transactions.slice(0, 6).map((tx) => (
            <div key={tx.id} className="py-3 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <div className="flex items-center gap-2.5 text-sm">
                  <span className="font-medium text-[#141413]">{tx.category}</span>
                  <span className="text-[11px] text-[#5C5A55]">{tx.payment_mode}</span>
                  {tx.is_impulse === 1 && (
                    <span className="text-[10px] uppercase tracking-wider px-1.5 py-0.5 bg-[#C84B31]/10 text-[#C84B31] font-medium">
                      Impulse
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#5C5A55] truncate">
                  {tx.note || '—'} · {tx.date}
                </p>
              </div>
              <span
                className={`text-sm font-semibold shrink-0 ${
                  tx.type === 'income' ? 'text-[#141413]' : 'text-[#C84B31]'
                }`}
              >
                {tx.type === 'income' ? '+' : '-'}
                {formatINR(tx.amount)}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
