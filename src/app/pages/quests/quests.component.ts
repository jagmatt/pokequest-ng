import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormControl } from '@angular/forms';
import { BehaviorSubject, Subject, catchError, map, of, switchMap, takeUntil, tap } from 'rxjs';
import { Difficulty } from '../../core/enums/difficulty.enum';
import { QuestStatus } from '../../core/enums/quest-status.enum';
import { ApiException } from '../../core/models/api-error.model';
import { Quest } from '../../core/models/quest.model';
import { QuestService } from '../../core/services/quest.service';

type ListStatus = 'loading' | 'ready' | 'empty' | 'no-results' | 'error';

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
  selector: 'app-quests',
  templateUrl: './quests.component.html',
  styleUrls: ['./quests.component.scss'],
})
export class QuestsComponent implements OnInit, OnDestroy {
  readonly searchControl = new FormControl('', { nonNullable: true });
  readonly statusOptions = Object.values(QuestStatus).map((value) => ({
    value,
    label: STATUS_LABELS[value],
  }));

  quests: Quest[] = [];
  selectedStatus: QuestStatus | null = null;
  status: ListStatus = 'loading';
  errorMessage: string | null = null;

  private readonly refresh$ = new BehaviorSubject<void>(undefined);
  private readonly destroy$ = new Subject<void>();

  constructor(private readonly questService: QuestService) {}

  get filteredQuests(): Quest[] {
    const term = this.searchControl.value.trim().toLocaleLowerCase();
    return this.quests.filter((quest) => {
      const matchesStatus = !this.selectedStatus || quest.status === this.selectedStatus;
      const matchesSearch =
        !term ||
        quest.title.toLocaleLowerCase().includes(term) ||
        (quest.description ?? '').toLocaleLowerCase().includes(term);
      return matchesStatus && matchesSearch;
    });
  }

  ngOnInit(): void {
    this.refresh$
      .pipe(
        tap(() => {
          this.status = 'loading';
          this.errorMessage = null;
        }),
        switchMap(() =>
          this.questService.findAll().pipe(
            map((quests) => ({ quests, error: null as string | null })),
            catchError((error: unknown) =>
              of({
                quests: [] as Quest[],
                error:
                  error instanceof ApiException
                    ? error.message
                    : 'Impossible de charger les quêtes.',
              })
            )
          )
        ),
        takeUntil(this.destroy$)
      )
      .subscribe(({ quests, error }) => {
        if (error) {
          this.quests = [];
          this.status = 'error';
          this.errorMessage = error;
          return;
        }

        this.quests = quests;
        this.status = 'ready';
        this.updateStatus();
      });

    this.searchControl.valueChanges.pipe(takeUntil(this.destroy$)).subscribe(() => {
      this.updateStatus();
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  selectStatus(status: QuestStatus | null): void {
    this.selectedStatus = status;
    this.updateStatus();
  }

  resetFilters(): void {
    this.searchControl.setValue('');
    this.selectedStatus = null;
    this.updateStatus();
  }

  retry(): void {
    this.refresh$.next();
  }

  difficultyLabel(difficulty: Difficulty): string {
    return DIFFICULTY_LABELS[difficulty] ?? difficulty;
  }

  statusLabel(status: QuestStatus): string {
    return STATUS_LABELS[status] ?? status;
  }

  trackById(_index: number, quest: Quest): number {
    return quest.id;
  }

  private updateStatus(): void {
    if (this.status === 'loading' || this.status === 'error') {
      return;
    }

    if (this.quests.length === 0) {
      this.status = 'empty';
    } else {
      this.status = this.filteredQuests.length ? 'ready' : 'no-results';
    }
  }
}
