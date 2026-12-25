# Volley-étude, version web

L'application de la concentration volley-étude de l'École secondaire Gérard-Filion, sur son propre site.
Les élèves entrent avec leur courriel : ils reçoivent un lien, sans mot de passe, et sans compte Claude.

## Comment c'est fait

| Fichier | Rôle |
|---|---|
| `index.html` | L'application (la même que la version Claude) |
| `shim.js` | Le pont vers la base de données, la page de connexion et la gestion des comptes |
| `config.js` | L'adresse du projet Supabase et sa clé publique |
| `schema.sql` | La base de données et les règles d'accès, à exécuter une fois dans Supabase |
| `supabase.js` | La bibliothèque Supabase (version 2), incluse pour ne dépendre d'aucun autre site |
| `manifest.webmanifest`, `sw.js`, `icon-*.png` | Pour installer le site comme une app |

## Qui voit quoi

- **Propriétaire** : le tout premier compte créé. Il voit et gère tout.
- **Personnel** : gère tout, comme dans la version Claude (élèves, présences, calendrier, finances…).
- **Élève** : voit seulement ses propres choses, plus les annonces, le calendrier et les ressources.
- **En attente** : chaque nouveau compte attend d'être approuvé avec le bouton **Comptes**, en haut de l'app.

Les règles sont appliquées par la base de données elle-même (voir `schema.sql`), pas seulement par l'écran.

## Mise en route (une seule fois)

1. **Supabase** (gratuit) : crée un projet sur supabase.com, région Canada (Central).
2. Dans **SQL Editor**, colle tout le contenu de `schema.sql` et clique **Run**.
3. Dans **Authentication > URL Configuration**, mets l'adresse du site dans **Site URL** et dans **Redirect URLs**.
4. Dans **Project Settings > API**, copie **Project URL** et la clé **anon / publishable** dans `config.js`.
5. **Courriels** : le service de courriel inclus avec Supabase n'envoie que quelques courriels par heure.
   Pour une équipe, branche un service d'envoi gratuit (par exemple Resend) dans **Authentication > SMTP Settings**.
6. **Vercel** : importe ce dépôt GitHub. Chaque modification poussée sur GitHub met le site à jour toute seule.
7. Ouvre le site et entre avec **ton** courriel en premier : tu deviens propriétaire.
   Le personnel approuvé d'avance (table `auto_levels`, remplie dans Supabase) devient **Personnel** dès sa première connexion.
   Les autres comptes s'approuvent avec le bouton **Comptes**.

## Faire une modification

Ouvre Claude Code sur ce dépôt et décris ce que tu veux changer, en mots simples.
Claude modifie le code et le pousse sur GitHub, et Vercel met le site à jour en environ une minute.

## Pas encore dans la version web

- L'Assistant IA (il demanderait une clé payante)
- Les photos de profil
- La traduction automatique en anglais et en espagnol (elle passait par l'IA)
