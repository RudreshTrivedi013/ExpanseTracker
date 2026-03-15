import { Pipe, PipeTransform } from '@angular/core';

@Pipe({ name: 'inr', standalone: true })
export class InrPipe implements PipeTransform {
  transform(value: number | null | undefined): string {
    if (value == null) return '₹0';
    return '₹' + Number(value).toLocaleString('en-IN', { maximumFractionDigits: 2 });
  }
}
