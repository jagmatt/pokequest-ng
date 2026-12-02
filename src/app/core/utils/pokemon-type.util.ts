const TYPE_ALIASES: Record<string, string> = {
  normal: 'normal',
  fire: 'fire',
  water: 'water',
  grass: 'grass',
  electric: 'electric',
  ice: 'ice',
  fighting: 'fighting',
  poison: 'poison',
  ground: 'ground',
  flying: 'flying',
  psychic: 'psychic',
  bug: 'bug',
  rock: 'rock',
  ghost: 'ghost',
  dragon: 'dragon',
  dark: 'dark',
  steel: 'steel',
  fairy: 'fairy',
};

/** Découpe le champ `type` backend (souvent une seule valeur, parfois composé). */
export function parsePokemonTypes(type: string | null | undefined): string[] {
  if (!type?.trim()) {
    return [];
  }

  return type
    .split(/[/|,]/)
    .map((part) => part.trim())
    .filter(Boolean);
}

export function normalizeTypeKey(type: string): string {
  const key = type.trim().toLowerCase();
  return TYPE_ALIASES[key] ?? key.replace(/\s+/g, '-');
}

export function formatPokedexNumber(externalId: number): string {
  return `#${String(externalId).padStart(4, '0')}`;
}

export function collectUniqueTypes(pokemons: { type: string | null }[]): string[] {
  const set = new Set<string>();
  for (const pokemon of pokemons) {
    for (const type of parsePokemonTypes(pokemon.type)) {
      set.add(type);
    }
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b, 'fr'));
}
