'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Trash2 } from 'lucide-react';
import { formatINR } from '@/lib/format';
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

export default function MonthDetailPage() {
  const params = useParams<{ month: string }>();
  const month = params.month;
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');

  const loadData = useCallback(async () => {
    try {
      const res = await fetch('/api/transactions');
      const data = await res.json();
      setTransactions(Array.isArray(data) ? data : []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleDelete = async (id: number) => {
    await fetch(`/api/transactions/${id}`, { method: 'DELETE' });
    loadData();
  };

  const monthData = useMemo(() => {
    const list = transactions.filter((t) => {
      if (!t.date.startsWith(month)) return false;
      if (q && !t.category.toLowerCase().includes(q.toLowerCase()) && !t.note.toLowerCase().includes(q.toLowerCase())) {
        return false;
      }
      return true;
    });

    let income = 0;
    let expense = 0;
    let impulse = 0;
    for (const tx of list) {
      if (tx.type === 'income') income += tx.amount;
      else {
        expense += tx.amount;
        if (tx.is_impulse) impulse += tx.amount;
      }
    }
    return { list, income, expense, impulse, saved: income - expense };
  }, [transactions, month, q]);

  if (loading) {
    return <TerminalSkeleton label={`Loading ${month} full record...`} />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <Link
            href="/reports"
            className="inline-flex items-center gap-1.5 text-xs uppercase tracking-wider text-[#5C5A55] hover:text-[#141413] mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.5} aria-hidden="true" />
            <span>Back to Reports</span>
          </Link>
          <h1 className="font-display text-4xl text-[#141413]">{month} — Full Record</h1>
        </div>
        <input
          type="text"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Filter this month..."
          className="rounded-sm bg-white border border-[#D8D4CC] px-3 py-2 text-sm text-[#141413] placeholder-[#5C5A55]/60 focus:outline-none focus:border-[#141413]"
        />
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 border-t border-l border-[#D8D4CC]">
        <div className="p-4 border-r border-b border-[#D8D4CC]">
          <p className="text-[11px] uppercase tracking-wider text-[#5C5A55]">Income</p>
          <p className="text-lg font-semibold text-[#141413] mt-1">{formatINR(monthData.income)}</p>
        </div>
        <div className="p-4 border-r border-b border-[#D8D4CC]">
          <p className="text-[11px] uppercase tracking-wider text-[#5C5A55]">Expense</p>
          <p className="text-lg font-semibold text-[#C84B31] mt-1">{formatINR(monthData.expense)}</p>
        </div>
        <div className="p-4 border-r border-b border-[#D8D4CC]">
          <p className="text-[11px] uppercase tracking-wider text-[#5C5A55]">Net Saved</p>
          <p className="text-lg font-semibold text-[#141413] mt-1">{formatINR(monthData.saved)}</p>
        </div>
        <div className="p-4 border-r border-b border-[#D8D4CC] bg-[#EFECE5]">
          <p className="text-[11px] uppercase tracking-wider text-[#C84B31]">Impulse</p>
          <p className="text-lg font-semibold text-[#C84B31] mt-1">{formatINR(monthData.impulse)}</p>
        </div>
      </div>

      <div className="border-t border-[#D8D4CC] divide-y divide-[#D8D4CC]">
        {monthData.list.length === 0 ? (
          <p className="py-12 text-center text-sm text-[#5C5A55]">No transactions found for {month}.</p>
        ) : (
          monthData.list.map((tx) => (
            <div key={tx.id} className="py-3.5 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2.5 text-sm">
                  <span className="text-xs text-[#5C5A55]">{tx.date}</span>
                  <span className="font-medium text-[#141413]">{tx.category}</span>
                  <span className="text-xs text-[#5C5A55]">{tx.payment_mode}</span>
                  {tx.is_impulse === 1 && (
                    <span className="text-[10px] uppercase tracking-wider px-1.5 py-0.5 bg-[#C84B31]/10 text-[#C84B31] font-medium">
                      Impulse
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#5C5A55] mt-0.5">{tx.note || '—'}</p>
              </div>
              <div className="flex items-center gap-4 shrink-0">
                <span className={`text-sm font-semibold ${tx.type === 'income' ? 'text-[#141413]' : 'text-[#C84B31]'}`}>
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
