import { Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, NavigationEnd, Router } from '@angular/router';
import { BehaviorSubject, filter, Subscription } from 'rxjs';
import { LayoutService } from '../../core/services/layout.service';

@Component({
  selector: 'app-header',
  templateUrl: './header.component.html',
  styleUrls: ['./header.component.scss'],
})
export class HeaderComponent implements OnInit, OnDestroy {
  private readonly titleSubject = new BehaviorSubject<string>('Dashboard');
  readonly pageTitle$ = this.titleSubject.asObservable();

  private sub?: Subscription;

  constructor(
    private readonly router: Router,
    private readonly route: ActivatedRoute,
    private readonly layoutService: LayoutService
  ) {}

  ngOnInit(): void {
    this.updateTitle();
    this.sub = this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe(() => this.updateTitle());
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
  }

  toggleSidebar(): void {
    this.layoutService.toggleSidebar();
  }

  private updateTitle(): void {
    let current: ActivatedRoute | null = this.route;
    while (current?.firstChild) {
      current = current.firstChild;
    }
    const title = (current?.snapshot.data['title'] as string | undefined) ?? 'PokeQuest';
    this.titleSubject.next(title);
  }
}
