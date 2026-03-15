import { Component, inject, signal, computed, OnInit, OnDestroy, AfterViewInit, ElementRef, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Chart, ChartConfiguration, registerables } from 'chart.js';
import { ExpenseService } from '../../core/services/expense.service';
import { ToastService } from '../../core/services/toast.service';
import { TransactionModalComponent } from '../../shared/components/transaction-modal.component';
import { InrPipe } from '../../shared/pipes/inr.pipe';
import { Transaction } from '../../core/models/transaction.model';
import { getCategoryById } from '../../core/models/categories.const';

Chart.register(...registerables);

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink, TransactionModalComponent, InrPipe],
  template: `
    <div class="dashboard">
      <!-- Header -->
      <div class="page-header fade-up">
        <div>
          <h1 class="page-title">Dashboard</h1>
          <p class="page-subtitle">{{ currentMonthLabel }}</p>
        </div>
        <div class="header-actions">
          <button class="btn btn-ghost" (click)="expenseService.exportCSV(); toastService.success('CSV exported ✓')">
            ↓ Export CSV
          </button>
          <button class="btn btn-primary" (click)="openModal()">
            + Add Transaction
          </button>
        </div>
      </div>

      <!-- Stats -->
      <div class="stats-grid" style="animation-delay:.08s" class="fade-up">
        <div class="stat-card stat-card--income">
          <div class="stat-card__label">Total Income</div>
          <div class="stat-card__value">{{ stats().income | inr }}</div>
          <div class="stat-card__sub">this month</div>
        </div>
        <div class="stat-card stat-card--expense">
          <div class="stat-card__label">Total Expenses</div>
          <div class="stat-card__value">{{ stats().expenses | inr }}</div>
          <div class="stat-card__sub">this month</div>
        </div>
        <div class="stat-card stat-card--budget">
          <div class="stat-card__label">Budget Used</div>
          <div class="stat-card__value">{{ stats().budgetUsedPct }}%</div>
          <div class="stat-card__sub">of {{ stats().totalBudget | inr }} limit</div>
        </div>
        <div class="stat-card stat-card--balance">
          <div class="stat-card__label">Net Balance</div>
          <div class="stat-card__value" [class.negative]="stats().balance < 0">
            {{ stats().balance | inr }}
          </div>
          <div class="stat-card__sub">income − expenses</div>
        </div>
      </div>

      <!-- Body grid -->
      <div class="body-grid">
        <!-- Recent Transactions -->
        <div class="panel">
          <div class="panel__header">
            <span class="panel__header-title">Recent Transactions</span>
            <a routerLink="/transactions" class="btn btn-ghost btn-sm">View all →</a>
          </div>
          <div class="panel__body">
            @if (recentTransactions().length === 0) {
              <div class="empty-state">
                <div class="emoji">💸</div>
                <p>No transactions yet</p>
                <small>Click "Add Transaction" to get started</small>
              </div>
            } @else {
              <div class="txn-list">
                @for (t of recentTransactions(); track t.id) {
                  <div class="txn-row">
                    <div class="cat-icon" [style.background]="getCat(t.category).color + '22'">
                      {{ getCat(t.category).emoji }}
                    </div>
                    <div class="txn-info">
                      <div class="txn-name">{{ t.name }}</div>
                      <div class="txn-meta">{{ getCat(t.category).label }}{{ t.tag ? ' · #' + t.tag : '' }}</div>
                    </div>
                    <div class="txn-date">{{ t.date | date:'d MMM' }}</div>
                    <div class="txn-amount" [class.income]="t.type === 'income'" [class.expense]="t.type === 'expense'">
                      {{ t.type === 'income' ? '+' : '−' }} {{ t.amount | inr }}
                    </div>
                  </div>
                }
              </div>
            }
          </div>
        </div>

        <!-- Right column -->
        <div class="right-col">
          <!-- Donut chart -->
          <div class="panel">
            <div class="panel__header">
              <span class="panel__header-title">Spending by Category</span>
            </div>
            <div class="panel__body">
              <div class="chart-wrap">
                <canvas #donutCanvas></canvas>
              </div>
            </div>
          </div>

          <!-- Budget status -->
          <div class="panel">
            <div class="panel__header">
              <span class="panel__header-title">Budget Status</span>
              <a routerLink="/budget" class="btn btn-ghost btn-sm">Manage →</a>
            </div>
            <div class="panel__body">
              @if (expenseService.budgetStatuses().length === 0) {
                <div class="empty-state" style="padding:24px 0">
                  <p>No budgets configured</p>
                </div>
              } @else {
                @for (b of expenseService.budgetStatuses(); track b.category.id) {
                  <div class="budget-item">
                    <div class="budget-row">
                      <span class="budget-name">{{ b.category.emoji }} {{ b.category.label }}</span>
                      <span class="budget-nums" [class.over]="b.isOver" [class.warn]="b.isWarning">
                        {{ b.spent | inr }} / {{ b.limit | inr }}
                      </span>
                    </div>
                    <div class="budget-track">
                      <div class="budget-fill"
                           [style.width.%]="b.pct"
                           [style.background]="b.isOver ? 'var(--red)' : b.isWarning ? 'var(--yellow)' : b.category.color">
                      </div>
                    </div>
                  </div>
                }
              }
            </div>
          </div>
        </div>
      </div>
    </div>

    <app-transaction-modal
      [isOpen]="modalOpen()"
      [editingTransaction]="null"
      (close)="modalOpen.set(false)"
      (saved)="refreshChart()">
    </app-transaction-modal>
  `,
  styles: [`
    .dashboard { animation: fadeUp .45s ease both; }

    .page-header {
      display: flex; justify-content: space-between; align-items: flex-start;
      margin-bottom: 28px;
    }
    .page-title { font-size: 28px; }
    .page-subtitle { color: var(--muted); font-size: 13px; margin-top: 4px; }
    .header-actions { display: flex; gap: 10px; }

    .stats-grid {
      display: grid; grid-template-columns: repeat(4,1fr); gap: 16px;
      margin-bottom: 24px;
      @media (max-width: 900px) { grid-template-columns: repeat(2,1fr); }
    }
    .stat-card {
      background: var(--card); border: 1px solid var(--border);
      border-radius: 16px; padding: 20px;
      position: relative; overflow: hidden;
      transition: var(--transition);
      &:hover { transform: translateY(-2px); box-shadow: var(--shadow); }
      &::before { content:''; position:absolute; top:0;left:0;right:0;height:2px; }
      &--income::before  { background: var(--accent); }
      &--expense::before { background: var(--accent2); }
      &--budget::before  { background: var(--accent3); }
      &--balance::before { background: var(--accent4); }
    }
    .stat-card__label { font-size: 11px; color: var(--muted); text-transform: uppercase; letter-spacing: 1px; margin-bottom: 10px; }
    .stat-card__value {
      font-family: var(--font-display); font-size: 26px; font-weight: 700;
      .stat-card--income &  { color: var(--accent); }
      .stat-card--expense & { color: var(--accent2); }
      .stat-card--budget &  { color: var(--accent3); }
      .stat-card--balance & { color: var(--accent4); }
      &.negative { color: var(--red) !important; }
    }
    .stat-card__sub { font-size: 11px; color: var(--muted); margin-top: 6px; }

    .body-grid {
      display: grid; grid-template-columns: 1fr 320px; gap: 20px;
      @media (max-width: 1100px) { grid-template-columns: 1fr; }
    }
    .right-col { display: flex; flex-direction: column; gap: 20px; }

    .txn-list { display: flex; flex-direction: column; gap: 2px; }
    .txn-row {
      display: grid; grid-template-columns: auto 1fr auto auto;
      align-items: center; gap: 13px;
      padding: 11px 14px; border-radius: 10px;
      border: 1px solid transparent;
      transition: var(--transition);
      &:hover { background: rgba(255,255,255,0.025); border-color: var(--border); }
    }
    .txn-name { font-size: 13px; font-weight: 500; }
    .txn-meta { font-size: 11px; color: var(--muted); margin-top: 2px; }
    .txn-date { font-size: 11px; color: var(--muted); }
    .txn-amount {
      font-family: var(--font-display); font-size: 14px; font-weight: 700;
      &.income  { color: var(--green); }
      &.expense { color: var(--red); }
    }

    .chart-wrap { height: 200px; position: relative; }

    .budget-item { margin-bottom: 16px; &:last-child { margin-bottom: 0; } }
    .budget-row { display: flex; justify-content: space-between; align-items: center; margin-bottom: 7px; }
    .budget-name { font-size: 12px; }
    .budget-nums { font-size: 11px; color: var(--muted); &.over { color: var(--red); } &.warn { color: var(--yellow); } }
    .budget-track { height: 5px; background: var(--border); border-radius: 3px; overflow: hidden; }
    .budget-fill { height: 100%; border-radius: 3px; transition: width .6s cubic-bezier(.4,0,.2,1); }
  `]
})
export class DashboardComponent implements AfterViewInit, OnDestroy {
  @ViewChild('donutCanvas') donutCanvas!: ElementRef<HTMLCanvasElement>;

