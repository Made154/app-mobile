// src/app/(tabs)/journal.tsx
// Onglet « Journal » (contenu provisoire, remplacé à l'étape 7).

import { Text } from 'react-native';

import { Screen } from '@/components/Screen';
import { useTheme } from '@/hooks/use-theme';

export default function JournalScreen() {
  const theme = useTheme();

  return (
    <Screen>
      <Text style={{ color: theme.text, padding: 16, fontSize: 20 }}>Journal</Text>
    </Screen>
  );
}