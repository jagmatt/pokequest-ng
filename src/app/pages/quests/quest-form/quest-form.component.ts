import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Subject, catchError, of, switchMap, takeUntil } from 'rxjs';
import { Difficulty } from '../../../core/enums/difficulty.enum';
import { QuestStatus } from '../../../core/enums/quest-status.enum';
import { ApiException } from '../../../core/models/api-error.model';
import { QuestRequest } from '../../../core/models/quest.model';
import { QuestService } from '../../../core/services/quest.service';

@Component({
  selector: 'app-quest-form',
  templateUrl: './quest-form.component.html',
  styleUrls: ['./quest-form.component.scss'],
})
export class QuestFormComponent implements OnInit, OnDestroy {
  readonly difficulties = Object.values(Difficulty);
  readonly statuses = Object.values(QuestStatus);
  readonly form = this.fb.nonNullable.group({
    title: ['', [Validators.required, Validators.maxLength(100)]],
    description: ['', Validators.maxLength(1000)],
    difficulty: [Difficulty.EASY, Validators.required],
    status: [QuestStatus.AVAILABLE, Validators.required],
    rewardPoints: [0, [Validators.required, Validators.min(0)]],
  });

  isEditMode = false;
  questId: number | null = null;
  loading = false;
  saving = false;
  errorMessage: string | null = null;

  private readonly destroy$ = new Subject<void>();

  constructor(
    private readonly fb: FormBuilder,
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly questService: QuestService
  ) {}

  ngOnInit(): void {
    this.route.paramMap
      .pipe(
        switchMap((params) => {
          const idParam = params.get('id');
          if (!idParam) {
            this.isEditMode = false;
            this.questId = null;
            this.loading = false;
            return of(null);
          }

          const id = Number(idParam);
          this.isEditMode = true;
          this.questId = id;
          this.loading = true;
          this.errorMessage = null;

          return this.questService.findById(id).pipe(
            catchError((error: unknown) => {
              this.errorMessage =
                error instanceof ApiException
                  ? error.message
                  : 'Impossible de charger cette quête.';
              return of(null);
            })
          );
        }),
        takeUntil(this.destroy$)
      )
      .subscribe((quest) => {
        this.loading = false;
        if (!quest) {
          return;
        }

        this.form.patchValue({
          title: quest.title,
          description: quest.description ?? '',
          difficulty: quest.difficulty,
          status: quest.status,
          rewardPoints: quest.rewardPoints,
        });
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  get title(): string {
    return this.isEditMode ? 'Modifier la quête' : 'Ajouter une quête';
  }

  difficultyLabel(difficulty: Difficulty): string {
    return {
      [Difficulty.EASY]: 'Facile',
      [Difficulty.MEDIUM]: 'Moyenne',
      [Difficulty.HARD]: 'Difficile',
    }[difficulty];
  }

  statusLabel(status: QuestStatus): string {
    return {
      [QuestStatus.AVAILABLE]: 'Disponible',
      [QuestStatus.IN_PROGRESS]: 'En cours',
      [QuestStatus.COMPLETED]: 'Terminée',
    }[status];
  }

  submit(): void {
    if (this.form.invalid || this.saving) {
      this.form.markAllAsTouched();
      return;
    }

    const raw = this.form.getRawValue();
    const payload: QuestRequest = {
      title: raw.title.trim(),
      description: raw.description.trim() || null,
      difficulty: raw.difficulty,
      status: raw.status,
      rewardPoints: Number(raw.rewardPoints),
    };

    this.saving = true;
    this.errorMessage = null;

    const request$ =
      this.isEditMode && this.questId !== null
        ? this.questService.update(this.questId, payload)
        : this.questService.create(payload);

    request$.pipe(takeUntil(this.destroy$)).subscribe({
      next: (quest) => {
        this.saving = false;
        this.router.navigate(['/quests', quest.id]);
      },
      error: (error: unknown) => {
        this.saving = false;
        this.errorMessage =
          error instanceof ApiException
            ? error.message
            : 'Enregistrement impossible.';
      },
    });
  }
}
