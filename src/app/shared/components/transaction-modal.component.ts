import {
  Component, inject, signal, computed, input, output, effect
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Transaction } from '../../core/models/transaction.model';
import { CATEGORIES } from '../../core/models/categories.const';
import { ExpenseService } from '../../core/services/expense.service';
import { ToastService } from '../../core/services/toast.service';

@Component({
  selector: 'app-transaction-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="modal-overlay" [class.open]="isOpen()" (click)="onOverlayClick($event)">
      <div class="modal scale-in">
        <div class="modal__header">
          <h3 class="modal__title">{{ editingTransaction() ? 'Edit Transaction' : 'New Transaction' }}</h3>
          <button class="btn btn-icon" (click)="close.emit()">✕</button>
        </div>

        <!-- Type Toggle -->
        <div class="type-toggle">
          <button class="type-btn" [class.active-expense]="form.type === 'expense'"
                  (click)="setType('expense')">
            <span>— Expense</span>
          </button>
          <button class="type-btn" [class.active-income]="form.type === 'income'"
                  (click)="setType('income')">
            <span>+ Income</span>
          </button>
        </div>

        <div class="modal__body">
          <div class="form-grid">
            <div class="form-group full">
              <label>Description *</label>
              <input type="text" [(ngModel)]="form.name" placeholder="e.g. Swiggy order" />
            </div>

            <div class="form-group">
              <label>Amount (₹) *</label>
              <input
                type="number"
                [(ngModel)]="form.amount"
                placeholder="0.00"
                min="0"
                step="1"
                (keydown)="blockMinus($event)"
                (input)="clampAmount($event)"
                (paste)="blockNegativePaste($event)"
              />
            </div>

            <div class="form-group">
              <label>Date *</label>
              <input type="date" [(ngModel)]="form.date" />
            </div>

            <div class="form-group">
              <label>Category</label>
              <select [(ngModel)]="form.category">
                @for (cat of categories; track cat.id) {
                  <option [value]="cat.id">{{ cat.emoji }} {{ cat.label }}</option>
                }
              </select>
            </div>

            <div class="form-group">
              <label>Tag</label>
              <input type="text" [(ngModel)]="form.tag" placeholder="e.g. work, personal" />
            </div>

            <div class="form-group full">
              <label>Note</label>
              <input type="text" [(ngModel)]="form.note" placeholder="Optional note..." />
            </div>
          </div>
        </div>

        <div class="modal__footer">
          <button class="btn btn-ghost" (click)="close.emit()">Cancel</button>
          <button class="btn btn-primary" (click)="save()" [disabled]="!isValid()">
            {{ editingTransaction() ? 'Update' : 'Add Transaction' }}
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .modal-overlay {
      position: fixed; inset: 0;
      background: rgba(0,0,0,0.72);
      backdrop-filter: blur(8px);
      display: flex; align-items: center; justify-content: center;
      z-index: 1000;
      opacity: 0; pointer-events: none;
      transition: opacity 0.2s;
      padding: 20px;
    }
    .modal-overlay.open { opacity: 1; pointer-events: all; }
    .modal-overlay.open .modal { animation: scaleIn 0.28s cubic-bezier(0.34,1.56,0.64,1) both; }

    .modal {
      background: var(--card);
      border: 1px solid var(--border);
      border-radius: 20px;
      width: 480px; max-width: 100%;
      box-shadow: 0 24px 80px rgba(0,0,0,0.65);
      overflow: hidden;
    }

    .modal__header {
      padding: 22px 24px 0;
      display: flex; justify-content: space-between; align-items: center;
    }
    .modal__title { font-family: var(--font-display); font-size: 18px; font-weight: 800; }

    .modal__body { padding: 0 24px; }
    .modal__footer {
      padding: 18px 24px 22px;
      display: flex; justify-content: flex-end; gap: 10px;
      border-top: 1px solid var(--border);
      margin-top: 20px;
    }

    .type-toggle {
      display: grid; grid-template-columns: 1fr 1fr;
      margin: 18px 24px 20px;
      border-radius: 12px; overflow: hidden;
      border: 1px solid var(--border);
    }
    .type-btn {
      padding: 10px; text-align: center; cursor: pointer;
      font-size: 13px; font-family: var(--font-mono);
      transition: all 0.15s; border: none;
      background: transparent; color: var(--muted);
      &:hover { background: rgba(255,255,255,0.03); color: var(--text); }
      &.active-expense { background: rgba(255,79,109,0.12); color: var(--red); }
      &.active-income  { background: rgba(0,229,195,0.1);  color: var(--accent); }
    }

    .form-grid {
      display: grid; grid-template-columns: 1fr 1fr; gap: 16px;
      .full { grid-column: 1 / -1; }
    }
  `]
})
export class TransactionModalComponent {
  isOpen = input<boolean>(false);
  editingTransaction = input<Transaction | null>(null);
  close = output<void>();
  saved = output<void>();

  private expenseService = inject(ExpenseService);
  private toastService   = inject(ToastService);

  categories = CATEGORIES;

  form: Partial<Transaction> = this.defaultForm();

  constructor() {
    effect(() => {
      if (!this.isOpen()) return;
      const t = this.editingTransaction();
      this.form = t ? { ...t } : this.defaultForm();
    });
  }

  defaultForm(): Partial<Transaction> {
    return {
      name: '', amount: undefined, type: 'expense',
      category: 'food', date: new Date().toISOString().split('T')[0],
      tag: '', note: '',
    };
  }

  setType(type: 'expense' | 'income') {
    this.form.type     = type;
    this.form.category = type === 'income' ? 'income' : 'food';
  }

  // Layer 1: Block the minus key and 'e' (scientific notation) before it's typed
  blockMinus(e: KeyboardEvent) {
    if (e.key === '-' || e.key === 'e' || e.key === 'E') {
      e.preventDefault();
    }
  }

  // Layer 2: If a negative value somehow slips through (e.g. via mouse scroll),
  // clamp it to 0 immediately on input
  clampAmount(e: Event) {
    const input = e.target as HTMLInputElement;
    const val = parseFloat(input.value);
    if (!isNaN(val) && val < 0) {
      input.value = '0';
      this.form.amount = 0;
    }
  }

  // Layer 3: Block pasting a negative number
  blockNegativePaste(e: ClipboardEvent) {
    const pasted = e.clipboardData?.getData('text') ?? '';
    if (parseFloat(pasted) < 0) {
      e.preventDefault();
    }
  }

  isValid(): boolean {
    return !!(this.form.name?.trim() && this.form.amount != null && this.form.amount >= 0 && this.form.date);
  }

  save() {
    if (!this.isValid()) return;
    const editing = this.editingTransaction();
    if (editing) {
      this.expenseService.updateTransaction(this.form as Transaction);
      this.toastService.success('Transaction updated ✓');
    } else {
      this.expenseService.addTransaction(this.form as Omit<Transaction, 'id'>);
      this.toastService.success('Transaction added ✓');
    }
    this.saved.emit();
    this.form = this.defaultForm();
  }

  onOverlayClick(e: MouseEvent) {
    if ((e.target as HTMLElement).classList.contains('modal-overlay')) {
      this.close.emit();
    }
  }
}