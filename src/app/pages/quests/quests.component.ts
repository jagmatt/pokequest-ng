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
import { Quest } from '../../core/models/quest.model';
import { Difficulty } from '../../core/enums/difficulty.enum';
import { QuestStatus } from '../../core/enums/quest-status.enum';
import { QuestService } from '../../core/services/quest.service';

type ListStatus = 'loading' | 'ready' | 'empty' | 'no-results' | 'error';

@Component({
  selector: 'app-quests',
  templateUrl: './quests.component.html',
  styleUrls: ['./quests.component.scss'],
})
export class QuestsComponent implements OnInit, OnDestroy {
  readonly searchControl = new FormControl('', { nonNullable: true });

  readonly difficulties: Difficulty[] = Object.values(Difficulty);
  readonly statuses: QuestStatus[] = Object.values(QuestStatus);

  selectedDifficulty: Difficulty | null = null;
  selectedStatus: QuestStatus | null = null;

  quests: Quest[] = [];
  totalCount = 0;
  status: ListStatus = 'loading';
  errorMessage: string | null = null;

  private readonly difficultyFilter$ = new BehaviorSubject<Difficulty | null>(null);
  private readonly statusFilter$ = new BehaviorSubject<QuestStatus | null>(null);
  private readonly refresh$ = new BehaviorSubject<void>(undefined);
  private readonly destroy$ = new Subject<void>();

  constructor(private readonly questService: QuestService) {}

  ngOnInit(): void {
    const search$ = this.searchControl.valueChanges.pipe(
      startWith(this.searchControl.value),
      debounceTime(300),
      distinctUntilChanged(),
      map((value) => value.trim())
    );

    combineLatest([search$, this.difficultyFilter$, this.statusFilter$, this.refresh$])
      .pipe(
        tap(() => {
          this.status = 'loading';
          this.errorMessage = null;
        }),
        switchMap(([term, difficulty, questStatus]) => {
          const request$ = this.questService.findAll();

          return request$.pipe(
            map((list) => ({
              term,
              difficulty,
              questStatus,
              list,
              error: null as ApiException | null,
            })),
            catchError((error: unknown) =>
              of({
                term,
                difficulty,
                questStatus,
                list: [] as Quest[],
                error:
                  error instanceof ApiException ? error : new ApiException(0, 'Erreur inattendue'),
              })
            )
          );
        }),
        takeUntil(this.destroy$)
      )
      .subscribe(({ term, difficulty, questStatus, list, error }) => {
        if (error) {
          this.quests = [];
          this.status = 'error';
          this.errorMessage = error.message;
          this.totalCount = 0;
          return;
        }

        if (!term && !difficulty && !questStatus) {
          this.totalCount = list.length;
        }

        let filtered = list;

        if (difficulty) {
          filtered = filtered.filter((quest) => quest.difficulty === difficulty);
        }

        if (questStatus) {
          filtered = filtered.filter((quest) => quest.status === questStatus);
        }

        if (term) {
          const normalizedTerm = term.toLowerCase();
          filtered = filtered.filter((quest) =>
            quest.title.toLowerCase().includes(normalizedTerm)
          );
        }

        this.quests = filtered;

        if (filtered.length === 0) {
          this.status = term || difficulty || questStatus ? 'no-results' : 'empty';
        } else {
          this.status = 'ready';
        }
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  selectDifficulty(difficulty: Difficulty | null): void {
    this.selectedDifficulty = difficulty;
    this.difficultyFilter$.next(difficulty);
  }

  selectStatus(questStatus: QuestStatus | null): void {
    this.selectedStatus = questStatus;
    this.statusFilter$.next(questStatus);
  }

  resetSearch(): void {
    this.searchControl.setValue('');
  }

  resetFilters(): void {
    this.selectDifficulty(null);
    this.selectStatus(null);
  }

  resetAll(): void {
    this.resetSearch();
    this.resetFilters();
  }

  retry(): void {
    this.refresh$.next();
  }

  trackById(_index: number, quest: Quest): number {
    return quest.id;
  }
}
