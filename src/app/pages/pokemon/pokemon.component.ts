import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormControl } from '@angular/forms';
import {
  BehaviorSubject,
  Subject,
  catchError,
  combineLatest,
  debounceTime,
  distinctUntilChanged,
  map,
  of,
  startWith,
  switchMap,
  takeUntil,
  tap,
} from 'rxjs';
import { ApiException } from '../../core/models/api-error.model';
import { Pokemon } from '../../core/models/pokemon.model';
import { PokemonService } from '../../core/services/pokemon.service';
import { collectUniqueTypes, parsePokemonTypes } from '../../core/utils/pokemon-type.util';

type ListStatus = 'loading' | 'ready' | 'empty' | 'no-results' | 'error';

@Component({
  selector: 'app-pokemon',
  templateUrl: './pokemon.component.html',
  styleUrls: ['./pokemon.component.scss'],
})
export class PokemonComponent implements OnInit, OnDestroy {
  readonly searchControl = new FormControl('', { nonNullable: true });

  pokemons: Pokemon[] = [];
  availableTypes: string[] = [];
  selectedType: string | null = null;
  totalCount = 0;
  status: ListStatus = 'loading';
  errorMessage: string | null = null;

  private readonly typeFilter$ = new BehaviorSubject<string | null>(null);
  private readonly refresh$ = new BehaviorSubject<void>(undefined);
  private readonly destroy$ = new Subject<void>();

  constructor(private readonly pokemonService: PokemonService) {}

  ngOnInit(): void {
    const search$ = this.searchControl.valueChanges.pipe(
      startWith(this.searchControl.value),
      debounceTime(300),
      distinctUntilChanged(),
      map((value) => value.trim())
    );

    combineLatest([search$, this.typeFilter$, this.refresh$])
      .pipe(
        tap(() => {
          this.status = 'loading';
          this.errorMessage = null;
        }),
        switchMap(([term, selectedType]) => {
          const request$ = term
            ? this.pokemonService.searchByName(term)
            : this.pokemonService.findAll();

          return request$.pipe(
            map((list) => ({
              term,
              selectedType,
              list,
              error: null as ApiException | null,
            })),
            catchError((error: unknown) =>
              of({
                term,
                selectedType,
                list: [] as Pokemon[],
                error: error instanceof ApiException ? error : new ApiException(0, 'Erreur inattendue'),
              })
            )
          );
        }),
        takeUntil(this.destroy$)
      )
      .subscribe(({ term, selectedType, list, error }) => {
        if (error) {
          this.pokemons = [];
          this.status = 'error';
          this.errorMessage = error.message;
          if (!term) {
            this.totalCount = 0;
            this.availableTypes = [];
          }
          return;
        }

        if (!term && !selectedType) {
          this.totalCount = list.length;
          this.availableTypes = collectUniqueTypes(list);
        } else if (!term) {
          this.totalCount = list.length;
        }

        const filtered = selectedType
          ? list.filter((pokemon) =>
              parsePokemonTypes(pokemon.type).some(
                (type) => type.toLowerCase() === selectedType.toLowerCase()
              )
            )
          : list;

        this.pokemons = filtered;

        if (filtered.length === 0) {
          this.status = term || selectedType ? 'no-results' : 'empty';
        } else {
          this.status = 'ready';
        }
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  selectType(type: string | null): void {
    this.selectedType = type;
    this.typeFilter$.next(type);
  }

  resetSearch(): void {
    this.searchControl.setValue('');
  }

  resetFilters(): void {
    this.selectedType = null;
    this.typeFilter$.next(null);
  }

  resetAll(): void {
    this.resetSearch();
    this.resetFilters();
  }

  retry(): void {
    this.refresh$.next();
  }

  trackById(_index: number, pokemon: Pokemon): number {
    return pokemon.id;
  }
}
