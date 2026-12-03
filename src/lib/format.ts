export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export const EXPENSE_CATEGORIES = [
  'Chai Sutta',
  'Food Delivery',
  'Groceries',
  'Shopping',
  'Transport',
  'Rent & Bills',
  'Subscriptions',
  'Entertainment',
  'Health',
  'Other',
] as const;

export const INCOME_CATEGORIES = ['Salary', 'Freelance', 'Business', 'Gift', 'Other'] as const;

export const PAYMENT_MODES = ['UPI', 'Cash', 'Card', 'Bank'] as const;
