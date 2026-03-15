import { Category } from './transaction.model';

export const CATEGORIES: Category[] = [
  { id: 'food',          label: 'Food & Dining',    emoji: '🍜', color: '#ff4f6d' },
  { id: 'transport',     label: 'Transport',         emoji: '🚌', color: '#f0a500' },
  { id: 'shopping',      label: 'Shopping',          emoji: '🛍️',  color: '#7c5cfc' },
  { id: 'health',        label: 'Health',            emoji: '💊', color: '#00e5c3' },
  { id: 'bills',         label: 'Bills & Utilities', emoji: '⚡', color: '#ff6b35' },
  { id: 'housing',       label: 'Housing',           emoji: '🏠', color: '#0099ff' },
  { id: 'entertainment', label: 'Entertainment',     emoji: '🎮', color: '#e91e8c' },
  { id: 'education',     label: 'Education',         emoji: '📚', color: '#00bcd4' },
  { id: 'income',        label: 'Income',            emoji: '💰', color: '#00c896' },
  { id: 'other',         label: 'Other',             emoji: '📦', color: '#5a5a7a' },
];

export const EXPENSE_CATEGORIES = CATEGORIES.filter(c => c.id !== 'income');
export const BUDGET_CATEGORIES  = CATEGORIES.filter(c => c.id !== 'income' && c.id !== 'other');

export function getCategoryById(id: string): Category {
  return CATEGORIES.find(c => c.id === id) ?? CATEGORIES[CATEGORIES.length - 1];
}
