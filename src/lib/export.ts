// src/lib/export.ts
// Export et partage (bonus) : met en forme un rêve ou tout le journal en texte,
// puis ouvre la feuille de partage du système (messagerie, notes, e-mail…)
// avec l'API Share de React Native, disponible dans Expo Go sans module supplémentaire.

import { Share } from 'react-native';

import { formatDate } from '@/lib/text';
import { DREAM_TYPE_LABELS, TONE_LABELS, type Dream } from '@/types/dream';

/** Un rêve sous forme de texte lisible. */
export function dreamToText(dream: Dream): string {
  const lines = [
    `🌙 Rêve du ${formatDate(dream.dreamDate)}`,
    `${DREAM_TYPE_LABELS[dream.type]} · ${TONE_LABELS[dream.tone]} · Clarté ${dream.clarity}/5`,
    '',
    dream.text,
  ];
  if (dream.characters.length) lines.push('', `Personnages : ${dream.characters.join(', ')}`);
  if (dream.tags.length) lines.push(`Tags : ${dream.tags.map((tag) => `#${tag.label}`).join(' ')}`);
  return lines.join('\n');
}

/** Partage un seul rêve. */
export async function shareDream(dream: Dream): Promise<void> {
  await Share.share({ title: 'Mon rêve', message: dreamToText(dream) });
}

/**
 * Partage tout le journal : une version texte lisible, suivie d'une sauvegarde JSON
 * qui contient toutes les données (réutilisable pour un import ultérieur).
 */
export async function shareJournal(dreams: Dream[]): Promise<void> {
  const readable = dreams.map(dreamToText).join('\n\n———\n\n');
  const json = JSON.stringify(dreams, null, 2);
  await Share.share({
    title: 'Mon journal de rêves',
    message: `Journal de rêves — ${dreams.length} rêve(s)\n\n${readable}\n\n===== Sauvegarde JSON =====\n${json}`,
  });
}
