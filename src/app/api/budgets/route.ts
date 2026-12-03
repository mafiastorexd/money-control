import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import db, { ensureDb } from '@/lib/db';

export async function GET() {
  try {
    await ensureDb();
    const [budgetsRes, settingRes] = await Promise.all([
      db.execute('SELECT * FROM budgets ORDER BY category ASC'),
      db.execute("SELECT value FROM settings WHERE key = 'monthly_budget'"),
    ]);
    const settingVal = settingRes.rows[0]?.value;
    return NextResponse.json({
      monthlyBudget: settingVal !== undefined ? Number(settingVal) : 0,
      budgets: budgetsRes.rows,
    });
  } catch (err) {
    console.error('GET /api/budgets error:', err);
    return NextResponse.json({ error: 'Failed to fetch budgets' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    await ensureDb();
    const body = await req.json();
    if (body.monthlyBudget !== undefined) {
      const val = Number(body.monthlyBudget);
      if (!Number.isFinite(val) || val <= 0) {
        return NextResponse.json({ error: 'Invalid monthly budget' }, { status: 400 });
      }
      await db.execute({
        sql: "INSERT INTO settings (key, value) VALUES ('monthly_budget', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
        args: [String(val)],
      });
      revalidatePath('/');
      revalidatePath('/budgets');
      return NextResponse.json({ monthlyBudget: val });
    }

    const { category, monthly_limit } = body;
    if (!category || !Number.isFinite(Number(monthly_limit)) || Number(monthly_limit) <= 0) {
      return NextResponse.json({ error: 'Invalid category or limit' }, { status: 400 });
    }

    await db.execute({
      sql: 'INSERT INTO budgets (category, monthly_limit) VALUES (?, ?) ON CONFLICT(category) DO UPDATE SET monthly_limit = excluded.monthly_limit',
      args: [String(category), Number(monthly_limit)],
    });

    const updated = await db.execute({
      sql: 'SELECT * FROM budgets WHERE category = ?',
      args: [String(category)],
    });
    revalidatePath('/');
    revalidatePath('/budgets');
    return NextResponse.json(updated.rows[0]);
  } catch (err) {
    console.error('POST /api/budgets error:', err);
    return NextResponse.json({ error: 'Failed to save budget' }, { status: 500 });
  }
}
