'use client';

import { useMemo, useState } from 'react';
import { Plus, Flame, AlertTriangle } from 'lucide-react';
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES, PAYMENT_MODES, formatINR } from '@/lib/format';

interface QuickAddFormProps {
  onAdded: () => void;
  budgets?: Array<{ category: string; monthly_limit: number }>;
  categoryTotals?: Record<string, number>;
  monthlyBudget?: number;
  remainingBudget?: number;
  daysLeft?: number;
}

export default function QuickAddForm({
  onAdded,
  budgets = [],
  categoryTotals = {},
  monthlyBudget = 0,
  remainingBudget = 0,
  daysLeft = 1,
}: QuickAddFormProps) {
  const [type, setType] = useState<'expense' | 'income'>('expense');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<string>(EXPENSE_CATEGORIES[0]);
  const [customCategory, setCustomCategory] = useState('');
  const [paymentMode, setPaymentMode] = useState<string>(PAYMENT_MODES[0]);
  const [note, setNote] = useState('');
  const [isImpulse, setIsImpulse] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [justAdded, setJustAdded] = useState(false);
  const [confirmOverLimit, setConfirmOverLimit] = useState(false);

  const categories = type === 'expense' ? EXPENSE_CATEGORIES : INCOME_CATEGORIES;

  const impact = useMemo(() => {
    const amt = Number(amount);
    if (type !== 'expense' || !Number.isFinite(amt) || amt <= 0) return null;

    const finalCat = category === 'Other' && customCategory.trim() ? customCategory.trim() : category;
    const catBudget = budgets.find((b) => b.category === finalCat);
    const currentCatSpent = categoryTotals[finalCat] || 0;
    const postCatSpent = currentCatSpent + amt;

    const currentSafe = monthlyBudget > 0 ? Math.max(0, Math.round(remainingBudget / daysLeft)) : 0;
    const postSafe = monthlyBudget > 0 ? Math.max(0, Math.round((remainingBudget - amt) / daysLeft)) : 0;

    if (catBudget && postCatSpent > catBudget.monthly_limit) {
      const overBy = postCatSpent - catBudget.monthly_limit;
      return {
        level: 'danger' as const,
        message: `DANGER: Exceeds ${finalCat} limit by ${formatINR(overBy)}${
          monthlyBudget > 0 ? `. Daily safe drops from ${formatINR(currentSafe)} to ${formatINR(postSafe)}.` : '.'
        }`,
      };
    }

    if (monthlyBudget > 0 && postSafe < 100 && currentSafe >= 100) {
      return {
        level: 'danger' as const,
        message: `DANGER: Daily safe-to-spend drops from ${formatINR(currentSafe)} to ${formatINR(postSafe)}/day.`,
      };
    }

    if (catBudget) {
      const pct = Math.round((postCatSpent / catBudget.monthly_limit) * 100);
      if (pct >= 80) {
        return {
          level: 'warning' as const,
          message: `Warning: This will consume ${pct}% of your ${finalCat} budget.`,
        };
      }
      return {
        level: 'safe' as const,
        message: `Safe: ${formatINR(catBudget.monthly_limit - postCatSpent)} remaining in ${finalCat} after this entry.`,
      };
    }

    return null;
  }, [amount, type, category, customCategory, budgets, categoryTotals, monthlyBudget, remainingBudget, daysLeft]);

  const handleTypeChange = (nextType: 'expense' | 'income') => {
    setType(nextType);
    setCategory(nextType === 'expense' ? EXPENSE_CATEGORIES[0] : INCOME_CATEGORIES[0]);
    if (nextType === 'income') setIsImpulse(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount || Number(amount) <= 0) return;
    if (impact?.level === 'danger' && !confirmOverLimit) {
      setConfirmOverLimit(true);
      return;
    }
    setSubmitting(true);
    try {
      const finalCategory = category === 'Other' && customCategory.trim() ? customCategory.trim() : category;
      const res = await fetch('/api/transactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type,
          amount: Number(amount),
          category: finalCategory,
          payment_mode: paymentMode,
          note,
          is_impulse: isImpulse,
        }),
      });
      if (res.ok) {
        setAmount('');
        setNote('');
        setCustomCategory('');
        setIsImpulse(false);
        setConfirmOverLimit(false);
        setJustAdded(true);
        setTimeout(() => setJustAdded(false), 1800);
        onAdded();
      }
    } finally {
      setSubmitting(false);
    }
  };

  const quickLog = async (preset: { amount: number; category: string; note: string; is_impulse: boolean }) => {
    setSubmitting(true);
    try {
      const res = await fetch('/api/transactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'expense',
          amount: preset.amount,
          category: preset.category,
          payment_mode: 'UPI',
          note: preset.note,
          is_impulse: preset.is_impulse,
        }),
      });
      if (res.ok) {
        setJustAdded(true);
        setTimeout(() => setJustAdded(false), 1400);
        onAdded();
      }
    } finally {
      setSubmitting(false);
    }
  };

  const QUICK_PRESETS = [
    { label: 'Chai Sutta ₹20', amount: 20, category: 'Chai Sutta', note: 'Quick chai sutta', is_impulse: true },
    { label: 'Auto/Metro ₹50', amount: 50, category: 'Transport', note: 'Quick commute', is_impulse: false },
    { label: 'Snacks ₹100', amount: 100, category: 'Food Delivery', note: 'Quick snacks', is_impulse: true },
    { label: 'Food ₹250', amount: 250, category: 'Food Delivery', note: 'Quick meal', is_impulse: false },
  ];

  return (
    <form onSubmit={handleSubmit} className="border-y border-[#D8D4CC] py-5">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs uppercase tracking-widest text-[#5C5A55] font-medium mr-2">
            1-Tap Quick Log:
          </span>
          {QUICK_PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              disabled={submitting}
              onClick={() => quickLog(p)}
              className="tactile-btn px-2.5 py-1 rounded-sm bg-[#EFECE5] hover:bg-[#D8D4CC] border border-[#D8D4CC] text-[11px] font-medium text-[#141413] cursor-pointer"
            >
              + {p.label}
            </button>
          ))}
        </div>
        <div className="inline-flex border border-[#D8D4CC] rounded-sm bg-[#EFECE5]">
          <button
            type="button"
            onClick={() => handleTypeChange('expense')}
            className={`px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
              type === 'expense' ? 'bg-[#141413] text-[#F7F5F0]' : 'text-[#5C5A55] hover:text-[#141413]'
            }`}
          >
            Expense
          </button>
          <button
            type="button"
            onClick={() => handleTypeChange('income')}
            className={`px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
              type === 'income' ? 'bg-[#141413] text-[#F7F5F0]' : 'text-[#5C5A55] hover:text-[#141413]'
            }`}
          >
            Income
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div>
          <label className="block text-[11px] uppercase tracking-wider text-[#5C5A55] mb-1">Amount (₹)</label>
          <input
            type="number"
            min="1"
            step="any"
            required
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="450"
            className="w-full rounded-sm bg-white border border-[#D8D4CC] px-3 py-2 text-sm text-[#141413] placeholder-[#5C5A55]/50 focus:outline-none focus:border-[#141413]"
          />
        </div>

        <div>
          <label className="block text-[11px] uppercase tracking-wider text-[#5C5A55] mb-1">Category</label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full rounded-sm bg-white border border-[#D8D4CC] px-3 py-2 text-sm text-[#141413] focus:outline-none focus:border-[#141413] cursor-pointer"
          >
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          {category === 'Other' && (
            <input
              type="text"
              value={customCategory}
              onChange={(e) => setCustomCategory(e.target.value)}
              placeholder="Custom category name..."
              className="mt-1.5 w-full rounded-sm bg-white border border-[#D8D4CC] px-3 py-1.5 text-xs text-[#141413] placeholder-[#5C5A55]/60 focus:outline-none focus:border-[#141413]"
            />
          )}
        </div>

        <div>
          <label className="block text-[11px] uppercase tracking-wider text-[#5C5A55] mb-1">Payment</label>
          <select
            value={paymentMode}
            onChange={(e) => setPaymentMode(e.target.value)}
            className="w-full rounded-sm bg-white border border-[#D8D4CC] px-3 py-2 text-sm text-[#141413] focus:outline-none focus:border-[#141413] cursor-pointer"
          >
            {PAYMENT_MODES.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] uppercase tracking-wider text-[#5C5A55] mb-1">Note</label>
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Zomato, metro..."
            className="w-full rounded-sm bg-white border border-[#D8D4CC] px-3 py-2 text-sm text-[#141413] placeholder-[#5C5A55]/50 focus:outline-none focus:border-[#141413]"
          />
        </div>

        <div className="flex items-end gap-2">
          {type === 'expense' && (
            <button
              type="button"
              onClick={() => setIsImpulse(!isImpulse)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-sm border text-xs font-medium transition-colors cursor-pointer ${
                isImpulse
                  ? 'bg-[#C84B31] border-[#C84B31] text-[#F7F5F0]'
                  : 'bg-white border-[#D8D4CC] text-[#5C5A55] hover:text-[#141413]'
              }`}
            >
              <Flame className="w-3.5 h-3.5 shrink-0" strokeWidth={1.5} aria-hidden="true" />
              <span>Impulse</span>
            </button>
          )}
          <button
            type="submit"
            disabled={submitting}
            className={`tactile-btn inline-flex items-center justify-center gap-1.5 flex-1 rounded-sm disabled:opacity-50 font-medium text-xs uppercase tracking-wider py-2.5 px-4 cursor-pointer ${
              impact?.level === 'danger'
                ? 'bg-[#C84B31] hover:bg-[#B03D25] text-[#F7F5F0]'
                : 'bg-[#141413] hover:bg-[#2C2B29] text-[#F7F5F0]'
            }`}
          >
            <Plus className="w-3.5 h-3.5 shrink-0" strokeWidth={1.5} aria-hidden="true" />
            <span>
              {justAdded
                ? 'Recorded'
                : confirmOverLimit
                ? 'Confirm Over-Limit'
                : impact?.level === 'danger'
                ? 'Record Over-Limit'
                : 'Record'}
            </span>
          </button>
        </div>
      </div>

      {impact && (
        <div
          className={`mt-3 px-3 py-2 rounded-sm border text-xs flex items-center gap-2 ${
            impact.level === 'danger'
              ? 'bg-[#C84B31]/10 border-[#C84B31] text-[#C84B31] font-medium'
              : impact.level === 'warning'
              ? 'bg-[#D97706]/10 border-[#D97706] text-[#B45309]'
              : 'bg-[#EFECE5] border-[#D8D4CC] text-[#141413]'
          }`}
        >
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" strokeWidth={1.5} aria-hidden="true" />
          <span>
            {confirmOverLimit ? 'Are you sure? This breaks your cap — click "Confirm Over-Limit" to save.' : impact.message}
          </span>
        </div>
      )}
    </form>
  );
}
