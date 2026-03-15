import { Component, inject, AfterViewInit, OnDestroy, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Chart, ChartConfiguration, registerables } from 'chart.js';
import { ExpenseService } from '../../core/services/expense.service';
import { InrPipe } from '../../shared/pipes/inr.pipe';

Chart.register(...registerables);

@Component({
  selector: 'app-analytics',
  standalone: true,
  imports: [CommonModule, InrPipe],
  template: `
    <div class="analytics fade-up">
      <div class="page-header">
        <div>
          <h1 class="page-title">Analytics</h1>
          <p class="page-subtitle">Spending patterns & trends</p>
        </div>
      </div>

      <div class="analytics-grid">
        <!-- Bar chart - monthly -->
        <div class="panel">
          <div class="panel__header">
            <span class="panel__header-title">Monthly Income vs Expenses</span>
          </div>
          <div class="panel__body">
            <div style="height:240px;position:relative">
              <canvas #barCanvas></canvas>
            </div>
          </div>
        </div>

        <!-- Line chart - net savings -->
        <div class="panel">
          <div class="panel__header">
            <span class="panel__header-title">Net Savings Trend</span>
          </div>
          <div class="panel__body">
            <div style="height:240px;position:relative">
              <canvas #lineCanvas></canvas>
            </div>
          </div>
        </div>

        <!-- Category breakdown -->
        <div class="panel full">
          <div class="panel__header">
            <span class="panel__header-title">Category Breakdown — This Month</span>
          </div>
          <div class="panel__body">
            @if (catTotals.length === 0) {
              <div class="empty-state"><div class="emoji">📊</div><p>No expense data this month</p></div>
            } @else {
              <div class="cat-breakdown">
                @for (item of catTotals; track item.category.id) {
                  <div class="cat-item">
                    <div class="cat-item__header">
                      <span class="cat-item__label">{{ item.category.emoji }} {{ item.category.label }}</span>
                      <span class="cat-item__nums">
                        {{ item.total | inr }} <span style="color:var(--muted)">· {{ item.pct }}%</span>
                      </span>
                    </div>
                    <div class="prog-track">
                      <div class="prog-fill" [style.width.%]="item.pct" [style.background]="item.category.color"></div>
                    </div>
                  </div>
                }
              </div>
            }
          </div>
        </div>

        <!-- Summary cards -->
        <div class="summary-cards full">
          @for (card of summaryCards; track card.label) {
            <div class="summary-card">
              <div class="summary-card__emoji">{{ card.emoji }}</div>
              <div class="summary-card__value" [style.color]="card.color">{{ card.value | inr }}</div>
              <div class="summary-card__label">{{ card.label }}</div>
            </div>
          }
        </div>
      </div>
    </div>
  `,
  styles: [`
    .page-header { margin-bottom: 28px; }
    .page-title  { font-size: 28px; }
    .page-subtitle { color: var(--muted); font-size: 13px; margin-top: 4px; }

    .analytics-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 20px;
      .full { grid-column: 1 / -1; }
    }

    .cat-breakdown { display: flex; flex-direction: column; gap: 16px; }
    .cat-item__header { display: flex; justify-content: space-between; margin-bottom: 7px; font-size: 13px; }
    .cat-item__nums { font-size: 12px; }
    .prog-track { height: 6px; background: var(--border); border-radius: 3px; overflow: hidden; }
    .prog-fill  { height: 100%; border-radius: 3px; transition: width .6s cubic-bezier(.4,0,.2,1); }

    .summary-cards {
      display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px;
    }
    .summary-card {
      background: var(--card); border: 1px solid var(--border);
      border-radius: 16px; padding: 22px 18px; text-align: center;
      transition: var(--transition);
      &:hover { transform: translateY(-2px); box-shadow: var(--shadow); }
    }
    .summary-card__emoji { font-size: 26px; margin-bottom: 10px; }
    .summary-card__value { font-family: var(--font-display); font-size: 22px; font-weight: 700; }
    .summary-card__label { font-size: 11px; color: var(--muted); margin-top: 6px; text-transform: uppercase; letter-spacing: .8px; }
  `]
})
export class AnalyticsComponent implements AfterViewInit, OnDestroy {
  @ViewChild('barCanvas')  barCanvas!: ElementRef<HTMLCanvasElement>;
  @ViewChild('lineCanvas') lineCanvas!: ElementRef<HTMLCanvasElement>;

