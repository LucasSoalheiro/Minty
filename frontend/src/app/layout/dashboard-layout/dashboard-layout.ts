import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { FinanceService } from '../../core/data/finance.service';
import { AuthService } from '../../core/auth/auth.service';
import { DashboardMenu } from './components/dashboard-menu';

@Component({
  selector: 'app-dashboard-layout',
  imports: [DashboardMenu, RouterOutlet],
  templateUrl: './dashboard-layout.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DashboardLayout {
  protected readonly finance = inject(FinanceService);

  constructor() {
    // Accounts and categories are shared by every page: load them once here.
    this.finance.ensureLoaded();
    // Keep the profile in sync with the server (name/email may have changed elsewhere).
    inject(AuthService).loadMe().catch(() => undefined);
  }
}
