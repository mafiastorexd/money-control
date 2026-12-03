'use client';

import { useCallback, useEffect, useState } from 'react';
import { Trash2, Download, Search, Flame } from 'lucide-react';
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES, PAYMENT_MODES, formatINR } from '@/lib/format';
import QuickAddForm from '@/components/QuickAddForm';
import TerminalSkeleton from '@/components/TerminalSkeleton';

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

export default function TransactionsPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [q, setQ] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [modeFilter, setModeFilter] = useState('All');
  const [impulseOnly, setImpulseOnly] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadTransactions = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (q) params.set('q', q);
      if (typeFilter !== 'All') params.set('type', typeFilter);
      if (categoryFilter !== 'All') params.set('category', categoryFilter);
      if (modeFilter !== 'All') params.set('payment_mode', modeFilter);
      if (impulseOnly) params.set('impulse', '1');

      const res = await fetch(`/api/transactions?${params.toString()}`);
      const data = await res.json();
      setTransactions(Array.isArray(data) ? data : []);
    } finally {
      setLoading(false);
    }
  }, [q, typeFilter, categoryFilter, modeFilter, impulseOnly]);

  useEffect(() => {
    loadTransactions();
  }, [loadTransactions]);

  const handleDelete = async (id: number) => {
    await fetch(`/api/transactions/${id}`, { method: 'DELETE' });
    loadTransactions();
  };

  const exportCSV = () => {
    const headers = ['Date,Type,Category,Payment Mode,Amount,Impulse,Note'];
    const rows = transactions.map(
      (t) => `${t.date},${t.type},${t.category},${t.payment_mode},${t.amount},${t.is_impulse ? 'Yes' : 'No'},"${t.note.replace(/"/g, '""')}"`
    );
    const blob = new Blob([headers.concat(rows).join('\n')], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `moneycontrol-records-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const allCategories = Array.from(new Set([...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES]));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-[11px] uppercase tracking-widest text-[#5C5A55]">Complete Record</p>
          <h1 className="font-display text-4xl text-[#141413] mt-1">Transaction Ledger</h1>
        </div>
        <button
          onClick={exportCSV}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-sm bg-white hover:bg-[#EFECE5] border border-[#D8D4CC] text-xs uppercase tracking-wider font-medium text-[#141413] w-fit cursor-pointer"
        >
          <Download className="w-3.5 h-3.5 shrink-0" strokeWidth={1.5} aria-hidden="true" />
          <span>Export CSV</span>
        </button>
      </div>

      <QuickAddForm onAdded={loadTransactions} />

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-[#5C5A55] absolute left-3 top-3" strokeWidth={1.5} aria-hidden="true" />
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search note or category..."
            className="w-full rounded-sm bg-white border border-[#D8D4CC] pl-9 pr-3 py-2 text-sm text-[#141413] placeholder-[#5C5A55]/60 focus:outline-none focus:border-[#141413]"
          />
        </div>

        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="rounded-sm bg-white border border-[#D8D4CC] px-3 py-2 text-sm text-[#141413] cursor-pointer"
        >
          <option value="All">All Types</option>
          <option value="expense">Expenses Only</option>
          <option value="income">Income Only</option>
        </select>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded-sm bg-white border border-[#D8D4CC] px-3 py-2 text-sm text-[#141413] cursor-pointer"
        >
          <option value="All">All Categories</option>
          {allCategories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <select
          value={modeFilter}
          onChange={(e) => setModeFilter(e.target.value)}
          className="rounded-sm bg-white border border-[#D8D4CC] px-3 py-2 text-sm text-[#141413] cursor-pointer"
        >
          <option value="All">All Payment Modes</option>
          {PAYMENT_MODES.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={() => setImpulseOnly(!impulseOnly)}
          className={`inline-flex items-center justify-center gap-1.5 rounded-sm border px-3 py-2 text-xs uppercase tracking-wider font-medium transition-colors cursor-pointer ${
            impulseOnly
              ? 'bg-[#C84B31] border-[#C84B31] text-[#F7F5F0]'
              : 'bg-white border-[#D8D4CC] text-[#5C5A55] hover:text-[#141413]'
          }`}
        >
          <Flame className="w-3.5 h-3.5 shrink-0" strokeWidth={1.5} aria-hidden="true" />
          <span>Impulse Only</span>
        </button>
      </div>

      {/* Ledger */}
      <div className="border-t border-[#D8D4CC] divide-y divide-[#D8D4CC]">
        {loading ? (
          <div className="py-4">
            <TerminalSkeleton label="Loading transaction ledger..." />
          </div>
        ) : transactions.length === 0 ? (
          <div className="my-6 py-10 border border-dashed border-[#D8D4CC] flex flex-col items-center justify-center text-center">
            <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#5C5A55" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="3" y="4" width="18" height="16" rx="2" />
              <line x1="7" y1="9" x2="17" y2="9" />
              <line x1="7" y1="13" x2="13" y2="13" />
            </svg>
            <p className="text-sm text-[#5C5A55] mt-3">No matching transactions found.</p>
          </div>
        ) : (
          transactions.map((tx) => (
            <div key={tx.id} className="py-3.5 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2.5 text-sm">
                  <span className="font-medium text-[#141413]">{tx.category}</span>
                  <span className="text-xs text-[#5C5A55]">{tx.payment_mode}</span>
                  {tx.is_impulse === 1 && (
                    <span className="text-[10px] uppercase tracking-wider px-1.5 py-0.5 bg-[#C84B31]/10 text-[#C84B31] font-medium">
                      Impulse
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#5C5A55] mt-0.5">
                  {tx.note || '—'} · {tx.date}
                </p>
              </div>

              <div className="flex items-center gap-4 shrink-0">
                <span
                  className={`text-sm font-semibold ${
                    tx.type === 'income' ? 'text-[#141413]' : 'text-[#C84B31]'
                  }`}
                >
                  {tx.type === 'income' ? '+' : '-'}
                  {formatINR(tx.amount)}
                </span>
                <button
                  onClick={() => handleDelete(tx.id)}
                  aria-label="Delete transaction"
                  className="p-1.5 text-[#5C5A55] hover:text-[#C84B31] cursor-pointer"
                >
                  <Trash2 className="w-4 h-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
