import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import db, { ensureDb } from '@/lib/db';

export async function DELETE(_req: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    await ensureDb();
    const { id } = await context.params;
    const info = await db.execute({
      sql: 'DELETE FROM transactions WHERE id = ?',
      args: [Number(id)],
    });
    if (info.rowsAffected === 0) {
      return NextResponse.json({ error: 'Transaction not found' }, { status: 404 });
    }
    revalidatePath('/');
    revalidatePath('/transactions');
    revalidatePath('/budgets');
    revalidatePath('/reports');
    return NextResponse.json({ deleted: true });
  } catch (err) {
    console.error('DELETE /api/transactions/[id] error:', err);
    return NextResponse.json({ error: 'Failed to delete transaction' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    await ensureDb();
    const { id } = await context.params;
    const body = await req.json();
    const { is_impulse, note, category, amount } = body;

    const existingRes = await db.execute({
      sql: 'SELECT * FROM transactions WHERE id = ?',
      args: [Number(id)],
    });
    const existing = existingRes.rows[0];
    if (!existing) {
      return NextResponse.json({ error: 'Transaction not found' }, { status: 404 });
    }

    await db.execute({
      sql: 'UPDATE transactions SET is_impulse = ?, note = ?, category = ?, amount = ? WHERE id = ?',
      args: [
        is_impulse !== undefined ? (is_impulse ? 1 : 0) : Number(existing.is_impulse),
        note !== undefined ? String(note) : String(existing.note ?? ''),
        category !== undefined ? String(category) : String(existing.category),
        amount !== undefined ? Number(amount) : Number(existing.amount),
        Number(id),
      ],
    });

    const updated = await db.execute({
      sql: 'SELECT * FROM transactions WHERE id = ?',
      args: [Number(id)],
    });

    revalidatePath('/');
    revalidatePath('/transactions');
    revalidatePath('/budgets');
    revalidatePath('/reports');

    return NextResponse.json(updated.rows[0]);
  } catch (err) {
    console.error('PATCH /api/transactions/[id] error:', err);
    return NextResponse.json({ error: 'Failed to update transaction' }, { status: 500 });
  }
}
