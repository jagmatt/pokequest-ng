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
import { Difficulty } from '../../core/enums/difficulty.enum';
import { QuestStatus } from '../../core/enums/quest-status.enum';
import { ApiException } from '../../core/models/api-error.model';
import { Quest } from '../../core/models/quest.model';
import { QuestService } from '../../core/services/quest.service';
import {
  QuestImportError,
  QuestTransferService,
} from '../../core/services/quest-transfer.service';
import {
  DIFFICULTY_OPTIONS,
  STATUS_OPTIONS,
  difficultyLabel,
  enumCssKey,
  statusLabel,
} from '../../core/utils/quest-label.util';

type ListStatus = 'loading' | 'ready' | 'empty' | 'no-results' | 'error';

@Component({
  selector: 'app-quests',
  templateUrl: './quests.component.html',
  styleUrls: ['./quests.component.scss'],
})
export class QuestsComponent implements OnInit, OnDestroy {
  readonly searchControl = new FormControl('', { nonNullable: true });

  readonly statusOptions = STATUS_OPTIONS;
  readonly difficultyOptions = DIFFICULTY_OPTIONS;
  readonly statusLabel = statusLabel;
  readonly difficultyLabel = difficultyLabel;
  readonly cssKey = enumCssKey;

  quests: Quest[] = [];
  selectedStatus: QuestStatus | null = null;
  selectedDifficulty: Difficulty | null = null;
  totalCount = 0;
  status: ListStatus = 'loading';
  errorMessage: string | null = null;

  private readonly statusFilter$ = new BehaviorSubject<QuestStatus | null>(null);
  private readonly difficultyFilter$ = new BehaviorSubject<Difficulty | null>(null);
  private readonly refresh$ = new BehaviorSubject<void>(undefined);
  private readonly destroy$ = new Subject<void>();

  transferring = false;
  transferMessage: string | null = null;
  transferDetails: string[] = [];
  transferError = false;

  constructor(
    private readonly questService: QuestService,
    private readonly transferService: QuestTransferService
  ) {}

  ngOnInit(): void {
    const quests$ = this.refresh$.pipe(
      tap(() => {
        this.status = 'loading';
        this.errorMessage = null;
      }),
      switchMap(() =>
        this.questService.findAll().pipe(
          map((list) => ({ list, error: null as ApiException | null })),
          catchError((error: unknown) =>
            of({
              list: [] as Quest[],
              error: error instanceof ApiException ? error : new ApiException(0, 'Erreur inattendue'),
            })
          )
        )
      )
    );

    const search$ = this.searchControl.valueChanges.pipe(
      startWith(this.searchControl.value),
      debounceTime(300),
      distinctUntilChanged(),
      map((value) => value.trim().toLowerCase())
    );

    combineLatest([quests$, search$, this.statusFilter$, this.difficultyFilter$])
      .pipe(takeUntil(this.destroy$))
      .subscribe(([{ list, error }, term, selectedStatus, selectedDifficulty]) => {
        if (error) {
          this.quests = [];
          this.totalCount = 0;
          this.status = 'error';
          this.errorMessage = error.message;
          return;
        }

        this.totalCount = list.length;

        const filtered = list.filter(
          (quest) =>
            (!term || quest.title.toLowerCase().includes(term)) &&
            (!selectedStatus || quest.status === selectedStatus) &&
            (!selectedDifficulty || quest.difficulty === selectedDifficulty)
        );

        this.quests = filtered;

        if (filtered.length === 0) {
          this.status = term || selectedStatus || selectedDifficulty ? 'no-results' : 'empty';
        } else {
          this.status = 'ready';
        }
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  selectStatus(status: QuestStatus | null): void {
    this.selectedStatus = status;
    this.statusFilter$.next(status);
  }

  selectDifficulty(difficulty: Difficulty | null): void {
    this.selectedDifficulty = difficulty;
    this.difficultyFilter$.next(difficulty);
  }

  resetSearch(): void {
    this.searchControl.setValue('');
  }

  resetFilters(): void {
    this.selectStatus(null);
    this.selectDifficulty(null);
  }

  resetAll(): void {
    this.resetSearch();
    this.resetFilters();
  }

  retry(): void {
    this.refresh$.next();
  }

  exportQuests(): void {
    if (this.transferring) {
      return;
    }

    this.transferring = true;
    this.clearTransferMessage();
    this.transferService
      .exportAll()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (count) => {
          this.transferring = false;
          this.showTransfer(`${count} quête${count > 1 ? 's' : ''} exportée${count > 1 ? 's' : ''}.`);
        },
        error: (error: unknown) => {
          this.transferring = false;
          this.showTransfer(this.errorText(error, 'Export impossible.'), [], true);
        },
      });
  }

  onImportFile(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = ''; // permet de réimporter le même fichier
    if (!file || this.transferring) {
      return;
    }

    this.transferring = true;
    this.clearTransferMessage();
    this.transferService
      .importFile(file)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (result) => {
          this.transferring = false;
          const details = [
            ...result.failedQuests.map((title) => `Quête refusée par l’API : ${title}`),
            ...result.missingPokemons.map((label) => `Pokémon introuvable : ${label}`),
          ];
          const s = result.created > 1 ? 's' : '';
          this.showTransfer(
            `${result.created} quête${s} importée${s}, ${result.linkedPokemons} Pokémon lié${result.linkedPokemons > 1 ? 's' : ''}.`,
            details,
            result.created === 0
          );
          this.refresh$.next();
        },
        error: (error: unknown) => {
          this.transferring = false;
          this.showTransfer(this.errorText(error, 'Import impossible.'), [], true);
        },
      });
  }

  clearTransferMessage(): void {
    this.transferMessage = null;
    this.transferDetails = [];
    this.transferError = false;
  }

  private showTransfer(message: string, details: string[] = [], isError = false): void {
    this.transferMessage = message;
    this.transferDetails = details;
    this.transferError = isError;
  }

  private errorText(error: unknown, fallback: string): string {
    return error instanceof QuestImportError || error instanceof ApiException
      ? error.message
      : fallback;
  }

  trackById(_index: number, quest: Quest): number {
    return quest.id;
  }
}
