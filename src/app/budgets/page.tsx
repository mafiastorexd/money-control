'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { EXPENSE_CATEGORIES, formatINR } from '@/lib/format';

interface Transaction {
  id: number;
  type: 'expense' | 'income';
  amount: number;
  category: string;
  is_impulse: number;
  date: string;
}

interface Budget {
  id: number;
  category: string;
  monthly_limit: number;
}

export default function BudgetsPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [monthlyBudget, setMonthlyBudget] = useState('30000');
  const [catName, setCatName] = useState<string>(EXPENSE_CATEGORIES[0]);
  const [catLimit, setCatLimit] = useState('');
  const [savedMsg, setSavedMsg] = useState('');
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
  }, []);

  const loadData = useCallback(async () => {
    const [txRes, bRes] = await Promise.all([fetch('/api/transactions'), fetch('/api/budgets')]);
    const txData = await txRes.json();
    const bData = await bRes.json();
    setTransactions(Array.isArray(txData) ? txData : []);
    setBudgets(Array.isArray(bData.budgets) ? bData.budgets : []);
    setMonthlyBudget(String(bData.monthlyBudget || 30000));
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const saveMonthlyBudget = async (e: React.FormEvent) => {
    e.preventDefault();
    await fetch('/api/budgets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ monthlyBudget: Number(monthlyBudget) }),
    });
    setSavedMsg('Monthly budget updated.');
    setTimeout(() => setSavedMsg(''), 2000);
    loadData();
  };

  const saveCategoryBudget = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catLimit || Number(catLimit) <= 0) return;
    await fetch('/api/budgets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ category: catName, monthly_limit: Number(catLimit) }),
    });
    setCatLimit('');
    loadData();
  };

  const analytics = useMemo(() => {
    if (!now) return { catSpend: {}, leaks: [], streak: 0 };
    const ym = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const catSpend: Record<string, number> = {};
    const impulseDates = new Set<string>();

    for (const tx of transactions) {
      if (!tx.date.startsWith(ym) || tx.type !== 'expense') continue;
      catSpend[tx.category] = (catSpend[tx.category] || 0) + tx.amount;
      if (tx.is_impulse) impulseDates.add(tx.date);
    }

    const leaks = Object.entries(catSpend)
      .map(([category, spent]) => ({
        category,
        spent,
        potentialSave: Math.round(spent * 0.25),
      }))
      .sort((a, b) => b.spent - a.spent)
      .slice(0, 3);

    let streak = 0;
    for (let day = now.getDate(); day >= 1; day--) {
      const dStr = `${ym}-${String(day).padStart(2, '0')}`;
      if (impulseDates.has(dStr)) break;
      streak++;
    }

    return { catSpend, leaks, streak };
  }, [transactions, now]);

  return (
    <div className="space-y-8">
      <div>
        <p className="text-[11px] uppercase tracking-widest text-[#5C5A55]">Spending Controls</p>
        <h1 className="font-display text-4xl text-[#141413] mt-1">Budgets & Money Leaks</h1>
      </div>

      {/* Leak Detector + No-Spend Streak */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 border-y border-[#D8D4CC] py-6">
        <div className="lg:col-span-8">
          <h2 className="text-xs uppercase tracking-widest text-[#C84B31] font-medium mb-4">
            Top Spending Leaks This Month
          </h2>
          {analytics.leaks.length === 0 ? (
            <p className="text-sm text-[#5C5A55]">No expenses logged this month yet.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {analytics.leaks.map((leak) => (
                <div key={leak.category} className="border-l-2 border-[#C84B31] pl-3.5">
                  <p className="text-xs text-[#5C5A55]">{leak.category}</p>
                  <p className="text-xl font-semibold text-[#141413] mt-0.5">{formatINR(leak.spent)}</p>
                  <p className="text-xs text-[#5C5A55] mt-1">
                    Cut 25% to save {formatINR(leak.potentialSave)}/mo
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-4 lg:border-l lg:border-[#D8D4CC] lg:pl-6 flex flex-col justify-center">
          <p className="text-xs uppercase tracking-widest text-[#5C5A55]">No-Impulse Streak</p>
          <p className="font-display text-5xl text-[#141413] mt-1">
            {analytics.streak} <span className="text-lg font-sans text-[#5C5A55]">days</span>
          </p>
          <p className="text-xs text-[#5C5A55] mt-1">Consecutive days without impulse buys</p>
        </div>
      </div>

      {/* Forms */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <form onSubmit={saveMonthlyBudget} className="space-y-3">
          <h2 className="text-xs uppercase tracking-widest text-[#5C5A55] font-medium">
            Overall Monthly Budget (₹)
          </h2>
          <div className="flex gap-2">
            <input
              type="number"
              min="1000"
              value={monthlyBudget}
              onChange={(e) => setMonthlyBudget(e.target.value)}
              className="flex-1 rounded-sm bg-white border border-[#D8D4CC] px-3 py-2 text-sm text-[#141413]"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-sm bg-[#141413] text-xs uppercase tracking-wider font-medium text-[#F7F5F0] cursor-pointer"
            >
              Save
            </button>
          </div>
          {savedMsg && <p className="text-xs text-[#141413]">{savedMsg}</p>}
        </form>

        <form onSubmit={saveCategoryBudget} className="space-y-3">
          <h2 className="text-xs uppercase tracking-widest text-[#5C5A55] font-medium">
            Set Category Limit
          </h2>
          <div className="flex flex-wrap gap-2">
            <select
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              className="flex-1 min-w-[140px] rounded-sm bg-white border border-[#D8D4CC] px-3 py-2 text-sm text-[#141413] cursor-pointer"
            >
              {EXPENSE_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <input
              type="number"
              min="100"
              placeholder="Limit ₹"
              value={catLimit}
              onChange={(e) => setCatLimit(e.target.value)}
              className="w-32 rounded-sm bg-white border border-[#D8D4CC] px-3 py-2 text-sm text-[#141413]"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-sm bg-[#C84B31] text-xs uppercase tracking-wider font-medium text-[#F7F5F0] cursor-pointer"
            >
              Set
            </button>
          </div>
        </form>
      </div>

      {/* Category Progress */}
      <div>
        <h2 className="text-xs uppercase tracking-widest text-[#5C5A55] font-medium mb-4">
          Category Budget Tracker
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4 border-t border-[#D8D4CC] pt-4">
          {budgets.map((b) => {
            const spent = analytics.catSpend[b.category] || 0;
            const pct = Math.round((spent / b.monthly_limit) * 100);
            const isOver = pct >= 100;
            return (
              <div key={b.id} className="py-2">
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="font-medium text-[#141413]">{b.category}</span>
                  <span className={isOver ? 'text-[#C84B31] font-semibold' : 'text-[#5C5A55]'}>
                    {formatINR(spent)} / {formatINR(b.monthly_limit)} ({pct}%)
                  </span>
                </div>
                <div className="flex items-center gap-1" aria-hidden="true">
                  {Array.from({ length: 12 }).map((_, idx) => {
                    const filled = pct >= ((idx + 1) / 12) * 100;
                    return (
                      <span
                        key={idx}
                        className={`h-2 flex-1 rounded-[1px] ${
                          filled ? (isOver ? 'bg-[#C84B31]' : 'bg-[#141413]') : 'bg-[#D8D4CC]'
                        }`}
                      />
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
