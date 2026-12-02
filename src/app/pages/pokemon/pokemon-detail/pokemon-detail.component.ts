import { Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Subject, catchError, map, of, switchMap, takeUntil } from 'rxjs';
import { Difficulty } from '../../../core/enums/difficulty.enum';
import { QuestStatus } from '../../../core/enums/quest-status.enum';
import { ApiException } from '../../../core/models/api-error.model';
import { Pokemon } from '../../../core/models/pokemon.model';
import { Quest } from '../../../core/models/quest.model';
import { PokemonService } from '../../../core/services/pokemon.service';
import { QuestService } from '../../../core/services/quest.service';
import {
  formatPokedexNumber,
  normalizeTypeKey,
  parsePokemonTypes,
} from '../../../core/utils/pokemon-type.util';

const DIFFICULTY_LABELS: Record<Difficulty, string> = {
  [Difficulty.EASY]: 'Facile',
  [Difficulty.MEDIUM]: 'Moyenne',
  [Difficulty.HARD]: 'Difficile',
};

const STATUS_LABELS: Record<QuestStatus, string> = {
  [QuestStatus.AVAILABLE]: 'Disponible',
  [QuestStatus.IN_PROGRESS]: 'En cours',
  [QuestStatus.COMPLETED]: 'Terminée',
};

@Component({
  selector: 'app-pokemon-detail',
  templateUrl: './pokemon-detail.component.html',
  styleUrls: ['./pokemon-detail.component.scss'],
})
export class PokemonDetailComponent implements OnInit, OnDestroy {
  pokemon: Pokemon | null = null;
  relatedQuests: Quest[] = [];
  loading = true;
  loadingQuests = false;
  errorMessage: string | null = null;
  questsError: string | null = null;
  notFound = false;
  deleting = false;

  private readonly destroy$ = new Subject<void>();

  constructor(
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly pokemonService: PokemonService,
    private readonly questService: QuestService
  ) {}

  ngOnInit(): void {
    this.route.paramMap
      .pipe(
        switchMap((params) => {
          const id = Number(params.get('id'));
          if (!Number.isFinite(id) || id <= 0) {
            return of({
              pokemon: null as Pokemon | null,
              relatedQuests: [] as Quest[],
              error: 'Identifiant invalide.',
              notFound: true,
              questsError: null as string | null,
            });
          }

          this.loading = true;
          this.loadingQuests = true;
          this.errorMessage = null;
          this.questsError = null;
          this.notFound = false;
          this.pokemon = null;
          this.relatedQuests = [];

          return this.pokemonService.findById(id).pipe(
            switchMap((pokemon) =>
              this.questService.findAll().pipe(
                map((quests) => ({
                  pokemon,
                  relatedQuests: quests.filter((quest) =>
                    (quest.pokemons ?? []).some((p) => p.id === pokemon.id)
                  ),
                  error: null as string | null,
                  notFound: false,
                  questsError: null as string | null,
                })),
                catchError((error: unknown) =>
                  of({
                    pokemon,
                    relatedQuests: [] as Quest[],
                    error: null as string | null,
                    notFound: false,
                    questsError:
                      error instanceof ApiException
                        ? error.message
                        : 'Impossible de charger les quêtes associées.',
                  })
                )
              )
            ),
            catchError((error: unknown) => {
              const isNotFound =
                error instanceof ApiException && error.status === 404;
              return of({
                pokemon: null as Pokemon | null,
                relatedQuests: [] as Quest[],
                error: isNotFound
                  ? 'Ce Pokémon est introuvable dans le Pokédex.'
                  : error instanceof ApiException
                    ? error.message
                    : 'Impossible de charger ce Pokémon.',
                notFound: isNotFound,
                questsError: null as string | null,
              });
            })
          );
        }),
        takeUntil(this.destroy$)
      )
      .subscribe(({ pokemon, relatedQuests, error, notFound, questsError }) => {
        this.loading = false;
        this.loadingQuests = false;
        this.pokemon = pokemon;
        this.relatedQuests = relatedQuests;
        this.errorMessage = error;
        this.notFound = notFound;
        this.questsError = questsError;
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  get types(): string[] {
    return parsePokemonTypes(this.pokemon?.type);
  }

  get pokedexNumber(): string {
    return this.pokemon ? formatPokedexNumber(this.pokemon.externalId) : '';
  }

  get primaryTypeKey(): string {
    const first = this.types[0];
    return first ? normalizeTypeKey(first) : 'default';
  }

  difficultyLabel(difficulty: Difficulty): string {
    return DIFFICULTY_LABELS[difficulty] ?? difficulty;
  }

  statusLabel(status: QuestStatus): string {
    return STATUS_LABELS[status] ?? status;
  }

  difficultyClass(difficulty: Difficulty): string {
    return `detail__quest-diff--${difficulty.toLowerCase()}`;
  }

  statusClass(status: QuestStatus): string {
    return `detail__quest-status--${status.toLowerCase().replace('_', '-')}`;
  }

  trackByQuestId(_index: number, quest: Quest): number {
    return quest.id;
  }

  onImageError(event: Event): void {
    const img = event.target as HTMLImageElement;
    img.src = 'assets/pokemon-placeholder.svg';
  }

  deletePokemon(): void {
    if (!this.pokemon || this.deleting) {
      return;
    }

    const confirmed = window.confirm(
      `Supprimer ${this.pokemon.name} du Pokédex ?`
    );
    if (!confirmed) {
      return;
    }

    this.deleting = true;
    this.pokemonService
      .delete(this.pokemon.id)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => this.router.navigate(['/pokemon']),
        error: (error: unknown) => {
          this.deleting = false;
          this.errorMessage =
            error instanceof ApiException
              ? error.message
              : 'Suppression impossible.';
        },
      });
  }
}
