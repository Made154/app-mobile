# Journal de rêves

Application mobile Expo / React Native pour consigner ses rêves, les retrouver par recherche et filtres, les modifier, les supprimer et consulter des statistiques. Les données sont stockées localement dans une base **SQLite**.

Projet individuel B2DEV, Développement mobile.

---

## 1. Lancement

### Prérequis

- Node.js 20 ou plus récent, et npm
- L'application **Expo Go** sur un téléphone Android ou iOS (même réseau Wi-Fi que l'ordinateur)

### Installation et démarrage

```bash
npm install
npx expo start
```

Scanner ensuite le QR code affiché : avec l'application Expo Go sur Android, avec l'appareil photo sur iOS.

### Vérifications

```bash
npx tsc --noEmit   # typage : aucune erreur
npx expo lint      # lint : aucune erreur
```

Aucune bibliothèque native n'a été ajoutée en plus du socle du TD : tout fonctionne dans Expo Go.

---

## 2. Structure et architecture

```
src/
├── app/                      # Écrans (Expo Router : chaque fichier est une route)
│   ├── _layout.tsx           # Layout racine : SQLiteProvider + pile de navigation (Stack)
│   ├── (tabs)/
│   │   ├── _layout.tsx       # Barre d'onglets native (NativeTabs)
│   │   ├── index.tsx         # Onglet « Nouveau rêve » : formulaire → createDream
│   │   ├── journal.tsx       # Onglet « Journal » : filtres + liste → searchDreams
│   │   └── stats.tsx         # Onglet « Bilan » (bonus) : statistiques + export
│   └── dream/
│       └── [id].tsx          # Route dynamique /dream/<id> : modification, partage, suppression
├── components/               # Composants réutilisables
│   ├── DreamForm.tsx         # Formulaire (création ET modification via initialValue / submitLabel)
│   ├── DreamList.tsx         # Liste des rêves, onPressDream au toucher
│   ├── DreamFilters.tsx      # Recherche + filtres type / tonalité / tag
│   ├── DateField(.web).tsx   # Sélecteur de date natif / web
│   └── Screen.tsx            # Conteneur commun (zone sûre, fond selon le thème)
├── data/                     # Couche d'accès aux données : SEUL endroit qui contient du SQL
│   ├── database.ts           # Schéma et migrations (PRAGMA user_version)
│   ├── dream-repository.ts   # CRUD + recherche + listTags
│   └── stats-repository.ts   # Requêtes d'agrégation (bonus)
├── lib/
│   ├── text.ts               # Normalisation (accents, casse, #), découpage de listes, dates
│   └── export.ts             # Mise en forme texte/JSON et partage (bonus)
├── types/dream.ts            # Modèle de données (Dream, DreamInput, Tag, types, tonalités)
├── hooks/                    # useTheme (couleurs clair / sombre)
└── constants/theme.ts        # Palette clair / sombre
```

### Rôle de chaque couche

| Couche | Rôle |
| --- | --- |
| **Écrans** (`src/app`) | Afficher et réagir aux actions. Ils récupèrent la base avec `useSQLiteContext()` et appellent les fonctions du repository. Ils ne contiennent **aucune requête SQL**. |
| **Composants** (`src/components`) | Morceaux d'interface réutilisables et sans accès à la base (ils reçoivent données et callbacks en props). |
| **Repository** (`src/data/*-repository.ts`) | Toutes les requêtes SQL, paramétrées (`?`). Conversion lignes SQL ↔ objets TypeScript. |
| **Base** (`src/data/database.ts`) | Création du schéma et migrations, exécutées par `<SQLiteProvider onInit>` avant l'affichage de l'app. |

### Schéma de la base

```
┌──────────────────────┐       ┌───────────────────────┐       ┌─────────────────────┐
│ dreams               │       │ dream_tags            │       │ tags                │
├──────────────────────┤       ├───────────────────────┤       ├─────────────────────┤
│ id          TEXT PK  │◄──────│ dream_id  TEXT FK     │       │ id         TEXT PK  │
│ text        TEXT     │ 1   n │   ON DELETE CASCADE   │ n   1 │ label      TEXT     │
│ dream_date  TEXT     │       │ tag_id    TEXT FK     │──────►│ normalized TEXT     │
│ type        TEXT     │       │ PK (dream_id, tag_id) │       │   UNIQUE            │
│ tone        TEXT     │       └───────────────────────┘       └─────────────────────┘
│ clarity     INTEGER  │
│ characters  TEXT     │  (tableau JSON)
│ search_text TEXT     │  (récit + personnages + tags normalisés)
│ created_at  TEXT     │
│ updated_at  TEXT     │
└──────────────────────┘
Index : idx_dreams_date sur dreams(dream_date)
```

- `dream_tags` est une **table de liaison** (relation plusieurs à plusieurs).
- `tags.normalized UNIQUE` garantit qu'un tag n'existe qu'une fois : « Vol », « VOL » et « #vol » donnent tous `vol`.
- `ON DELETE CASCADE` supprime automatiquement les liens d'un rêve supprimé.

---

## 3. Choix de conception et fonctionnalités

### Fonctionnalités obligatoires

