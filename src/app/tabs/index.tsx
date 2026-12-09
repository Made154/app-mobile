// src/app/(tabs)/index.tsx
// Onglet « Nouveau rêve » : le formulaire de saisie.
// Provisoire : les données validées sont seulement affichées dans le terminal.

import DreamForm from '@/components/DreamForm';
import { Screen } from '@/components/Screen';

export default function NewDreamScreen() {
  return (
    <Screen>
      <DreamForm
        onSubmit={async (input) => {
          console.log('Rêve saisi :', input);
        }}
      />
    </Screen>
  );
}