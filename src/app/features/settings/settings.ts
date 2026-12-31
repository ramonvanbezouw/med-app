import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Palette, ThemeChoice, ThemeService } from '../../core/theme.service';
import { UpdateService } from '../../core/update.service';
import { AppMark } from '../../shared/app-mark';
import { Icon } from '../../shared/icon';
import { BackupCard } from './backup-card';
import { LANGUAGES, Text, lang, setLang, tr } from '../../core/i18n';

@Component({
  selector: 'app-settings',
  imports: [RouterLink, Icon, AppMark, BackupCard],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page">
      <header class="top">
        <a class="icon-btn" routerLink="/" [attr.aria-label]="tr('Back to today')"
          ><app-icon name="back"
        /></a>
        <h1 tabindex="-1">{{ tr('Settings') }}</h1>
      </header>

      <h2 class="field-title">{{ tr('Language') }}</h2>
      <div class="switch" role="group" [attr.aria-label]="tr('Language')">
        @for (l of languages; track l.value) {
          <button
            type="button"
            [attr.lang]="l.value"
            [attr.aria-pressed]="lang() === l.value"
            (click)="setLang(l.value)"
          >
            {{ l.label }}
          </button>
        }
      </div>

      <h2 class="field-title">{{ tr('Appearance') }}</h2>
      <div class="switch" role="group" [attr.aria-label]="tr('Appearance')">
        @for (t of themes; track t.value) {
          <button
            type="button"
            [attr.aria-pressed]="theme.choice() === t.value"
            (click)="theme.set(t.value)"
          >
            {{ tr(t.label) }}
          </button>
        }
      </div>

      <h2 class="field-title">{{ tr('Theme') }}</h2>
      <div class="switch palettes" role="group" [attr.aria-label]="tr('Theme')">
        @for (p of palettes; track p.value) {
          <button
            type="button"
            class="palette"
            [attr.aria-pressed]="theme.palette() === p.value"
            (click)="theme.setPalette(p.value)"
          >
            <i [style.background]="p.color"></i>{{ tr(p.label) }}
          </button>
        }
      </div>

      <h2 class="field-title">{{ tr('Updates') }}</h2>
      <div class="card update">
        <span role="status">{{ status() }}</span>
        @if (update.available()) {
          <button type="button" class="btn small" (click)="update.apply()">
            {{ tr('Update') }}
          </button>
        } @else {
          <button
            type="button"
            class="btn small soft"
            [disabled]="update.lastCheck() === 'checking'"
            (click)="update.check()"
          >
            {{ tr('Check') }}
          </button>
        }
      </div>

      <h2 class="field-title">{{ tr('Your data') }}</h2>
      <app-backup-card />

      <div class="about">
        <app-mark round [size]="120" />
        <b>Smeerbeer</b>
        <span class="soft version"
          >{{ tr('Version {0}', update.version) }} ({{ update.build }})</span
        >
      </div>
    </div>
  `,
  styles: `
    .switch,
    .card {
      margin-bottom: 28px;
    }
    .palettes {
      display: grid;
      grid-template-columns: 1fr 1fr;
    }
    .palette {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
    }
    .palette i {
      flex: none;
      width: 14px;
      height: 14px;
      border-radius: 50%;
      border: 2px solid var(--card);
      box-sizing: content-box;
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
  protected readonly tr = tr;
  protected readonly theme = inject(ThemeService);
  protected readonly lang = lang;
  protected readonly setLang = setLang;
  protected readonly languages = LANGUAGES;
  protected readonly update = inject(UpdateService);
  protected readonly themes: { value: ThemeChoice; label: Text }[] = [
    { value: 'light', label: 'Light' },
    { value: 'dark', label: 'Dark' },
    { value: 'auto', label: 'Auto' },
  ];

  protected readonly palettes: { value: Palette; label: Text; color: string }[] = [
    { value: 'raspbearry', label: 'Raspbearry', color: '#A8326A' },
    { value: 'bluebearry', label: 'Bluebearry', color: '#2F54C8' },
    { value: 'sulfur', label: 'Sulfur', color: '#F2CF1D' },
    { value: 'pawple', label: 'Pawple', color: '#6B3FA0' },
    { value: 'ambear', label: 'Ambear', color: '#F08A1D' },
    { value: 'umbear', label: 'Umbear', color: '#7A4E36' },
    { value: 'forest', label: 'Furest', color: '#2F8F4A' },
  ];

  protected readonly status = computed(() => {
    if (this.update.available()) return tr('A new version is ready');
    switch (this.update.lastCheck()) {
      case 'checking':
        return tr('Checking…');
      case 'latest':
        return tr('You have the latest version');
      case 'failed':
        return tr("Couldn't check. Are you online?");
      case 'unsupported':
        return tr("Updates don't work in this browser");
      default:
        return tr('Version {0}', this.update.version);
    }
  });
}