  expenseService = inject(ExpenseService);

  private barChart!: Chart;
  private lineChart!: Chart;

  catTotals: Array<{ category: any; total: number; pct: number }> = [];
  summaryCards: any[] = [];

  ngAfterViewInit() {
    const data = this.expenseService.getMonthlyChartData(6);
    this.buildBarChart(data);
    this.buildLineChart(data);
    this.buildCatTotals();
    this.buildSummaryCards();
  }

  ngOnDestroy() {
    this.barChart?.destroy();
    this.lineChart?.destroy();
  }

  buildCatTotals() {
    const totals = this.expenseService.getCategoryTotals('expense');
    const grand  = totals.reduce((s, t) => s + t.total, 0) || 1;
    this.catTotals = totals.map(t => ({
      category: t.category,
      total: t.total,
      pct: Math.round((t.total / grand) * 100),
    }));
  }

  buildSummaryCards() {
    const stats = this.expenseService.monthStats();
    const all   = this.expenseService.transactions();
    const totalIncome  = all.filter(t => t.type === 'income').reduce((s,t) => s + t.amount, 0);
    const totalExpense = all.filter(t => t.type === 'expense').reduce((s,t) => s + t.amount, 0);
    this.summaryCards = [
      { emoji: '💰', label: 'All-time Income',   value: totalIncome,         color: 'var(--accent)' },
      { emoji: '💸', label: 'All-time Expenses',  value: totalExpense,        color: 'var(--red)' },
      { emoji: '📊', label: 'This Month Income',  value: stats.income,        color: 'var(--accent4)' },
      { emoji: '🧾', label: 'This Month Expense', value: stats.expenses,      color: 'var(--accent3)' },
    ];
  }

  buildBarChart(data: any[]) {
    const chartOpts = {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { labels: { color: '#5a5a7a', font: { family: 'DM Mono', size: 11 } } } },
      scales: {
        x: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: '#5a5a7a', font: { family: 'DM Mono', size: 11 } } },
        y: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: '#5a5a7a', font: { family: 'DM Mono', size: 11 }, callback: (v: any) => `₹${Number(v).toLocaleString('en-IN')}` } },
      },
    };
    this.barChart = new Chart(this.barCanvas.nativeElement, {
      type: 'bar',
      data: {
        labels: data.map(d => d.label),
        datasets: [
          { label: 'Income',  data: data.map(d => d.income),  backgroundColor: 'rgba(0,229,195,0.55)', borderRadius: 6 },
          { label: 'Expense', data: data.map(d => d.expense), backgroundColor: 'rgba(255,79,109,0.55)', borderRadius: 6 },
        ],
      },
      options: chartOpts as any,
    });
  }

  buildLineChart(data: any[]) {
    this.lineChart = new Chart(this.lineCanvas.nativeElement, {
      type: 'line',
      data: {
        labels: data.map(d => d.label),
        datasets: [{
          label: 'Net Savings',
          data: data.map(d => d.net),
          borderColor: '#7c5cfc',
          backgroundColor: 'rgba(124,92,252,0.1)',
          fill: true, tension: 0.4,
          pointBackgroundColor: '#7c5cfc',
          pointRadius: 5, pointHoverRadius: 7,
        }],
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { labels: { color: '#5a5a7a', font: { family: 'DM Mono', size: 11 } } } },
        scales: {
          x: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: '#5a5a7a', font: { family: 'DM Mono', size: 11 } } },
          y: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: '#5a5a7a', font: { family: 'DM Mono', size: 11 }, callback: (v: any) => `₹${Number(v).toLocaleString('en-IN')}` } },
        },
      } as any,
    });
  }
}
