'use client';

import { useCallback, useEffect, useState } from 'react';
import { Trash2, Plus, Target } from 'lucide-react';
import { formatINR } from '@/lib/format';

interface Goal {
  id: number;
  title: string;
  target_amount: number;
  saved_amount: number;
  deadline: string;
}

export default function GoalsPage() {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [title, setTitle] = useState('');
  const [target, setTarget] = useState('');
  const [deadline, setDeadline] = useState('');

  const loadGoals = useCallback(async () => {
    const res = await fetch('/api/goals');
    const data = await res.json();
    setGoals(Array.isArray(data) ? data : []);
  }, []);

  useEffect(() => {
    loadGoals();
  }, [loadGoals]);

  const createGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !target) return;
    await fetch('/api/goals', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, target_amount: Number(target), deadline }),
    });
    setTitle('');
    setTarget('');
    setDeadline('');
    loadGoals();
  };

  const addSavings = async (id: number, amount: number) => {
    await fetch('/api/goals', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, add_amount: amount }),
    });
    loadGoals();
  };

  const deleteGoal = async (id: number) => {
    await fetch(`/api/goals?id=${id}`, { method: 'DELETE' });
    loadGoals();
  };

  return (
    <div className="space-y-8">
      <div>
        <p className="text-[11px] uppercase tracking-widest text-[#5C5A55]">Targets</p>
        <h1 className="font-display text-4xl text-[#141413] mt-1">Savings Goals</h1>
      </div>

      <form onSubmit={createGoal} className="border-y border-[#D8D4CC] py-5 grid grid-cols-1 sm:grid-cols-4 gap-3">
        <input
          type="text"
          required
          placeholder="Goal name (e.g. Emergency Fund)"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="rounded-sm bg-white border border-[#D8D4CC] px-3 py-2 text-sm text-[#141413]"
        />
        <input
          type="number"
          required
          min="500"
          placeholder="Target ₹"
          value={target}
          onChange={(e) => setTarget(e.target.value)}
          className="rounded-sm bg-white border border-[#D8D4CC] px-3 py-2 text-sm text-[#141413]"
        />
        <input
          type="date"
          value={deadline}
          onChange={(e) => setDeadline(e.target.value)}
          className="rounded-sm bg-white border border-[#D8D4CC] px-3 py-2 text-sm text-[#141413]"
        />
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-1.5 rounded-sm bg-[#141413] hover:bg-[#2C2B29] text-xs uppercase tracking-wider font-medium text-[#F7F5F0] py-2 px-4 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5 shrink-0" strokeWidth={1.5} aria-hidden="true" />
          <span>Create Goal</span>
        </button>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {goals.map((g) => {
          const pct = Math.min(100, Math.round((g.saved_amount / g.target_amount) * 100));
          return (
            <div key={g.id} className="border-b border-[#D8D4CC] pb-6 space-y-4">
              <div className="flex items-start justify-between">
                <div className="flex items-start gap-2.5">
                  <Target className="w-4 h-4 text-[#C84B31] mt-1.5 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                  <div>
                    <h3 className="font-display text-2xl text-[#141413]">{g.title}</h3>
                    <p className="text-xs text-[#5C5A55]">{g.deadline ? `Target by ${g.deadline}` : 'No deadline'}</p>
                  </div>
                </div>
                <button
                  onClick={() => deleteGoal(g.id)}
                  aria-label="Delete goal"
                  className="p-1 text-[#5C5A55] hover:text-[#C84B31] cursor-pointer"
                >
                  <Trash2 className="w-4 h-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                </button>
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="font-semibold text-[#141413]">{formatINR(g.saved_amount)} saved</span>
                  <span className="text-[#5C5A55]">
                    of {formatINR(g.target_amount)} ({pct}%)
                  </span>
                </div>
                <div className="h-1.5 bg-[#D8D4CC] overflow-hidden">
                  <div className="h-full bg-[#C84B31]" style={{ width: `${pct}%` }} />
                </div>
              </div>

              <div className="flex gap-2">
                {[500, 1000, 5000].map((amt) => (
                  <button
                    key={amt}
                    onClick={() => addSavings(g.id, amt)}
                    className="flex-1 py-1.5 rounded-sm bg-white hover:bg-[#EFECE5] border border-[#D8D4CC] text-xs font-medium text-[#141413] cursor-pointer"
                  >
                    +₹{amt}
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
