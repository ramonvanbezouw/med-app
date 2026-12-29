import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  afterNextRender,
  inject,
  input,
  linkedSignal,
  output,
  signal,
  viewChildren,
} from '@angular/core';
import { Med, callName } from '../../core/models';
import { Called } from '../../shared/called';
import { Icon } from '../../shared/icon';
import { MedIcon } from '../../shared/med-icon';
import { tr } from '../../core/i18n';

/** Near the top or bottom of the screen, a drag scrolls the page along. */
const EDGE = 110;

interface Drag {
  from: number;
  to: number;
  /** How far the row is from its own place, in pixels. */
  by: number;
}

/** Medicines to put in another order: drag a handle, or use the arrow keys on it. */
@Component({
  selector: 'app-sort',
  imports: [Icon, MedIcon, Called],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="rows" [class.dragging]="drag()">
      @for (m of order(); track m.id; let i = $index) {
        <div #row class="med" [class.up]="drag()?.from === i" [style.transform]="shift(i)">
          <app-med-icon [look]="m.look" [size]="42" />
          <span class="what">
            <b>{{ m | called }}</b>
          </span>
          <button
            type="button"
            class="icon-btn"
            [attr.aria-label]="tr('Move {0}', m | called)"
            (pointerdown)="start($event, i)"
            (pointermove)="move($event)"
            (pointerup)="drop()"
            (pointercancel)="drag.set(null)"
            (keydown.arrowUp)="step($event, i, -1)"
            (keydown.arrowDown)="step($event, i, 1)"
          >
            <app-icon name="handle" />
          </button>
        </div>
      }
    </div>
    <p class="visually-hidden" role="status">{{ said() }}</p>
  `,
  styleUrl: '../../shared/item-row.css',
  styles: `
    .med {
      padding: 6px 0;
      user-select: none;
      -webkit-user-select: none;
    }
    .icon-btn {
      margin-right: -10px;
      color: var(--soft);
      /* A drag on the handle moves the row instead of the page. */
      touch-action: none;
      cursor: grab;
    }
    .dragging .med {
      transition: transform 0.15s;
    }
    .dragging .up {
      position: relative;
      z-index: 1;
      margin: 0 -12px;
      width: calc(100% + 24px);
      padding: 6px 12px;
      border-color: transparent !important;
      border-radius: 16px;
      background: var(--acc-soft);
      transition: none;
    }
  `,
})
export class Sort {
  protected readonly tr = tr;
  readonly meds = input.required<readonly Med[]>();
  readonly sorted = output<Med[]>();

  /** Changes at once, while storing it takes a moment longer. */
  protected readonly order = linkedSignal(() => [...this.meds()]);
  protected readonly drag = signal<Drag | null>(null);
  protected readonly said = signal('');

  private readonly rows = viewChildren<ElementRef<HTMLElement>>('row');
  private readonly injector = inject(Injector);
  /** Where each row was on the page when the drag began. */
  private places: { top: number; height: number }[] = [];
  private startY = 0;
  private pointerY = 0;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.drag.set(null));
  }

  protected start(e: PointerEvent, i: number): void {
    if (this.drag() || e.button) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    this.places = this.rows().map((r) => {
      const box = r.nativeElement.getBoundingClientRect();
      return { top: box.top + scrollY, height: box.height };
    });
    this.pointerY = e.clientY;
    this.startY = e.clientY + scrollY;
    this.drag.set({ from: i, to: i, by: 0 });
    requestAnimationFrame(() => this.scrollAlong());
  }

  protected move(e: PointerEvent): void {
    this.pointerY = e.clientY;
    this.follow();
  }

  private follow(): void {
    const drag = this.drag();
    if (!drag) return;
    const own = this.places[drag.from];
    const last = this.places.at(-1)!;
    // It stays within its own list.
    const by = Math.min(
      Math.max(this.pointerY + scrollY - this.startY, this.places[0].top - own.top),
      last.top + last.height - own.top - own.height,
    );
    const middle = own.top + own.height / 2 + by;
    // Its new place is after every other row with its middle above it.
    const to = this.places.filter(
      (p, i) => i !== drag.from && p.top + p.height / 2 + this.lean(i, drag.from, own) < middle,
    ).length;
    this.drag.set({ ...drag, to, by });
  }

  /** Halfway into a neighbor is far enough to trade places with it. */
  private lean(i: number, from: number, own: { height: number }): number {
    return ((i > from ? -1 : 1) * own.height) / 2;
  }

  private scrollAlong(): void {
    if (!this.drag()) return;
    const below = this.pointerY - (innerHeight - EDGE);
    const above = EDGE - this.pointerY;
    const speed = below > 0 ? below : above > 0 ? -above : 0;
    if (speed) {
      scrollBy(0, speed / 8);
      this.follow();
    }
    requestAnimationFrame(() => this.scrollAlong());
  }

  protected drop(): void {
    const drag = this.drag();
    this.drag.set(null);
    if (drag && drag.to !== drag.from) this.put(drag.from, drag.to);
  }

  protected step(e: Event, i: number, by: number): void {
    e.preventDefault();
    const handle = e.currentTarget as HTMLElement;
    const to = i + by;
    if (this.drag() || to < 0 || to >= this.order().length) return;
    this.put(i, to);
    // Moving the row can take the focus off its handle.
    afterNextRender(() => handle.focus(), { injector: this.injector });
  }

  private put(from: number, to: number): void {
    const order = [...this.order()];
    const [med] = order.splice(from, 1);
    order.splice(to, 0, med);
    this.order.set(order);
    this.said.set(tr('{0} is now {1} of {2}', callName(med), to + 1, order.length));
    this.sorted.emit(order);
  }

  /** The dragged row follows the finger, and the rows it passes make room for it. */
  protected shift(i: number): string | null {
    const drag = this.drag();
    if (!drag) return null;
    const { from, to, by } = drag;
    if (i === from) return `translateY(${by}px)`;
    const height = this.places[from].height;
    if (i > from && i <= to) return `translateY(${-height}px)`;
    if (i < from && i >= to) return `translateY(${height}px)`;
    return null;
  }
}
