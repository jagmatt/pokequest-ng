import { Component } from '@angular/core';
import { LayoutService } from '../../core/services/layout.service';

interface NavItem {
  label: string;
  path: string;
  icon: string;
}

@Component({
  selector: 'app-sidebar',
  templateUrl: './sidebar.component.html',
  styleUrls: ['./sidebar.component.scss'],
})
export class SidebarComponent {
  readonly sidebarOpen$ = this.layoutService.sidebarOpen$;

  readonly navItems: NavItem[] = [
    { label: 'Dashboard', path: '/dashboard', icon: 'dashboard' },
    { label: 'Mes Pokémon', path: '/pokemon', icon: 'pokemon' },
    { label: 'Mes Quêtes', path: '/quests', icon: 'quests' },
  ];

  constructor(private readonly layoutService: LayoutService) {}

  onNavigate(): void {
    this.layoutService.closeSidebar();
  }
}
