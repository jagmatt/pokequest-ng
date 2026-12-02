import { Component, Input } from '@angular/core';
import { Pokemon } from '../../../core/models/pokemon.model';
import {
  formatPokedexNumber,
  parsePokemonTypes,
} from '../../../core/utils/pokemon-type.util';

@Component({
  selector: 'app-pokemon-card',
  templateUrl: './pokemon-card.component.html',
  styleUrls: ['./pokemon-card.component.scss'],
})
export class PokemonCardComponent {
  @Input({ required: true }) pokemon!: Pokemon;

  get types(): string[] {
    return parsePokemonTypes(this.pokemon.type);
  }

  get pokedexNumber(): string {
    return formatPokedexNumber(this.pokemon.externalId);
  }

  onImageError(event: Event): void {
    const img = event.target as HTMLImageElement;
    img.src = 'assets/pokemon-placeholder.svg';
  }
}
