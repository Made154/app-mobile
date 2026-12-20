// src/app/(tabs)/journal.tsx
// Onglet « Journal » : barre de recherche + liste des rêves lus dans la base.
// La recherche est relancée à chaque changement de filtre et à chaque retour sur l'écran
// (utile après une création ou une modification).

import { useFocusEffect, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';

import DreamFilters from '@/components/DreamFilters';
import DreamList from '@/components/DreamList';
import { Screen } from '@/components/Screen';
import { listTags, searchDreams, type DreamFilters as Filters } from '@/data/dream-repository';
import type { Dream, Tag } from '@/types/dream';

export default function JournalScreen() {
  const db = useSQLiteContext();
  const router = useRouter();
  const [filters, setFilters] = useState<Filters>({});
  const [dreams, setDreams] = useState<Dream[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);

  // Tags proposés dans le filtre : rechargés à chaque retour sur l'écran,
  // car une création, une modification ou une suppression peut changer la liste.
  useFocusEffect(
    useCallback(() => {
      let active = true;
      listTags(db)
        .then((result) => {
          if (!active) return;
          setTags(result);
          // Si le tag filtré n'est plus utilisé par aucun rêve, on désactive ce filtre.
          setFilters((current) =>
            current.tagId && !result.some((tag) => tag.id === current.tagId)
              ? { ...current, tagId: undefined }
              : current,
          );
        })
        .catch(console.error);
      return () => {
        active = false;
      };
    }, [db]),
  );

  useFocusEffect(
    useCallback(() => {
      let active = true; // évite de mettre à jour l'état si l'écran a perdu le focus
      searchDreams(db, filters)
        .then((result) => {
          if (active) setDreams(result);
        })
        .catch(console.error);
      return () => {
        active = false;
      };
    }, [db, filters]), // les filtres sont une dépendance : un changement relance la recherche
  );

  return (
    <Screen>
      <DreamFilters value={filters} onChange={setFilters} tags={tags} />
      <DreamList
        dreams={dreams}
        onPressDream={(dream) => router.push({ pathname: '/dream/[id]', params: { id: dream.id } })}
      />
    </Screen>
  );
}