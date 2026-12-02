import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Subject, catchError, of, switchMap, takeUntil } from 'rxjs';
import { ApiException } from '../../../core/models/api-error.model';
import { PokemonRequest } from '../../../core/models/pokemon.model';
import { PokemonService } from '../../../core/services/pokemon.service';

@Component({
  selector: 'app-pokemon-form',
  templateUrl: './pokemon-form.component.html',
  styleUrls: ['./pokemon-form.component.scss'],
})
export class PokemonFormComponent implements OnInit, OnDestroy {
  readonly form = this.fb.nonNullable.group({
    externalId: [1, [Validators.required, Validators.min(1)]],
    name: ['', [Validators.required, Validators.maxLength(100)]],
    type: [''],
    imageUrl: [''],
  });

  isEditMode = false;
  pokemonId: number | null = null;
  loading = false;
  saving = false;
  errorMessage: string | null = null;

  private readonly destroy$ = new Subject<void>();

  constructor(
    private readonly fb: FormBuilder,
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly pokemonService: PokemonService
  ) {}

  ngOnInit(): void {
    this.route.paramMap
      .pipe(
        switchMap((params) => {
          const idParam = params.get('id');
          if (!idParam) {
            this.isEditMode = false;
            this.pokemonId = null;
            this.loading = false;
            return of(null);
          }

          const id = Number(idParam);
          this.isEditMode = true;
          this.pokemonId = id;
          this.loading = true;
          this.errorMessage = null;

          return this.pokemonService.findById(id).pipe(
            catchError((error: unknown) => {
              this.errorMessage =
                error instanceof ApiException
                  ? error.message
                  : 'Impossible de charger ce Pokémon.';
              return of(null);
            })
          );
        }),
        takeUntil(this.destroy$)
      )
      .subscribe((pokemon) => {
        this.loading = false;
        if (!pokemon) {
          return;
        }

        this.form.patchValue({
          externalId: pokemon.externalId,
          name: pokemon.name,
          type: pokemon.type ?? '',
          imageUrl: pokemon.imageUrl ?? '',
        });

        if (this.isEditMode) {
          this.form.controls.externalId.disable();
        }
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  readonly placeholder = 'assets/pokemon-placeholder.svg';

  get previewUrl(): string {
    return this.form.controls.imageUrl.value.trim() || this.placeholder;
  }

  onPreviewError(event: Event): void {
    (event.target as HTMLImageElement).src = this.placeholder;
  }

  get title(): string {
    return this.isEditMode ? 'Modifier le Pokémon' : 'Ajouter un Pokémon';
  }

  submit(): void {
    if (this.form.invalid || this.saving) {
      this.form.markAllAsTouched();
      return;
    }

    const raw = this.form.getRawValue();
    const payload: PokemonRequest = {
      externalId: Number(raw.externalId),
      name: raw.name.trim(),
      type: raw.type.trim() ? raw.type.trim() : null,
      imageUrl: raw.imageUrl.trim() ? raw.imageUrl.trim() : null,
    };

    this.saving = true;
    this.errorMessage = null;

    const request$ =
      this.isEditMode && this.pokemonId !== null
        ? this.pokemonService.update(this.pokemonId, payload)
        : this.pokemonService.create(payload);

    request$.pipe(takeUntil(this.destroy$)).subscribe({
      next: (pokemon) => {
        this.saving = false;
        this.router.navigate(['/pokemon', pokemon.id]);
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
