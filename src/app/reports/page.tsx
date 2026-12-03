'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Download, BarChart3, ChevronRight } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts';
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

export default function ReportsPage() {
  const router = useRouter();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedMonth, setSelectedMonth] = useState<string>('All');
  const [fromDate, setFromDate] = useState<string>('');
  const [toDate, setToDate] = useState<string>('');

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

  const report = useMemo(() => {
    const monthMap: Record<
      string,
      { month: string; income: number; expense: number; impulse: number; count: number }
    > = {};

    for (const tx of transactions) {
      const ym = tx.date.slice(0, 7);
      if (!monthMap[ym]) {
        monthMap[ym] = { month: ym, income: 0, expense: 0, impulse: 0, count: 0 };
      }
      monthMap[ym].count += 1;
      if (tx.type === 'income') {
        monthMap[ym].income += tx.amount;
      } else {
        monthMap[ym].expense += tx.amount;
        if (tx.is_impulse) monthMap[ym].impulse += tx.amount;
      }
    }

    const monthlyRows = Object.values(monthMap)
      .sort((a, b) => b.month.localeCompare(a.month))
      .map((m) => {
        const saved = m.income - m.expense;
        const savingsRate = m.income > 0 ? Math.round((saved / m.income) * 100) : 0;
        return { ...m, saved, savingsRate };
      });

    const chartData = [...monthlyRows].reverse();

    const filteredTx = transactions.filter((t) => {
      if (selectedMonth !== 'All' && !t.date.startsWith(selectedMonth)) return false;
      if (fromDate && t.date < fromDate) return false;
      if (toDate && t.date > toDate) return false;
      return true;
    });

    const modeTotals: Record<string, number> = {};
    let totalIncome = 0;
    let totalExpense = 0;
    let totalImpulse = 0;

    for (const tx of filteredTx) {
      if (tx.type === 'income') {
        totalIncome += tx.amount;
      } else {
        totalExpense += tx.amount;
        if (tx.is_impulse) totalImpulse += tx.amount;
        modeTotals[tx.payment_mode] = (modeTotals[tx.payment_mode] || 0) + tx.amount;
      }
    }

    return {
      monthlyRows,
      chartData,
      months: monthlyRows.map((r) => r.month),
      modeTotals: Object.entries(modeTotals).sort((a, b) => b[1] - a[1]),
      totalIncome,
      totalExpense,
      totalImpulse,
      netSaved: totalIncome - totalExpense,
    };
  }, [transactions, selectedMonth, fromDate, toDate]);

  const exportMonthlyReport = () => {
    const headers = ['Month,Income,Expense,Net Saved,Savings Rate %,Impulse Spend,Transactions'];
    const rows = report.monthlyRows.map(
      (r) => `${r.month},${r.income},${r.expense},${r.saved},${r.savingsRate}%,${r.impulse},${r.count}`
    );
    const blob = new Blob([headers.concat(rows).join('\n')], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `moneycontrol-monthly-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return <TerminalSkeleton label="Generating monthly track record & reports..." />;
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-[11px] uppercase tracking-widest text-[#5C5A55]">Analytics & History</p>
          <h1 className="font-display text-4xl text-[#141413] mt-1">Monthly Track Record & Reports</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <input
            type="date"
            aria-label="From date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            className="rounded-sm bg-white border border-[#D8D4CC] px-2.5 py-1.5 text-xs text-[#141413]"
          />
          <span className="text-xs text-[#5C5A55]">to</span>
          <input
            type="date"
            aria-label="To date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            className="rounded-sm bg-white border border-[#D8D4CC] px-2.5 py-1.5 text-xs text-[#141413]"
          />
          {(fromDate || toDate || selectedMonth !== 'All') && (
            <button
              type="button"
              onClick={() => {
                setFromDate('');
                setToDate('');
                setSelectedMonth('All');
              }}
              className="px-2.5 py-1.5 rounded-sm border border-[#D8D4CC] bg-white hover:bg-[#EFECE5] text-xs text-[#5C5A55] cursor-pointer"
            >
              Clear
            </button>
          )}
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="rounded-sm bg-white border border-[#D8D4CC] px-3 py-2 text-xs uppercase tracking-wider text-[#141413] cursor-pointer"
          >
            <option value="All">All Months</option>
            {report.months.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
          <button
            onClick={exportMonthlyReport}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-sm bg-[#141413] hover:bg-[#2C2B29] text-xs uppercase tracking-wider font-medium text-[#F7F5F0] cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 shrink-0" strokeWidth={1.5} aria-hidden="true" />
            <span>Export Report</span>
          </button>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 border-t border-l border-[#D8D4CC]">
        <div className="p-4 border-r border-b border-[#D8D4CC]">
          <p className="text-[11px] uppercase tracking-wider text-[#5C5A55]">Total Income</p>
          <p className="text-xl font-semibold text-[#141413] mt-1">{formatINR(report.totalIncome)}</p>
        </div>
        <div className="p-4 border-r border-b border-[#D8D4CC]">
          <p className="text-[11px] uppercase tracking-wider text-[#5C5A55]">Total Expense</p>
          <p className="text-xl font-semibold text-[#C84B31] mt-1">{formatINR(report.totalExpense)}</p>
        </div>
        <div className="p-4 border-r border-b border-[#D8D4CC]">
          <p className="text-[11px] uppercase tracking-wider text-[#5C5A55]">Net Saved</p>
          <p className="text-xl font-semibold text-[#141413] mt-1">{formatINR(report.netSaved)}</p>
        </div>
        <div className="p-4 border-r border-b border-[#D8D4CC] bg-[#EFECE5]">
          <p className="text-[11px] uppercase tracking-wider text-[#C84B31]">Impulse Leaks</p>
          <p className="text-xl font-semibold text-[#C84B31] mt-1">{formatINR(report.totalImpulse)}</p>
        </div>
      </div>

      {/* Chart + Payment Mode Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8">
          <div className="flex items-center gap-2 mb-4">
            <BarChart3 className="w-4 h-4 text-[#C84B31]" strokeWidth={1.5} aria-hidden="true" />
            <h2 className="text-xs uppercase tracking-widest text-[#5C5A55] font-medium">
              Income vs Expense Trend
            </h2>
          </div>
          {report.chartData.length === 0 ? (
            <p className="text-sm text-[#5C5A55] py-12 border-t border-[#D8D4CC]">No data available yet.</p>
          ) : (
            <div className="h-64 w-full border-t border-[#D8D4CC] pt-4">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={report.chartData}>
                  <XAxis dataKey="month" tick={{ fill: '#141413', fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: '#5C5A55', fontSize: 11 }} axisLine={false} tickLine={false} />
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
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar dataKey="income" name="Income" fill="#141413" radius={[2, 2, 0, 0]} />
                  <Bar dataKey="expense" name="Expense" fill="#C84B31" radius={[2, 2, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="lg:col-span-4">
          <h2 className="text-xs uppercase tracking-widest text-[#5C5A55] font-medium mb-4">
            Spend by Payment Mode
          </h2>
          <div className="border-t border-[#D8D4CC] divide-y divide-[#D8D4CC]">
            {report.modeTotals.length === 0 ? (
              <p className="py-6 text-sm text-[#5C5A55]">No expenses for this period.</p>
            ) : (
              report.modeTotals.map(([mode, amt]) => (
                <div key={mode} className="py-3 flex items-center justify-between text-sm">
                  <span className="font-medium text-[#141413]">{mode}</span>
                  <span className="text-[#C84B31] font-semibold">{formatINR(amt)}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Monthly Track Record Table */}
      <div>
        <h2 className="text-xs uppercase tracking-widest text-[#5C5A55] font-medium mb-3">
          Month-by-Month Track Record
        </h2>
        <div className="overflow-x-auto border-t border-[#D8D4CC]">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#D8D4CC] text-[11px] uppercase tracking-wider text-[#5C5A55]">
                <th className="py-3 pr-4">Month</th>
                <th className="py-3 px-4 text-right">Income</th>
                <th className="py-3 px-4 text-right">Expense</th>
                <th className="py-3 px-4 text-right">Net Saved</th>
                <th className="py-3 px-4 text-right">Savings Rate</th>
                <th className="py-3 pl-4 text-right">Impulse</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D8D4CC]">
              {report.monthlyRows.map((row) => (
                <tr
                  key={row.month}
                  onClick={() => router.push(`/reports/${row.month}`)}
                  className="hover:bg-[#EFECE5]/60 cursor-pointer"
                >
                  <td className="py-3 pr-4 font-medium text-[#141413]">
                    <span className="inline-flex items-center gap-1.5">
                      <ChevronRight className="w-3.5 h-3.5 text-[#C84B31]" strokeWidth={1.5} />
                      <span>{row.month}</span>
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right text-[#141413]">{formatINR(row.income)}</td>
                  <td className="py-3 px-4 text-right text-[#C84B31]">{formatINR(row.expense)}</td>
                  <td className="py-3 px-4 text-right font-semibold text-[#141413]">{formatINR(row.saved)}</td>
                  <td className="py-3 px-4 text-right text-[#5C5A55]">{row.savingsRate}%</td>
                  <td className="py-3 pl-4 text-right text-[#C84B31]">{formatINR(row.impulse)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
