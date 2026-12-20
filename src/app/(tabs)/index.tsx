// src/app/(tabs)/index.tsx
// Onglet « Nouveau rêve » : le formulaire de saisie, enregistré en base via le repository.

import { useSQLiteContext } from 'expo-sqlite';

import DreamForm from '@/components/DreamForm';
import { Screen } from '@/components/Screen';
import { createDream } from '@/data/dream-repository';

export default function NewDreamScreen() {
  const db = useSQLiteContext(); // base ouverte par <SQLiteProvider> dans le layout racine

  return (
    <Screen>
      <DreamForm
        onSubmit={async (input) => {
          await createDream(db, input);
        }}
      />
    </Screen>
  );
}