import { Injectable, inject, signal } from '@angular/core';
import { SwUpdate } from '@angular/service-worker';
import { version } from '../../../package.json';

/** Set at build time with `ng build --define`; absent in local and test builds. */
declare const BUILD_ID: string | undefined;

export type UpdateCheck = 'checking' | 'ready' | 'latest' | 'failed' | 'unsupported';

/** The app never reloads by itself: a new version waits until the user taps Update. */
@Injectable({ providedIn: 'root' })
export class UpdateService {
  private readonly sw = inject(SwUpdate);
  readonly available = signal(false);
  readonly lastCheck = signal<UpdateCheck | null>(null);
  readonly version = version;
  readonly build = typeof BUILD_ID === 'string' && BUILD_ID ? BUILD_ID : 'dev';

  start(): void {
    if (!this.sw.isEnabled) return;
    this.sw.versionUpdates.subscribe((e) => {
      if (e.type === 'VERSION_READY') this.available.set(true);
    });
    // An installed app can stay open for days, so look again when it comes back into view.
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') this.sw.checkForUpdate().catch(() => false);
    });
  }

  /** Looks for a new version now. It is downloaded, but only used after `apply`. */
  async check(): Promise<void> {
    if (!this.sw.isEnabled) return this.lastCheck.set('unsupported');
    if (this.available()) return this.lastCheck.set('ready');
    this.lastCheck.set('checking');
    try {
      if (await this.sw.checkForUpdate()) this.available.set(true);
      this.lastCheck.set(this.available() ? 'ready' : 'latest');
    } catch {
      this.lastCheck.set('failed');
    }
  }

  async apply(): Promise<void> {
    // Reloading picks up the new version too when activating fails.
    await this.sw.activateUpdate().catch(() => false);
    location.reload();
  }
}
