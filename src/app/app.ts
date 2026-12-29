import { ChangeDetectionStrategy, Component, DOCUMENT, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { Cheer } from './core/cheer';
import { Logger } from './core/logger';
import { Store } from './core/store';
import { ThemeService } from './core/theme.service';
import { ToastService } from './core/toast';
import { UpdateService } from './core/update.service';
import { SpotSheet } from './features/log/spot-sheet';
import { UseSheet } from './features/log/use-sheet';
import { CheeringBear } from './shared/cheering-bear';
import { Icon, IconName } from './shared/icon';
import { Text, tr } from './core/i18n';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, Icon, SpotSheet, UseSheet, CheeringBear],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  protected readonly tr = tr;
  protected readonly store = inject(Store);
  protected readonly toast = inject(ToastService);
  protected readonly logger = inject(Logger);
  protected readonly cheer = inject(Cheer);
  protected readonly update = inject(UpdateService);

  protected readonly tabs: { path: string; label: Text; icon: IconName }[] = [
    { path: '/', label: 'Today', icon: 'today' },
    { path: '/week', label: 'Week', icon: 'week' },
    { path: '/medicines', label: 'Medicines', icon: 'meds' },
    { path: '/inventory', label: 'Inventory', icon: 'inventory' },
  ];
  protected readonly url = signal('/');
  protected readonly fullscreen = signal(false);

  constructor() {
    inject(ThemeService);
    this.update.start();
    const router = inject(Router);
    const doc = inject(DOCUMENT);
    let first = true;
    router.events.subscribe((e) => {
      if (!(e instanceof NavigationEnd)) return;
      const path = e.urlAfterRedirects.split(/[?#]/)[0];
      const moved = path !== this.url();
      this.url.set(path);
      if (moved) this.cheer.clear();
      let r = router.routerState.snapshot.root;
      while (r.firstChild) r = r.firstChild;
      this.fullscreen.set(!!r.data['fullscreen']);
      // Move focus to the new page's title, so screen readers announce the change.
      if (!first && moved)
        setTimeout(() => doc.querySelector<HTMLElement>('main h1')?.focus({ preventScroll: true }));
      first = false;
    });
  }

  protected reload(): void {
    location.reload();
  }

  protected active(path: string): boolean {
    return path === '/' ? this.url() === '/' : this.url().startsWith(path);
  }
}
