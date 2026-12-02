import { Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Subject, catchError, of, switchMap, takeUntil } from 'rxjs';
import { Difficulty } from '../../../core/enums/difficulty.enum';
import { QuestStatus } from '../../../core/enums/quest-status.enum';
import { ApiException } from '../../../core/models/api-error.model';
import { Quest } from '../../../core/models/quest.model';
import { QuestService } from '../../../core/services/quest.service';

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
  selector: 'app-quest-detail',
  templateUrl: './quest-detail.component.html',
  styleUrls: ['./quest-detail.component.scss'],
})
export class QuestDetailComponent implements OnInit, OnDestroy {
  quest: Quest | null = null;
  loading = true;
  errorMessage: string | null = null;
  notFound = false;

  private readonly destroy$ = new Subject<void>();

  constructor(
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly questService: QuestService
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
    return DIFFICULTY_LABELS[difficulty] ?? difficulty;
  }

  statusLabel(status: QuestStatus): string {
    return STATUS_LABELS[status] ?? status;
  }

  goBack(): void {
    this.router.navigate(['/quests']);
  }
}
