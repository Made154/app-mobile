// src/components/DreamList.tsx
// Liste des rêves du Journal. Chaque rêve est un bouton : le toucher appelle `onPressDream`.

import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { useTheme } from '@/hooks/use-theme';
import { formatDate } from '@/lib/text';
import { DREAM_TYPE_LABELS, TONE_LABELS, type Dream } from '@/types/dream';

type Props = {
  dreams: Dream[];
  onPressDream?: (dream: Dream) => void;
};

export default function DreamList({ dreams, onPressDream }: Props) {
  const theme = useTheme();

  return (
    <FlatList
      data={dreams}
      keyExtractor={(dream) => dream.id}
      contentContainerStyle={styles.content}
      ListEmptyComponent={
        <Text style={[styles.empty, { color: theme.textSecondary }]}>Aucun rêve trouvé.</Text>
      }
      renderItem={({ item }) => (
        <Pressable
          onPress={() => onPressDream?.(item)}
          accessibilityRole="button"
          accessibilityLabel={`Rêve du ${formatDate(item.dreamDate)}`}
          style={({ pressed }) => [
            styles.card,
            { backgroundColor: pressed ? theme.backgroundSelected : theme.backgroundElement },
          ]}>
          <Text style={[styles.date, { color: theme.textSecondary }]}>
            {formatDate(item.dreamDate)} · {DREAM_TYPE_LABELS[item.type]} · {TONE_LABELS[item.tone]}
          </Text>
          <Text numberOfLines={2} style={[styles.text, { color: theme.text }]}>
            {item.text}
          </Text>
          {item.tags.length > 0 && (
            <View style={styles.tags}>
              {item.tags.map((tag) => (
                <Text key={tag.id} style={[styles.tag, { color: theme.textSecondary }]}>
                  #{tag.label}
                </Text>
              ))}
            </View>
          )}
        </Pressable>
      )}
    />
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 12 },
  card: { padding: 14, borderRadius: 12, gap: 6 },
  date: { fontSize: 13 },
  text: { fontSize: 16 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tag: { fontSize: 13 },
  empty: { textAlign: 'center', marginTop: 32, fontSize: 16 },
});