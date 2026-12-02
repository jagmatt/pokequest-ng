import { Difficulty } from '../enums/difficulty.enum';
import { QuestStatus } from '../enums/quest-status.enum';
import { Pokemon } from './pokemon.model';

/** Correspond à com.epsi.b3.entity.Quest (Set<Pokemon> sérialisé en tableau JSON). */
export interface Quest {
  id: number;
  title: string;
  description: string | null;
  difficulty: Difficulty;
  status: QuestStatus;
  rewardPoints: number;
  pokemons: Pokemon[];
}

/** Corps accepté par POST/PUT /api/quests. */
export type QuestRequest = Omit<Quest, 'id' | 'pokemons'> & {
  id?: number;
  pokemons?: Pokemon[];
};
