import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import db, { ensureDb } from '@/lib/db';

export async function GET() {
  try {
    await ensureDb();
    const res = await db.execute('SELECT * FROM goals ORDER BY id DESC');
    return NextResponse.json(res.rows);
  } catch (err) {
    console.error('GET /api/goals error:', err);
    return NextResponse.json({ error: 'Failed to fetch goals' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    await ensureDb();
    const body = await req.json();
    const { title, target_amount, saved_amount, deadline } = body;
    if (!title || !Number.isFinite(Number(target_amount)) || Number(target_amount) <= 0) {
      return NextResponse.json({ error: 'Invalid goal details' }, { status: 400 });
    }
    const info = await db.execute({
      sql: 'INSERT INTO goals (title, target_amount, saved_amount, deadline) VALUES (?, ?, ?, ?)',
      args: [String(title), Number(target_amount), Number(saved_amount) || 0, String(deadline || '')],
    });

    const created = await db.execute({
      sql: 'SELECT * FROM goals WHERE id = ?',
      args: [Number(info.lastInsertRowid)],
    });
    revalidatePath('/goals');
    return NextResponse.json(created.rows[0], { status: 201 });
  } catch (err) {
    console.error('POST /api/goals error:', err);
    return NextResponse.json({ error: 'Failed to create goal' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    await ensureDb();
    const body = await req.json();
    const { id, add_amount } = body;
    const goalRes = await db.execute({
      sql: 'SELECT * FROM goals WHERE id = ?',
      args: [Number(id)],
    });
    const goal = goalRes.rows[0];
    if (!goal) {
      return NextResponse.json({ error: 'Goal not found' }, { status: 404 });
    }
    const newSaved = Math.max(0, Number(goal.saved_amount) + Number(add_amount || 0));
    await db.execute({
      sql: 'UPDATE goals SET saved_amount = ? WHERE id = ?',
      args: [newSaved, Number(id)],
    });
    const updated = await db.execute({
      sql: 'SELECT * FROM goals WHERE id = ?',
      args: [Number(id)],
    });
    revalidatePath('/goals');
    return NextResponse.json(updated.rows[0]);
  } catch (err) {
    console.error('PATCH /api/goals error:', err);
    return NextResponse.json({ error: 'Failed to update goal' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    await ensureDb();
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });
    await db.execute({
      sql: 'DELETE FROM goals WHERE id = ?',
      args: [Number(id)],
    });
    revalidatePath('/goals');
    return NextResponse.json({ deleted: true });
  } catch (err) {
    console.error('DELETE /api/goals error:', err);
    return NextResponse.json({ error: 'Failed to delete goal' }, { status: 500 });
  }
}
