import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Difficulty } from '../enums/difficulty.enum';
import { QuestStatus } from '../enums/quest-status.enum';
import { Quest, QuestRequest } from '../models/quest.model';

@Injectable({ providedIn: 'root' })
export class QuestService {
  private readonly baseUrl = `${environment.apiUrl}/quests`;

  constructor(private readonly http: HttpClient) {}

  /** GET /api/quests */
  findAll(): Observable<Quest[]> {
    return this.http.get<Quest[]>(this.baseUrl);
  }

  /** GET /api/quests/{id} */
  findById(id: number): Observable<Quest> {
    return this.http.get<Quest>(`${this.baseUrl}/${id}`);
  }

  /** GET /api/quests/status/{status} */
  findByStatus(status: QuestStatus): Observable<Quest[]> {
    return this.http.get<Quest[]>(`${this.baseUrl}/status/${status}`);
  }

  /** GET /api/quests/difficulty/{difficulty} */
  findByDifficulty(difficulty: Difficulty): Observable<Quest[]> {
    return this.http.get<Quest[]>(`${this.baseUrl}/difficulty/${difficulty}`);
  }

  /** POST /api/quests → 201 */
  create(quest: QuestRequest): Observable<Quest> {
    return this.http.post<Quest>(this.baseUrl, quest);
  }

  /** PUT /api/quests/{id} */
  update(id: number, quest: QuestRequest): Observable<Quest> {
    return this.http.put<Quest>(`${this.baseUrl}/${id}`, quest);
  }

  /** DELETE /api/quests/{id} → 204 */
  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }

  /** POST /api/quests/{questId}/pokemons/{pokemonId} */
  addPokemon(questId: number, pokemonId: number): Observable<Quest> {
    return this.http.post<Quest>(`${this.baseUrl}/${questId}/pokemons/${pokemonId}`, null);
  }

  /** DELETE /api/quests/{questId}/pokemons/{pokemonId} */
  removePokemon(questId: number, pokemonId: number): Observable<Quest> {
    return this.http.delete<Quest>(`${this.baseUrl}/${questId}/pokemons/${pokemonId}`);
  }
}
