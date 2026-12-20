// src/data/stats-repository.ts
// Requêtes d'agrégation (GROUP BY / COUNT) pour l'écran Statistiques (bonus).
// Comme dream-repository.ts, ce fichier isole le SQL : l'écran n'appelle que getStats().

import type { SQLiteDatabase } from 'expo-sqlite';

import type { DreamType, Tone } from '@/types/dream';

/** Une barre de graphique : un libellé et un nombre de rêves. */
export type Count<K extends string = string> = { key: K; count: number };

export type DreamStats = {
  total: number;
  byType: Count<DreamType>[];
  byTone: Count<Tone>[];
  topTags: Count[]; // libellé du tag → nombre de rêves
  lucidByMonth: { month: string; lucid: number; total: number }[]; // month = « 2026-12 »
};

/** Calcule toutes les statistiques du journal en quelques requêtes SQL. */
export async function getStats(db: SQLiteDatabase): Promise<DreamStats> {
  const totalRow = await db.getFirstAsync<{ total: number }>(
    'SELECT COUNT(*) AS total FROM dreams',
  );

  const byType = await db.getAllAsync<Count<DreamType>>(
    'SELECT type AS key, COUNT(*) AS count FROM dreams GROUP BY type ORDER BY count DESC',
  );

  const byTone = await db.getAllAsync<Count<Tone>>(
    'SELECT tone AS key, COUNT(*) AS count FROM dreams GROUP BY tone ORDER BY count DESC',
  );

  // Les 5 tags les plus fréquents (jointure avec la table de liaison)
  const topTags = await db.getAllAsync<Count>(
    `SELECT t.label AS key, COUNT(*) AS count
     FROM dream_tags dt
     JOIN tags t ON t.id = dt.tag_id
     GROUP BY t.id
     ORDER BY count DESC, t.label COLLATE NOCASE
     LIMIT 5`,
  );

  // Rêves lucides par mois sur les 6 derniers mois ayant des rêves.
  // substr(dream_date, 1, 7) extrait « AAAA-MM » de la date ISO ; SUM(condition) compte les lucides.
  const lucidByMonth = await db.getAllAsync<{ month: string; lucid: number; total: number }>(
    `SELECT substr(dream_date, 1, 7) AS month,
            SUM(type = 'lucide') AS lucid,
            COUNT(*) AS total
     FROM dreams
     GROUP BY month
     ORDER BY month DESC
     LIMIT 6`,
  );

  return {
    total: totalRow?.total ?? 0,
    byType,
    byTone,
    topTags,
    lucidByMonth: lucidByMonth.reverse(), // ordre chronologique pour l'affichage
  };
}
