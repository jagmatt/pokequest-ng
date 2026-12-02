import { Component } from '@angular/core';
import { LayoutService } from '../core/services/layout.service';

@Component({
  selector: 'app-layout',
  templateUrl: './layout.component.html',
  styleUrls: ['./layout.component.scss'],
})
export class LayoutComponent {
  readonly sidebarOpen$ = this.layoutService.sidebarOpen$;

  constructor(private readonly layoutService: LayoutService) {}

  closeSidebar(): void {
    this.layoutService.closeSidebar();
  }
}
