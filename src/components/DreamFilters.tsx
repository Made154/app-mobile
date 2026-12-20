// src/components/DreamFilters.tsx
// Barre de recherche et filtres du Journal : mots-clés, type de rêve, tonalité et tag.
// Composant « contrôlé » : il reçoit les filtres courants (`value`) et signale chaque
// changement au Journal (`onChange`), qui relance alors la recherche.

import { Column, Host, Picker, Row, Text, TextInput, useNativeState } from '@expo/ui';

import type { DreamFilters as Filters } from '@/data/dream-repository';
import { useTheme } from '@/hooks/use-theme';
import {
  DREAM_TYPE_LABELS,
  DREAM_TYPES,
  type DreamType,
  type Tag,
  TONE_LABELS,
  TONES,
  type Tone,
} from '@/types/dream';

type Props = {
  value: Filters;
  onChange: (filters: Filters) => void;
  /** Tags proposés dans le filtre : ceux utilisés par au moins un rêve (voir listTags). */
  tags: Tag[];
};

/** Valeur de l'option « Tous » : une chaîne vide, convertie en `undefined` (filtre désactivé). */
const ALL = '';

/** Retrouve la valeur choisie dans une liste fermée ; « Tous » (ou inconnue) → undefined. */
function pick<T extends string>(choices: readonly T[], selected: string): T | undefined {
  return choices.find((choice) => choice === selected);
}

export default function DreamFilters({ value, onChange, tags }: Props) {
  const theme = useTheme();
  const query = useNativeState(value.query ?? '');

  return (
    <Host
      matchContents={{ vertical: true }}
      colorScheme={theme.scheme}
      style={{ width: '100%', padding: 16 }}>
      <Column spacing={8} style={{ width: '100%' }}>
        {/* Chaque frappe met à jour les filtres : le Journal relance alors la recherche. */}
        <TextInput
          value={query}
          onChangeText={(text) => onChange({ ...value, query: text })}
          placeholder="Rechercher : mot-clé, personnage, tag…"
          accessibilityLabel="Rechercher"
          autoCapitalize="none"
          style={{ width: '100%' }}
        />

        <Row alignment="center" spacing={12}>
          <Text>Type</Text>
          <Picker<string>
            selectedValue={value.type ?? ALL}
            onValueChange={(selected) =>
              onChange({ ...value, type: pick<DreamType>(DREAM_TYPES, selected) })
            }
            accessibilityLabel="Filtrer par type de rêve">
            <Picker.Item label="Tous" value={ALL} />
            {DREAM_TYPES.map((type) => (
              <Picker.Item key={type} label={DREAM_TYPE_LABELS[type]} value={type} />
            ))}
          </Picker>
        </Row>

        <Row alignment="center" spacing={12}>
          <Text>Tonalité</Text>
          <Picker<string>
            selectedValue={value.tone ?? ALL}
            onValueChange={(selected) =>
              onChange({ ...value, tone: pick<Tone>(TONES, selected) })
            }
            accessibilityLabel="Filtrer par tonalité">
            <Picker.Item label="Toutes" value={ALL} />
            {TONES.map((tone) => (
              <Picker.Item key={tone} label={TONE_LABELS[tone]} value={tone} />
            ))}
          </Picker>
        </Row>

        <Row alignment="center" spacing={12}>
          <Text>Tag</Text>
          <Picker<string>
            selectedValue={value.tagId ?? ALL}
            onValueChange={(selected) => onChange({ ...value, tagId: selected || undefined })}
            accessibilityLabel="Filtrer par tag">
            <Picker.Item label="Tous" value={ALL} />
            {tags.map((tag) => (
              <Picker.Item key={tag.id} label={`#${tag.label}`} value={tag.id} />
            ))}
          </Picker>
        </Row>
      </Column>
    </Host>
  );
}