  expenseService = inject(ExpenseService);
  toastService   = inject(ToastService);

  modalOpen = signal(false);
  stats = this.expenseService.monthStats;

  getCat = getCategoryById;

  private donutChart: Chart | null = null;

  get currentMonthLabel(): string {
    return new Date().toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
  }

  recentTransactions = computed(() =>
    [...this.expenseService.transactions()]
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .slice(0, 8)
  );

  ngAfterViewInit() { this.buildDonut(); }
  ngOnDestroy()     { this.donutChart?.destroy(); }

  openModal()    { this.modalOpen.set(true); }
  refreshChart() { setTimeout(() => this.buildDonut(), 50); }

  buildDonut() {
    const totals = this.expenseService.getCategoryTotals('expense');
    if (!totals.length || !this.donutCanvas) return;
    this.donutChart?.destroy();
    this.donutChart = new Chart(this.donutCanvas.nativeElement, {
      type: 'doughnut',
      data: {
        labels: totals.map(t => t.category.label),
        datasets: [{
          data: totals.map(t => t.total),
          backgroundColor: totals.map(t => t.category.color),
          borderWidth: 0,
          hoverOffset: 6,
        }],
      },
      options: {
        responsive: true, maintainAspectRatio: false, cutout: '72%',
        plugins: {
          legend: { position: 'bottom', labels: { color: '#5a5a7a', font: { family: 'DM Mono', size: 11 }, boxWidth: 10, padding: 10 } },
          tooltip: { callbacks: { label: ctx => ` ₹${Number(ctx.raw).toLocaleString('en-IN')}` } },
        },
      },
    } as ChartConfiguration);
  }
}
