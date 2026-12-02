import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormControl } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Subject, catchError, of, switchMap, takeUntil } from 'rxjs';
import { Difficulty } from '../../../core/enums/difficulty.enum';
import { QuestStatus } from '../../../core/enums/quest-status.enum';
import { ApiException } from '../../../core/models/api-error.model';
import { Pokemon } from '../../../core/models/pokemon.model';
import { Quest } from '../../../core/models/quest.model';
import { PokemonService } from '../../../core/services/pokemon.service';
import { QuestService } from '../../../core/services/quest.service';
import {
  difficultyLabel,
  enumCssKey,
  statusLabel,
} from '../../../core/utils/quest-label.util';

const MAX_SUGGESTIONS = 8;

@Component({
  selector: 'app-quest-detail',
  templateUrl: './quest-detail.component.html',
  styleUrls: ['./quest-detail.component.scss'],
})
export class QuestDetailComponent implements OnInit, OnDestroy {
  readonly pokemonSearch = new FormControl('', { nonNullable: true });

  quest: Quest | null = null;
  loading = true;
  errorMessage: string | null = null;
  notFound = false;
  deleting = false;

  allPokemons: Pokemon[] | null = null;
  loadingPokemons = false;
  pendingPokemonId: number | null = null;
  pokemonError: string | null = null;

  private readonly destroy$ = new Subject<void>();

  constructor(
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly questService: QuestService,
    private readonly pokemonService: PokemonService
  ) {}

  ngOnInit(): void {
    this.route.paramMap
      .pipe(
        switchMap((params) => {
          const id = Number(params.get('id'));
          if (!Number.isFinite(id) || id <= 0) {
            return of({
              quest: null as Quest | null,
              error: 'Identifiant invalide.',
              notFound: true,
            });
          }

          this.loading = true;
          this.errorMessage = null;
          this.notFound = false;

          return this.questService.findById(id).pipe(
            switchMap((quest) =>
              of({ quest, error: null as string | null, notFound: false })
            ),
            catchError((error: unknown) => {
              const isNotFound =
                error instanceof ApiException && error.status === 404;
              return of({
                quest: null as Quest | null,
                error: isNotFound
                  ? 'Cette quête est introuvable.'
                  : error instanceof ApiException
                    ? error.message
                    : 'Impossible de charger cette quête.',
                notFound: isNotFound,
              });
            })
          );
        }),
        takeUntil(this.destroy$)
      )
      .subscribe(({ quest, error, notFound }) => {
        this.loading = false;
        this.quest = quest;
        this.errorMessage = error;
        this.notFound = notFound;
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  difficultyLabel(difficulty: Difficulty): string {
    return difficultyLabel(difficulty);
  }

  statusLabel(status: QuestStatus): string {
    return statusLabel(status);
  }

  cssKey(value: string): string {
    return enumCssKey(value);
  }

  get suggestions(): Pokemon[] {
    const term = this.pokemonSearch.value.trim().toLowerCase();
    if (!term || !this.allPokemons) {
      return [];
    }

    const linkedIds = new Set((this.quest?.pokemons ?? []).map((p) => p.id));
    return this.allPokemons
      .filter((p) => !linkedIds.has(p.id) && p.name.toLowerCase().includes(term))
      .slice(0, MAX_SUGGESTIONS);
  }

  loadPokemons(): void {
    if (this.allPokemons || this.loadingPokemons) {
      return;
    }

    this.loadingPokemons = true;
    this.pokemonService
      .findAll()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (list) => {
          this.loadingPokemons = false;
          this.allPokemons = [...list].sort((a, b) => a.externalId - b.externalId);
        },
        error: (error: unknown) => {
          this.loadingPokemons = false;
          this.pokemonError =
            error instanceof ApiException
              ? error.message
              : 'Impossible de charger les Pokémon.';
        },
      });
  }

  addPokemon(pokemon: Pokemon): void {
    if (!this.quest || this.pendingPokemonId !== null) {
      return;
    }

    this.pendingPokemonId = pokemon.id;
    this.pokemonError = null;
    this.questService
      .addPokemon(this.quest.id, pokemon.id)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (quest) => {
          this.pendingPokemonId = null;
          this.quest = quest;
          this.pokemonSearch.setValue('');
        },
        error: (error: unknown) => {
          this.pendingPokemonId = null;
          this.pokemonError =
            error instanceof ApiException ? error.message : 'Ajout impossible.';
        },
      });
  }

  removePokemon(pokemon: Pokemon): void {
    if (!this.quest || this.pendingPokemonId !== null) {
      return;
    }

    this.pendingPokemonId = pokemon.id;
    this.pokemonError = null;
    this.questService
      .removePokemon(this.quest.id, pokemon.id)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (quest) => {
          this.pendingPokemonId = null;
          this.quest = quest;
        },
        error: (error: unknown) => {
          this.pendingPokemonId = null;
          this.pokemonError =
            error instanceof ApiException ? error.message : 'Retrait impossible.';
        },
      });
  }

  trackByPokemonId(_index: number, pokemon: Pokemon): number {
    return pokemon.id;
  }

  deleteQuest(): void {
    if (!this.quest || this.deleting) {
      return;
    }

    const confirmed = window.confirm(`Supprimer la quête « ${this.quest.title} » ?`);
    if (!confirmed) {
      return;
    }

    this.deleting = true;
    this.questService
      .delete(this.quest.id)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => this.router.navigate(['/quests']),
        error: (error: unknown) => {
          this.deleting = false;
          this.errorMessage =
            error instanceof ApiException
              ? error.message
              : 'Suppression impossible.';
        },
      });
  }

  goBack(): void {
    this.router.navigate(['/quests']);
  }
}
