import { Directive, ElementRef, inject } from '@angular/core';

/** Opens the date or time picker on a tap anywhere in the field, not only on its small icon. */
@Directive({
  selector: 'input[appPicker]',
  exportAs: 'appPicker',
  host: { '(click)': 'open($event)' },
})
export class Picker {
  private readonly input = inject<ElementRef<HTMLInputElement>>(ElementRef).nativeElement;

  open(tap?: Event): void {
    try {
      this.input.showPicker();
      // The browser may open the picker for a tap itself; once is enough.
      tap?.preventDefault();
    } catch {
      // Not supported, or not allowed here: the field still works as the browser made it.
      this.input.focus();
    }
  }
}
