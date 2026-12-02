/** Correspond à com.epsi.b3.entity.Pokemon (JSON Jackson camelCase). */
export interface Pokemon {
  id: number;
  externalId: number;
  name: string;
  type: string | null;
  imageUrl: string | null;
}

/** Corps accepté par POST/PUT /api/pokemons (id généré côté serveur à la création). */
export type PokemonRequest = Omit<Pokemon, 'id'> & { id?: number };
