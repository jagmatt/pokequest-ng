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

export const DIFFICULTY_OPTIONS = Object.values(Difficulty);
export const STATUS_OPTIONS = Object.values(QuestStatus);

export function difficultyLabel(difficulty: Difficulty): string {
  return DIFFICULTY_LABELS[difficulty] ?? difficulty;
}

export function statusLabel(status: QuestStatus): string {
  return STATUS_LABELS[status] ?? status;
}

/** Suffixe CSS : EASY → easy, IN_PROGRESS → in-progress. */
export function enumCssKey(value: string): string {
  return value.toLowerCase().replace(/_/g, '-');
}
