# Bòrd Sub

Appli gratuite et sans compte pour les aides musique et spectacle vivant. On trouve la bonne aide, on vérifie si l'on y a droit, on calcule combien demander, on pointe ses documents, puis on repart avec une feuille de route (PDF) qui se termine par un appel à contacter HopHopHop.

- **Coordonnées du bouton final** : la ligne `const CONTACT=…` au début de `public/bordsub-app.js` (e-mail, téléphone ou lien de rendez-vous).
- **Questions d'éligibilité et règles de montant** : `regles/questions-et-montants.txt`, écrit à partir des fiches. Après une modification, ou une mise à jour de la base : `python3 regles/generer_regles.py chemin/aides-metier.json`, qui recrée `public/regles-aides.json` et signale les chiffres absents des fiches. Si une fiche change sans que sa règle soit relue, l'appli affiche les conditions officielles telles quelles.

- **Base de données** : Supabase (tables `aides` et `departements`, lecture publique seule). Le fichier `supabase/base-aides-supabase.sql` recrée la base ; `supabase/generer_sql.py` le regénère depuis `aides-metier.json`.
- **Site** : Next.js, mis en ligne sur Vercel.
- **Réglages à mettre dans Vercel** (Settings > Environment Variables) : `NEXT_PUBLIC_SUPABASE_URL` et `NEXT_PUBLIC_SUPABASE_ANON_KEY` (clé publique « anon » / « publishable », jamais la clé secrète). Voir `.env.example`.
