# Hikari — Facturation

Application React en français pour préparer des factures Vary Hikari Distribution, les prévisualiser au format A4, puis les télécharger en PDF.

## Démarrer le projet

1. Installez Node.js 20.19 ou une version plus récente.
2. Ouvrez un terminal dans ce dossier.
3. Lancez `npm install`, puis `npm run dev`.
4. Ouvrez l’adresse locale affichée par Vite.

Pour créer la version de production, lancez `npm run build`.

## Accès de démonstration

- Nom d’utilisateur : `hikari`
- Mot de passe : `hikari2026`

Vous pouvez modifier ces valeurs dans `src/config.js`. Cette connexion est une barrière d’interface locale : comme l’application n’a pas de serveur, elle ne constitue pas un système de sécurité pour des données sensibles.

## Données et sauvegarde

Les clients, les factures et la séquence des numéros sont enregistrés dans le `localStorage` du navigateur utilisé. Le fichier `src/data/clients.json` sert de liste initiale vide. Une application web sans backend ne peut pas réécrire directement ce fichier du projet; les boutons **Sauvegarder les données** et **Restaurer une sauvegarde** permettent donc d’exporter et de réimporter un fichier JSON. Pensez à exporter une sauvegarde si vous changez de navigateur ou d’appareil.

Le numéro de départ est `VH-2026-0030`, à la suite du modèle fourni (`VH-2026-0029`). Les produits, prix et coordonnées de Vary Hikari sont modifiables dans `src/App.jsx`.

## Fonctionnalités

- formulaire client avec sélection des clients déjà utilisés;
- livraison ou retrait, frais et adresse de livraison;
- riz à sushi, basmati et philippin, avec ajout de plusieurs lignes;
- aperçu de facture qui se met à jour pendant la saisie;
- export PDF A4, enregistrement local et historique des factures;
- interface responsive et icônes Lucide.
