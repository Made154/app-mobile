// src/app/(tabs)/stats.tsx
// Onglet « Bilan » (bonus Statistiques + Export) : répartition par type et par tonalité,
// tags les plus fréquents, rêves lucides par mois, et export du journal complet.
// Les graphiques sont de simples View dont la largeur est proportionnelle à la valeur.

import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Screen } from '@/components/Screen';
import { searchDreams } from '@/data/dream-repository';
import { getStats, type DreamStats } from '@/data/stats-repository';
import { useTheme } from '@/hooks/use-theme';
import { shareJournal } from '@/lib/export';
import { DREAM_TYPE_LABELS, TONE_LABELS } from '@/types/dream';

/** Couleur d'accent des barres, lisible en mode clair comme en mode sombre. */
const ACCENT = '#208AEF';

type Bar = { label: string; value: number };

/** Graphique en barres horizontales : chaque barre est proportionnelle au maximum. */
function BarChart({ title, bars, emptyText }: { title: string; bars: Bar[]; emptyText: string }) {
  const theme = useTheme();
  const max = Math.max(1, ...bars.map((bar) => bar.value));

  return (
    <View style={[styles.card, { backgroundColor: theme.backgroundElement }]}>
      <Text style={[styles.cardTitle, { color: theme.text }]}>{title}</Text>
      {bars.length === 0 ? (
        <Text style={{ color: theme.textSecondary }}>{emptyText}</Text>
      ) : (
        bars.map((bar) => (
          <View key={bar.label} style={styles.barRow}>
            <Text numberOfLines={1} style={[styles.barLabel, { color: theme.text }]}>
              {bar.label}
            </Text>
            <View style={[styles.barTrack, { backgroundColor: theme.backgroundSelected }]}>
              <View style={[styles.barFill, { width: `${(bar.value / max) * 100}%` }]} />
            </View>
            <Text style={[styles.barValue, { color: theme.textSecondary }]}>{bar.value}</Text>
          </View>
        ))
      )}
    </View>
  );
}

export default function StatsScreen() {
  const db = useSQLiteContext();
  const theme = useTheme();
  const [stats, setStats] = useState<DreamStats | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  // Rechargées à chaque retour sur l'onglet : les chiffres suivent les dernières saisies.
  useFocusEffect(
    useCallback(() => {
      let active = true;
      getStats(db)
        .then((result) => {
          if (active) setStats(result);
        })
        .catch(console.error);
      return () => {
        active = false;
      };
    }, [db]),
  );

  const handleExport = async () => {
    try {
      await shareJournal(await searchDreams(db));
      setMessage(null);
    } catch (e) {
      console.error(e);
      setMessage('Le partage a échoué.');
    }
  };

  // Mois « 2026-12 » → « déc. 2026 »
  const monthLabel = (month: string) =>
    new Date(`${month}-01T12:00:00`).toLocaleDateString('fr-FR', { month: 'short', year: 'numeric' });

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={[styles.title, { color: theme.text }]}>Bilan</Text>
        <Text style={{ color: theme.textSecondary }}>
          {stats ? `${stats.total} rêve(s) dans le journal` : 'Chargement…'}
        </Text>

        {stats && (
          <>
            <BarChart
              title="Par type de rêve"
              emptyText="Aucun rêve pour l’instant."
              bars={stats.byType.map((c) => ({ label: DREAM_TYPE_LABELS[c.key], value: c.count }))}
            />
            <BarChart
              title="Par tonalité"
              emptyText="Aucun rêve pour l’instant."
              bars={stats.byTone.map((c) => ({ label: TONE_LABELS[c.key], value: c.count }))}
            />
            <BarChart
              title="Tags les plus fréquents"
              emptyText="Aucun tag pour l’instant."
              bars={stats.topTags.map((c) => ({ label: `#${c.key}`, value: c.count }))}
            />
            <BarChart
              title="Rêves lucides par mois"
              emptyText="Aucun rêve pour l’instant."
              bars={stats.lucidByMonth.map((m) => ({
                label: `${monthLabel(m.month)} (${m.total})`,
                value: m.lucid,
              }))}
            />
          </>
        )}

        <Pressable
          onPress={handleExport}
          accessibilityRole="button"
          style={({ pressed }) => [styles.button, { opacity: pressed ? 0.7 : 1 }]}>
          <Text style={styles.buttonText}>Exporter et partager le journal</Text>
        </Pressable>
        {message && <Text style={{ color: theme.error }}>{message}</Text>}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 16 },
  title: { fontSize: 28, fontWeight: 'bold' },
  card: { padding: 14, borderRadius: 12, gap: 10 },
  cardTitle: { fontSize: 17, fontWeight: '600' },
  barRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  barLabel: { width: 110, fontSize: 14 },
  barTrack: { flex: 1, height: 12, borderRadius: 6, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 6, backgroundColor: ACCENT },
  barValue: { width: 28, textAlign: 'right', fontSize: 14 },
  button: { padding: 14, borderRadius: 12, alignItems: 'center', backgroundColor: ACCENT },
  buttonText: { color: '#ffffff', fontWeight: 'bold' },
});
