import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Pokemon, PokemonRequest } from '../models/pokemon.model';

@Injectable({ providedIn: 'root' })
export class PokemonService {
  private readonly baseUrl = `${environment.apiUrl}/pokemons`;

  constructor(private readonly http: HttpClient) {}

  /** GET /api/pokemons */
  findAll(): Observable<Pokemon[]> {
    return this.http.get<Pokemon[]>(this.baseUrl);
  }

  /** GET /api/pokemons/{id} */
  findById(id: number): Observable<Pokemon> {
    return this.http.get<Pokemon>(`${this.baseUrl}/${id}`);
  }

  /** GET /api/pokemons/search?name= */
  searchByName(name: string): Observable<Pokemon[]> {
    const params = new HttpParams().set('name', name);
    return this.http.get<Pokemon[]>(`${this.baseUrl}/search`, { params });
  }

  /** POST /api/pokemons → 201 */
  create(pokemon: PokemonRequest): Observable<Pokemon> {
    return this.http.post<Pokemon>(this.baseUrl, pokemon);
  }

  /** PUT /api/pokemons/{id} */
  update(id: number, pokemon: PokemonRequest): Observable<Pokemon> {
    return this.http.put<Pokemon>(`${this.baseUrl}/${id}`, pokemon);
  }

  /** DELETE /api/pokemons/{id} → 204 */
  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}
