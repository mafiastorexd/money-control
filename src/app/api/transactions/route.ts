import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import db, { ensureDb } from '@/lib/db';

export async function GET(req: NextRequest) {
  try {
    await ensureDb();
    const { searchParams } = new URL(req.url);
    const type = searchParams.get('type');
    const category = searchParams.get('category');
    const paymentMode = searchParams.get('payment_mode');
    const impulseOnly = searchParams.get('impulse') === '1';
    const search = searchParams.get('q')?.trim().toLowerCase();

    let sql = 'SELECT * FROM transactions WHERE 1=1';
    const args: (string | number)[] = [];

    if (type === 'expense' || type === 'income') {
      sql += ' AND type = ?';
      args.push(type);
    }
    if (category && category !== 'All') {
      sql += ' AND category = ?';
      args.push(category);
    }
    if (paymentMode && paymentMode !== 'All') {
      sql += ' AND payment_mode = ?';
      args.push(paymentMode);
    }
    if (impulseOnly) {
      sql += ' AND is_impulse = 1';
    }
    if (search) {
      sql += ' AND (LOWER(note) LIKE ? OR LOWER(category) LIKE ?)';
      args.push(`%${search}%`, `%${search}%`);
    }

    sql += ' ORDER BY date DESC, id DESC';

    const result = await db.execute({ sql, args });
    return NextResponse.json(result.rows);
  } catch (err) {
    console.error('GET /api/transactions error:', err);
    return NextResponse.json({ error: 'Failed to fetch transactions' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    await ensureDb();
    const body = await req.json();
    const { type, amount, category, payment_mode, note, is_impulse, date } = body;

    if (!type || !['expense', 'income'].includes(type)) {
      return NextResponse.json({ error: 'Invalid transaction type' }, { status: 400 });
    }
    const numAmount = Number(amount);
    if (!Number.isFinite(numAmount) || numAmount <= 0 || numAmount > 10_000_000) {
      return NextResponse.json({ error: 'Amount must be between 1 and 10,000,000' }, { status: 400 });
    }

    const cleanCategory = String(category || 'Other').trim().slice(0, 60) || 'Other';
    const cleanNote = String(note || '').trim().slice(0, 200);
    const cleanMode = ['UPI', 'Cash', 'Card', 'Bank'].includes(String(payment_mode)) ? String(payment_mode) : 'UPI';
    const txDate = typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : new Date().toISOString().slice(0, 10);

    const info = await db.execute({
      sql: 'INSERT INTO transactions (type, amount, category, payment_mode, note, is_impulse, date) VALUES (?, ?, ?, ?, ?, ?, ?)',
      args: [type, numAmount, cleanCategory, cleanMode, cleanNote, is_impulse ? 1 : 0, txDate],
    });

    const created = await db.execute({
      sql: 'SELECT * FROM transactions WHERE id = ?',
      args: [Number(info.lastInsertRowid)],
    });

    revalidatePath('/');
    revalidatePath('/transactions');
    revalidatePath('/budgets');
    revalidatePath('/reports');

    return NextResponse.json(created.rows[0], { status: 201 });
  } catch (err) {
    console.error('POST /api/transactions error:', err);
    return NextResponse.json({ error: 'Failed to create transaction' }, { status: 500 });
  }
}
