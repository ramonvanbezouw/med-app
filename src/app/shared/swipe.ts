import { Directive, ElementRef, inject, output } from '@angular/core';

const MIN = 50;

/**
 * Reports a sideways swipe with a finger. Scrolling up and down and zooming stay with the
 * browser, which then cancels the pointer, so those never count as a swipe.
 */
@Directive({
  selector: '[appSwipe]',
  exportAs: 'appSwipe',
  host: {
    // As tall as the screen, to swipe below a short page too.
    class: 'swipes',
    style: 'touch-action: pan-y pinch-zoom',
    '(pointerdown)': 'start($event)',
    '(pointerup)': 'end($event)',
    '(pointercancel)': 'from = null',
  },
})
export class Swipe {
  /** 1 for a swipe to the left, to what comes next, and -1 for one to the right. */
  readonly appSwipe = output<1 | -1>();

  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  protected from: { id: number; x: number; y: number } | null = null;

  protected start(e: PointerEvent): void {
    // A second finger means zooming.
    this.from =
      e.pointerType === 'touch' && e.isPrimary
        ? { id: e.pointerId, x: e.clientX, y: e.clientY }
        : null;
  }

  protected end(e: PointerEvent): void {
    const from = this.from;
    this.from = null;
    if (from?.id !== e.pointerId) return;
    const dx = e.clientX - from.x;
    if (Math.abs(dx) < MIN || Math.abs(dx) < 2 * Math.abs(e.clientY - from.y)) return;
    this.appSwipe.emit(dx < 0 ? 1 : -1);
  }

  /** Shows what was swiped to: from its top, where the title is, and sliding in from its side. */
  slideIn(from: 1 | -1): void {
    scrollTo(0, 0);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    this.el.animate([{ transform: `translateX(${from * 48}px)`, opacity: 0 }, {}], {
      duration: 180,
      easing: 'ease-out',
    });
  }
}