**Stockage SQLite**
- `SQLiteProvider` dans `src/app/_layout.tsx` ouvre `journal.db` et applique les migrations au démarrage.
- `createDream` enregistre le rêve et ses tags dans une **transaction** (`withTransactionAsync`) : jamais de rêve sans ses tags.
- `findOrCreateTags` s'appuie sur `INSERT … ON CONFLICT(normalized) DO NOTHING` : c'est la base qui garantit l'unicité des tags, pas le code.
- L'ancien stockage `kv-store` (`dream-storage.ts`) a été supprimé.

**Modification et suppression**
- Route dynamique `src/app/dream/[id].tsx`, ouverte depuis le Journal par `router.push({ pathname: '/dream/[id]', params: { id } })`.
- `DreamForm` est **réutilisé** : pré-rempli avec `dreamToInput(dream)` (date, personnages et tags compris) et un libellé de bouton différent.
- `updateDream` met à jour le rêve, recalcule `search_text` et remplace ses liens de tags, le tout dans une transaction.
- **Suppression avec confirmation par double appui** : le premier appui transforme le bouton en « Confirmer la suppression définitive ». J'ai choisi cette solution plutôt qu'`Alert.alert`, qui n'a aucun effet sur le web : elle fonctionne sur toutes les plateformes.
- Le Journal se recharge avec `useFocusEffect` : les modifications sont visibles dès le retour.

**Recherche et filtres**
- Recherche par mots-clés sur `search_text` (normalisé : sans accents ni majuscules), chaque mot devant apparaître (`AND`) : « lycee » trouve « lycée ».
- Filtres par **type**, **tonalité** et **tag**, chacun avec une option « Tous ». La requête est construite dynamiquement : chaque filtre actif ajoute une condition à `where` et sa valeur à `params`.
- Le filtre par tag utilise une **sous-requête** `d.id IN (SELECT dream_id FROM dream_tags WHERE tag_id = ?)`. Un simple `WHERE t.id = ?` aurait aussi filtré la jointure : le rêve n'aurait plus affiché que ce tag dans la liste.
- `listTags` utilise une jointure avec `dream_tags` : seuls les tags utilisés par au moins un rêve sont proposés. La liste est rechargée à chaque retour sur le Journal, et un filtre sur un tag qui n'est plus utilisé est désactivé automatiquement.

### Bonus réalisés

**1. Statistiques** (onglet « Bilan », `src/app/(tabs)/stats.tsx` + `src/data/stats-repository.ts`)
- Répartition par type et par tonalité (`GROUP BY` + `COUNT`).
- Les 5 tags les plus fréquents (jointure `dream_tags` / `tags`).
- Rêves lucides par mois : `substr(dream_date, 1, 7)` regroupe par mois et `SUM(type = 'lucide')` compte les rêves lucides.
- Graphiques en barres construits avec des `View` dont la largeur est proportionnelle à la valeur. Pas de bibliothèque de graphiques, donc rien qui risque de ne pas fonctionner dans Expo Go.

**2. Export et partage** (`src/lib/export.ts`)
- « Partager ce rêve » sur l'écran de modification : le rêve est mis en forme en texte (date, type, tonalité, récit, personnages, tags).
- « Exporter et partager le journal » sur l'onglet Bilan : tout le journal en texte lisible, suivi d'une **sauvegarde JSON** complète.
- Utilise l'API `Share` de React Native : feuille de partage du système (messages, e-mail, notes…), sans dépendance supplémentaire.

### Choix techniques

- **Expo UI** (`@expo/ui`) pour le formulaire et les filtres : composants natifs (Jetpack Compose / SwiftUI), cohérents avec le système et le mode sombre.
- **Thème clair / sombre** : toutes les couleurs passent par `useTheme()`, et les `Host` d'Expo UI reçoivent `colorScheme`.
- **TypeScript strict** : types `Dream`, `DreamInput`, `DreamFilters`, `DreamStats`. Les valeurs des `Picker` sont revalidées contre les listes fermées (`DREAM_TYPES`, `TONES`), sans cast.

### Difficultés rencontrées

- **Emplacement du layout racine** : le fichier `_layout.tsx` contenant `SQLiteProvider` se trouvait à la racine du projet au lieu de `src/app/`, et le groupe d'onglets s'appelait `tabs` au lieu de `(tabs)`. Expo Router ne chargeait donc pas le provider, et `useSQLiteContext()` échouait. Le fichier a été déplacé et le dossier renommé.
- **Filtre par tag et agrégation** : il a fallu passer par une sous-requête pour garder tous les tags du rêve affichés (voir plus haut).
- **Tags orphelins** : après une modification, un tag peut ne plus être lié à aucun rêve. Il reste en base, mais `listTags` ne le propose plus grâce à la jointure.

---

## 4. Captures d'écran

Les captures sont dans [`docs/captures/`](docs/captures/).

| Formulaire (clair) | Journal (clair) | Filtres |
| --- | --- | --- |
| ![Formulaire](docs/captures/formulaire.png) | ![Journal](docs/captures/journal.png) | ![Filtres](docs/captures/filtres.png) |

| Modification | Suppression (confirmation) | Mode sombre |
| --- | --- | --- |
| ![Modification](docs/captures/modification.png) | ![Suppression](docs/captures/suppression.png) | ![Mode sombre](docs/captures/sombre.png) |

| Bonus : statistiques | Bonus : partage |
| --- | --- |
| ![Statistiques](docs/captures/stats.png) | ![Partage](docs/captures/partage.png) |
