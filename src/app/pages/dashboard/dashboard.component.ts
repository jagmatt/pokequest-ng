import { Component, OnInit } from '@angular/core';
import { catchError, forkJoin, of } from 'rxjs';
import { QuestStatus } from '../../core/enums/quest-status.enum';
import { Pokemon } from '../../core/models/pokemon.model';
import { Quest } from '../../core/models/quest.model';
import { PokemonService } from '../../core/services/pokemon.service';
import { QuestService } from '../../core/services/quest.service';
import { DIFFICULTY_LABELS, STATUS_LABELS } from '../../core/utils/quest-labels.util';

@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.scss'],
})
export class DashboardComponent implements OnInit {
  loading = true;
  error = false;
  pokemons: Pokemon[] = [];
  quests: Quest[] = [];

  readonly Status = QuestStatus;
  readonly difficultyLabels = DIFFICULTY_LABELS;
  readonly statusLabels = STATUS_LABELS;

  constructor(
    private readonly pokemonService: PokemonService,
    private readonly questService: QuestService
  ) {}

  ngOnInit(): void {
    forkJoin({
      pokemons: this.pokemonService.findAll().pipe(catchError(() => of(null))),
      quests: this.questService.findAll().pipe(catchError(() => of(null))),
    }).subscribe(({ pokemons, quests }) => {
      this.error = pokemons === null || quests === null;
      this.pokemons = pokemons ?? [];
      this.quests = quests ?? [];
      this.loading = false;
    });
  }

  get recentPokemons(): Pokemon[] {
    return [...this.pokemons].sort((a, b) => b.id - a.id).slice(0, 6);
  }

  get activeQuests(): Quest[] {
    return this.quests.filter((q) => q.status === QuestStatus.IN_PROGRESS).slice(0, 4);
  }

  countByStatus(status: QuestStatus): number {
    return this.quests.filter((q) => q.status === status).length;
  }

  get totalPoints(): number {
    return this.quests
      .filter((q) => q.status === QuestStatus.COMPLETED)
      .reduce((sum, q) => sum + q.rewardPoints, 0);
  }

  onImageError(event: Event): void {
    (event.target as HTMLImageElement).src = 'assets/pokemon-placeholder.svg';
  }
}
