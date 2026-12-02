import { Difficulty } from '../enums/difficulty.enum';
import { QuestStatus } from '../enums/quest-status.enum';

export const DIFFICULTY_LABELS: Record<Difficulty, string> = {
  [Difficulty.EASY]: 'Facile',
  [Difficulty.MEDIUM]: 'Moyenne',
  [Difficulty.HARD]: 'Difficile',
};

export const STATUS_LABELS: Record<QuestStatus, string> = {
  [QuestStatus.AVAILABLE]: 'Disponible',
  [QuestStatus.IN_PROGRESS]: 'En cours',
  [QuestStatus.COMPLETED]: 'Terminée',
};
