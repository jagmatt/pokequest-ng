import { Component, Input } from '@angular/core';
import { normalizeTypeKey } from '../../core/utils/pokemon-type.util';

@Component({
  selector: 'app-type-badge',
  templateUrl: './type-badge.component.html',
  styleUrls: ['./type-badge.component.scss'],
})
export class TypeBadgeComponent {
  @Input({ required: true }) type!: string;
  @Input() size: 'sm' | 'md' | 'lg' = 'md';

  get cssClass(): string {
    const key = normalizeTypeKey(this.type);
    const sizeClass = this.size === 'md' ? '' : `pq-type--${this.size}`;
    return ['pq-type', `pq-type--${key}`, sizeClass].filter(Boolean).join(' ');
  }
}
