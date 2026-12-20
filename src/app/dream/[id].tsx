// src/app/dream/[id].tsx
// Écran de modification d'un rêve (route dynamique /dream/<id>).
// Réutilise DreamForm pré-rempli ; permet aussi de supprimer le rêve après confirmation.

import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import DreamForm from '@/components/DreamForm';
import { deleteDream, dreamToInput, getDream, updateDream } from '@/data/dream-repository';
import { useTheme } from '@/hooks/use-theme';
import { shareDream } from '@/lib/export';
import type { Dream } from '@/types/dream';

export default function EditDreamScreen() {
  const { id } = useLocalSearchParams<{ id: string }>(); // partie variable de l'URL
  const db = useSQLiteContext();
  const router = useRouter();
  const theme = useTheme();

  const [dream, setDream] = useState<Dream | null>(null);
  const [loading, setLoading] = useState(true);
  const [confirmDelete, setConfirmDelete] = useState(false); // true après le 1er appui

  useEffect(() => {
    getDream(db, id)
      .then(setDream)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [db, id]);

  const handleDelete = async () => {
    if (!confirmDelete) return setConfirmDelete(true); // 1er appui : on demande confirmation
    await deleteDream(db, id);
    router.back();
  };

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: theme.background }]}>
        <ActivityIndicator />
      </View>
    );
  }

  if (!dream) {
    return (
      <View style={[styles.center, { backgroundColor: theme.background }]}>
        <Text style={{ color: theme.text }}>Rêve introuvable.</Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <DreamForm
        initialValue={dreamToInput(dream)}
        submitLabel="Enregistrer les modifications"
        onSubmit={async (input) => {
          await updateDream(db, id, input);
          router.back(); // retour au Journal, qui se recharge au focus
        }}
      />
      {/* Bonus export : envoie le rêve en texte via la feuille de partage du système */}
      <Pressable
        onPress={() => shareDream(dream).catch(console.error)}
        accessibilityRole="button"
        style={[styles.action, { backgroundColor: theme.backgroundElement }]}>
        <Text style={{ color: theme.text, fontWeight: 'bold' }}>Partager ce rêve</Text>
      </Pressable>
      <Pressable
        onPress={handleDelete}
        accessibilityRole="button"
        style={[styles.delete, { backgroundColor: theme.error }]}>
        <Text style={styles.deleteText}>
          {confirmDelete ? 'Confirmer la suppression définitive' : 'Supprimer ce rêve'}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  action: { marginHorizontal: 16, marginTop: 8, padding: 14, borderRadius: 12, alignItems: 'center' },
  delete: { margin: 16, padding: 14, borderRadius: 12, alignItems: 'center' },
  deleteText: { color: '#ffffff', fontWeight: 'bold' },
});