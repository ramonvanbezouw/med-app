import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ThemeChoice, ThemeService } from '../../core/theme.service';
import { UpdateService } from '../../core/update.service';
import { AppMark } from '../../shared/app-mark';
import { Icon } from '../../shared/icon';

@Component({
  selector: 'app-settings',
  imports: [RouterLink, Icon, AppMark],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page">
      <header class="top">
        <a class="icon-btn" routerLink="/" aria-label="Back to today"><app-icon name="back" /></a>
        <h1 tabindex="-1">Settings</h1>
      </header>

      <h2 class="field-title">Appearance</h2>
      <div class="switch" role="group" aria-label="Appearance">
        @for (t of themes; track t.value) {
          <button
            type="button"
            [attr.aria-pressed]="theme.choice() === t.value"
            (click)="theme.set(t.value)"
          >
            {{ t.label }}
          </button>
        }
      </div>

      <h2 class="field-title">Updates</h2>
      <div class="card update">
        <span role="status">{{ status() }}</span>
        @if (update.available()) {
          <button type="button" class="btn small" (click)="update.apply()">Update</button>
        } @else {
          <button
            type="button"
            class="btn small soft"
            [disabled]="update.lastCheck() === 'checking'"
            (click)="update.check()"
          >
            Check
          </button>
        }
      </div>

      <h2 class="field-title">Your data</h2>
      <p class="card">
        Everything stays on this phone. Clearing your browser data also clears Doosje.
      </p>

      <div class="about">
        <app-mark />
        <b>Doosje</b>
        <span class="soft">What’s Inname?</span>
        <span class="soft version">Version {{ update.version }} ({{ update.build }})</span>
      </div>
    </div>
  `,
  styles: `
    .switch,
    .card {
      margin-bottom: 28px;
    }
    .update {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }
    .about {
      display: grid;
      justify-items: center;
      padding-top: 20px;
    }
    .about b {
      margin: 14px 0 4px;
      font-size: 26px;
      font-weight: 600;
    }
    .version {
      margin-top: 12px;
      font-size: 14px;
    }
  `,
})
export class SettingsPage {
  protected readonly theme = inject(ThemeService);
  protected readonly update = inject(UpdateService);
  protected readonly themes: { value: ThemeChoice; label: string }[] = [
    { value: 'light', label: 'Light' },
    { value: 'dark', label: 'Dark' },
    { value: 'auto', label: 'Auto' },
  ];

  protected readonly status = computed(() => {
    if (this.update.available()) return 'A new version is ready';
    switch (this.update.lastCheck()) {
      case 'checking':
        return 'Checking…';
      case 'latest':
        return 'You have the latest version';
      case 'failed':
        return "Couldn't check. Are you online?";
      case 'unsupported':
        return "Updates don't work in this browser";
      default:
        return `Version ${this.update.version}`;
    }
  });
}
