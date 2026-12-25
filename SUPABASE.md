# Installer la base de données de Volley-étude (Supabase)

Environ 15 minutes, une seule fois. C'est gratuit. Fais-le sur un ordinateur.

Supabase garde les données de l'app (élèves, présences, calendrier, messages) et envoie les liens de connexion par courriel.

---

## 1. Créer le compte

1. Va sur **https://supabase.com** et clique **Start your project**.
2. Crée ton compte : avec ton courriel, ou avec **Continue with GitHub**.
3. Confirme ton courriel si on te le demande.

## 2. Créer le projet

1. Clique **New project**.
2. Remplis :
   - **Name** : `volley-etude`
   - **Database Password** : clique **Generate a password**, puis copie-le dans un endroit sûr. Tu n'en auras presque jamais besoin, mais garde-le.
   - **Region** : **Canada (Central)**
3. Clique **Create new project**, puis attends environ 2 minutes que le projet soit prêt.

## 3. Créer les tables et les règles d'accès

1. Dans le menu de gauche, clique **SQL Editor**, puis **New query**.
2. Ouvre ce lien dans un autre onglet :
   **https://raw.githubusercontent.com/JSIMON4153/Volley-performance/main/schema.sql**
3. Sélectionne tout le texte (Ctrl+A, ou Cmd+A sur Mac), copie-le et colle-le dans le SQL Editor.
4. Clique **Run** (en bas à droite).
   Le message attendu est **Success. No rows returned**.

## 4. Te donner les droits de propriétaire

1. Toujours dans le **SQL Editor**, clique **New query**.
2. Colle cette ligne, **en remplaçant l'adresse par la tienne** (celle que tu utiliseras pour entrer dans l'app) :

   ```sql
   insert into public.auto_levels(email, level) values ('ton.courriel@exemple.ca', 'owner');
   ```

3. Clique **Run**.

Pour donner aussi les droits de propriétaire à Jean-Simon, refais la même chose avec son adresse.

Pour un entraîneur ou un enseignant, mets `'admin'` à la place de `'owner'` : il sera **Personnel**.

Les élèves n'ont rien à faire ici : leur compte attend ton approbation dans l'app.

## 5. Envoyer les deux valeurs à Jean-Simon

1. Dans le menu de gauche, clique la roue dentée **Project Settings**, puis **API** (ou **Data API**).
2. Copie ces deux valeurs et envoie-les à Jean-Simon :
   - **Project URL** : elle ressemble à `https://abcdefgh.supabase.co`
   - **anon public**, ou **publishable key** : une longue clé

Ces deux valeurs peuvent être partagées sans danger : la sécurité vient des règles de l'étape 3.

⚠️ **N'envoie jamais** la clé **service_role** (ou **secret**) ni le mot de passe de l'étape 2.

---

## Plus tard (Jean-Simon s'en occupe avec Claude)

- **Adresse du site** : quand le site sera en ligne, il faudra l'inscrire dans **Authentication → URL Configuration**, dans les champs **Site URL** et **Redirect URLs**.
- **Courriels** : le service de courriel inclus dans Supabase n'envoie que quelques courriels par heure. Pour toute l'équipe, on branchera un service d'envoi gratuit dans **Authentication → SMTP Settings**.

## En cas de problème

- **Le SQL Editor affiche une erreur en rouge** : copie le message et envoie-le à Jean-Simon.
- **Tu ne trouves pas un menu** : les noms changent parfois un peu. Cherche le mot le plus proche (« API », « Settings », « SQL »).
