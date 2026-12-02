import { Injectable } from '@angular/core';
import { Observable, concatMap, defaultIfEmpty, from, last, map, of, switchMap, catchError, toArray } from 'rxjs';
import { Difficulty } from '../enums/difficulty.enum';
import { QuestStatus } from '../enums/quest-status.enum';
import { Pokemon } from '../models/pokemon.model';
import { Quest, QuestRequest } from '../models/quest.model';
import { PokemonService } from './pokemon.service';
import { QuestService } from './quest.service';

/** Pokémon référencé dans un export : par n° Pokédex, pas par id BDD (non portable). */
export interface QuestExportPokemon {
  externalId: number;
  name?: string;
}

export interface QuestExportItem {
  title: string;
  description: string | null;
  difficulty: Difficulty;
  status: QuestStatus;
  rewardPoints: number;
  pokemons: QuestExportPokemon[];
}

export interface QuestExportFile {
  format: 'pokequest-quests';
  version: 1;
  exportedAt: string;
  quests: QuestExportItem[];
}

export interface QuestImportResult {
  created: number;
  linkedPokemons: number;
  /** Pokémon du fichier introuvables en BDD (ou dont la liaison a échoué). */
  missingPokemons: string[];
  /** Quêtes rejetées par l'API. */
  failedQuests: string[];
}

export class QuestImportError extends Error {}

@Injectable({ providedIn: 'root' })
export class QuestTransferService {
  constructor(
    private readonly questService: QuestService,
    private readonly pokemonService: PokemonService
  ) {}

  /** Télécharge toutes les quêtes au format JSON. */
  exportAll(): Observable<number> {
    return this.questService.findAll().pipe(
      map((quests) => {
        const file: QuestExportFile = {
          format: 'pokequest-quests',
          version: 1,
          exportedAt: new Date().toISOString(),
          quests: quests.map((quest) => this.toExportItem(quest)),
        };
        const date = file.exportedAt.slice(0, 10);
        this.download(JSON.stringify(file, null, 2), `pokequest-quetes-${date}.json`);
        return quests.length;
      })
    );
  }

  /** Lit un fichier JSON, crée les quêtes puis relie les Pokémon par n° Pokédex. */
  importFile(file: File): Observable<QuestImportResult> {
    return from(file.text()).pipe(
      map((text) => this.parse(text)),
      switchMap((items) =>
        this.pokemonService.findAll().pipe(
          switchMap((pokemons) => this.importItems(items, pokemons))
        )
      )
    );
  }

  /** Valide le contenu ; accepte le format d'export ou un simple tableau de quêtes. */
  parse(text: string): QuestExportItem[] {
    let data: unknown;
    try {
      data = JSON.parse(text);
    } catch {
      throw new QuestImportError('Fichier invalide : ce n’est pas du JSON.');
    }

    const list = Array.isArray(data)
      ? data
      : data && typeof data === 'object' && Array.isArray((data as QuestExportFile).quests)
        ? (data as QuestExportFile).quests
        : null;

    if (!list) {
      throw new QuestImportError('Format inattendu : un tableau "quests" est attendu.');
    }
    if (list.length === 0) {
      throw new QuestImportError('Le fichier ne contient aucune quête.');
    }

    return list.map((raw, index) => this.validateItem(raw, index + 1));
  }

  private validateItem(raw: unknown, position: number): QuestExportItem {
    const fail = (reason: string): never => {
      throw new QuestImportError(`Quête n°${position} : ${reason}`);
    };

    if (!raw || typeof raw !== 'object') {
      fail('objet attendu.');
    }
    const q = raw as Record<string, unknown>;

    const title = typeof q['title'] === 'string' ? q['title'].trim() : '';
    if (!title || title.length > 100) {
      fail('titre obligatoire (100 caractères max).');
    }

    const difficulty = q['difficulty'] as Difficulty;
    if (!Object.values(Difficulty).includes(difficulty)) {
      fail(`difficulté invalide (${Object.values(Difficulty).join(', ')}).`);
    }

    const status = q['status'] as QuestStatus;
    if (!Object.values(QuestStatus).includes(status)) {
      fail(`statut invalide (${Object.values(QuestStatus).join(', ')}).`);
    }

    const rewardPoints = Number(q['rewardPoints']);
    if (!Number.isInteger(rewardPoints) || rewardPoints < 0) {
      fail('points de récompense entiers ≥ 0 attendus.');
    }

    const description =
      typeof q['description'] === 'string' && q['description'].trim()
        ? q['description'].trim()
        : null;

    const rawPokemons = Array.isArray(q['pokemons']) ? q['pokemons'] : [];
    const pokemons: QuestExportPokemon[] = rawPokemons
      .filter((p): p is Record<string, unknown> => !!p && typeof p === 'object')
      .filter((p) => Number.isInteger(Number(p['externalId'])) && Number(p['externalId']) > 0)
      .map((p) => ({
        externalId: Number(p['externalId']),
        name: typeof p['name'] === 'string' ? p['name'] : undefined,
      }));

    return { title, description, difficulty, status, rewardPoints, pokemons };
  }

  private importItems(items: QuestExportItem[], pokemons: Pokemon[]): Observable<QuestImportResult> {
    const byExternalId = new Map(pokemons.map((p) => [p.externalId, p]));
    const result: QuestImportResult = {
      created: 0,
      linkedPokemons: 0,
      missingPokemons: [],
      failedQuests: [],
    };

    // Séquentiel (concatMap) : ordre conservé et pas de rafale de requêtes.
    return from(items).pipe(
      concatMap((item) => {
        const request: QuestRequest = {
          title: item.title,
          description: item.description,
          difficulty: item.difficulty,
          status: item.status,
          rewardPoints: item.rewardPoints,
        };

        return this.questService.create(request).pipe(
          switchMap((quest) => {
            result.created++;
            return this.linkPokemons(quest, item, byExternalId, result);
          }),
          catchError(() => {
            result.failedQuests.push(item.title);
            return of(null);
          })
        );
      }),
      last(null, null),
      map(() => result)
    );
  }

  private linkPokemons(
    quest: Quest,
    item: QuestExportItem,
    byExternalId: Map<number, Pokemon>,
    result: QuestImportResult
  ): Observable<unknown> {
    return from(item.pokemons).pipe(
      concatMap((ref) => {
        const label = `${ref.name ?? 'Pokémon'} #${ref.externalId} (${item.title})`;
        const pokemon = byExternalId.get(ref.externalId);
        if (!pokemon) {
          result.missingPokemons.push(label);
          return of(null);
        }

        return this.questService.addPokemon(quest.id, pokemon.id).pipe(
          map(() => {
            result.linkedPokemons++;
            return null;
          }),
          catchError(() => {
            result.missingPokemons.push(label);
            return of(null);
          })
        );
      }),
      toArray(),
      defaultIfEmpty([])
    );
  }

  private toExportItem(quest: Quest): QuestExportItem {
    return {
      title: quest.title,
      description: quest.description,
      difficulty: quest.difficulty,
      status: quest.status,
      rewardPoints: quest.rewardPoints,
      pokemons: [...(quest.pokemons ?? [])]
        .sort((a, b) => a.externalId - b.externalId)
        .map((p) => ({ externalId: p.externalId, name: p.name })),
    };
  }

  private download(content: string, filename: string): void {
    const blob = new Blob([content], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  }
}
