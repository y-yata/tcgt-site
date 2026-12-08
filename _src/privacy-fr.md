---
title: Politique de confidentialité | TCG-T
out: privacy/fr/index.html
lang: fr
eyebrow: PRIVACY POLICY
heading: Politique de confidentialité
description: Comment TCG-T (TCG Training) traite les informations personnelles.
alt: /privacy/en/
altlabel: English (version de référence)
updated: 2026-12-08
---
> Cette page est une traduction fournie à titre indicatif. En cas de divergence entre cette traduction et la version anglaise, la [version anglaise](/privacy/en/) prévaut.

Cette politique explique comment l’application mobile « TCG-T » (l’« Application ») traite vos informations.

---

## 1. En bref

- **Aucune création de compte n’est requise.** Tant que vous utilisez l’Application sans vous connecter, nous ne collectons ni votre nom, ni votre adresse e-mail, ni votre numéro de téléphone.
- **Ce n’est que si vous vous connectez avec Apple ou Google que nous recevons l’adresse e-mail de ce compte (ou l’adresse relais émise par Apple si vous choisissez « Masquer mon adresse e-mail ») ainsi qu’un identifiant.** Nous les utilisons uniquement pour conserver votre solde de points et vos droits de décoration d’un appareil à l’autre.
- **Les cartes, les decks, les configurations de jeu et les images que vous créez restent sur votre appareil.**
- Nous n’envoyons aux serveurs que : **les images que vous soumettez au remplissage automatique par IA ou à l’importation de matchs par IA**, **les cartes d’un deck utilisé dans un match en ligne (uniquement pendant le match)**, **le solde de points et les enregistrements associés**, **les informations de compte si vous vous connectez** et **des statistiques d’utilisation facultatives**.
- L’Application affiche des publicités (Google AdMob). Vous pouvez refuser l’utilisation des identifiants publicitaires via les réglages du système et l’écran de consentement.

## 2. Ce que nous collectons et pourquoi

### 2-1. Conservé uniquement sur votre appareil (jamais envoyé)

| Données | Exemples |
|---|---|
| Configuration de jeu | Attributs, structure du deck, design du plateau, règles |
| Données des cartes | Nom de la carte, code, attributs, **images des cartes** |
| Decks | Composition, carte de couverture, décorations comme les protège-cartes |
| État de la partie solo | Disposition du plateau, numéro de tour, parties sauvegardées |
| Réglages de l’Application | Langue, thème, nombre de colonnes |

Elles sont conservées dans l’espace de stockage et de fichiers propre à l’Application sur votre appareil.
**La suppression de l’Application les efface de l’appareil.**

### 2-2. Envoyé aux serveurs

| Données | Destinataire | Finalité | Remarques |
|---|---|---|---|
| Identifiant de compte anonyme (un ID aléatoire) | Notre serveur (Supabase) | Conserver le solde de points et les droits de décoration de chaque utilisateur | Non lié à votre nom |
| **Si vous vous connectez :** adresse e-mail et identifiant de connexion (Apple / Google) | Notre serveur (Supabase) | Conserver le même solde de points et les mêmes droits de décoration après un changement d’appareil ou une réinstallation | La connexion est facultative. Nous ne conservons pas votre nom |
| Historique des mouvements de points | Notre serveur | Calculer le solde, empêcher les attributions en double ou frauduleuses | Montant, motif, horodatage |
| Enregistrements d’utilisation de l’IA | Notre serveur | Appliquer les limites d’utilisation, suivre les coûts d’exploitation | Horodatage et volume traité (sans le contenu des images ni des résultats) |
| **Images des cartes** | Anthropic, via notre serveur | Remplir automatiquement le nom, le code et les attributs de la carte (uniquement lorsque vous le lancez) | Notre serveur ne les conserve pas |
| **Images de résultats de matchs** (captures d’un historique de matchs ou image des résultats d’un tournoi) et les noms de vos tags de deck pour ce jeu | Anthropic, via notre serveur | Importer des matchs dans votre historique de matchs (lecture des dates, des résultats, des decks, etc. ; uniquement lorsque vous le lancez) | Notre serveur ne les conserve pas. Si le nom d’un adversaire apparaît sur l’image, il n’est pas lu et n’est inclus ni dans le résultat ni dans votre historique |
| Droits de décoration et leur échéance | Notre serveur | Enregistrer ce contre quoi vous avez échangé vos points | Les images elles-mêmes ne sont pas envoyées |
| Cartes d’un deck utilisé dans un **match en ligne** (nom, attributs, images des cartes) | Notre serveur (Supabase) | Afficher vos cartes sur l’écran de votre adversaire | Visibles uniquement par votre adversaire. Supprimées automatiquement à la fermeture de la table ou à son expiration (3 heures au maximum) |
| **Si vous choisissez « Partager avec tout le monde » :** le nom du jeu, la configuration du plateau et la langue d’affichage au moment du partage | Notre serveur (Supabase) | Permettre aux autres utilisateurs de trouver et d’importer le plateau | Le partage est facultatif et nécessite d’être connecté. **Visible par tous les autres utilisateurs.** Votre nom n’est pas affiché. Les images des cartes et le détail de chaque carte ne sont pas inclus. Supprimé lorsque vous arrêtez le partage |
| Enregistrements des « Plateaux de la communauté » : plateaux que vous avez importés ou signalés, ou dont vous avez masqué l’auteur, et coupons de remerciement reçus pour des badges | Notre serveur | Compter chaque importation une seule fois par utilisateur, ajuster l’affichage et éviter les récompenses en double | Quel compte a fait quoi sur quel plateau, et quand |
| **Destination des notifications (jeton push)**, système d’exploitation de l’appareil, langue d’affichage | Notre serveur (Supabase) ; Expo et Apple / Google pour l’acheminement | Vous informer des nouveautés | Conservé uniquement si vous autorisez les notifications. Désactivable dans Réglages → « Me prévenir des nouveautés » |
| Enregistrements d’achat (produit et date) | RevenueCat | Vérifier les achats intégrés et attribuer des points / Premium | Nous ne recevons pas de données de paiement comme les numéros de carte |
| Identifiant publicitaire, informations sur l’appareil, localisation approximative (à partir de l’IP) | Google | Diffuser et mesurer les publicités | Voir la section 3 |
| Statistiques d’utilisation (écrans consultés, nombre d’utilisations des fonctions) | PostHog | Comprendre et corriger les problèmes | Désactivables dans les réglages |

**La fonction d’IA n’envoie des images que lorsque vous touchez « Remplir avec l’IA » ou « Importer depuis une image (IA) », et uniquement celles que vous choisissez.** L’Application n’envoie jamais d’images d’elle-même.

## 3. Publicité

L’Application affiche des publicités via Google AdMob (aucune publicité tant qu’un abonnement payant est actif).

- Pour diffuser et mesurer les publicités, votre **identifiant publicitaire (IDFA sur iOS / identifiant publicitaire sur Android), des informations sur l’appareil et votre localisation approximative déduite de l’adresse IP** peuvent être envoyés à Google.
- **Sur iOS, nous demandons l’autorisation de suivi au premier lancement.** Si vous refusez, l’identifiant n’est pas utilisé (des publicités s’affichent toujours, mais elles ne sont pas choisies en fonction de vous).
- **Dans l’Espace économique européen et au Royaume-Uni, nous demandons votre consentement** avant d’utiliser des données à des fins publicitaires. Si vous ne consentez pas, nous ne les utilisons pas. Vous pouvez modifier votre choix à tout moment dans **Réglages → Publicité → Paramètres de confidentialité des publicités**.
- Regarder une vidéo récompensée jusqu’au bout rapporte des points. Cela est confirmé par une notification de Google et appliqué sur notre serveur.

Veuillez également consulter les politiques de Google sur la façon dont Google traite ces données.

## 4. Prestataires de services

Nous utilisons les services ci-dessous et ne partageons pas vos données au-delà de ces finalités.

| Prestataire | Utilisation |
|---|---|
| Supabase | Comptes (anonymes / connectés), registre des points, matchs en ligne, fonctions serveur |
| Anthropic | Extraction des attributs à partir des images de cartes et lecture des résultats de matchs à partir d’images (IA) |
| Google (AdMob) | Diffusion et mesure des publicités, gestion du consentement |
| PostHog | Statistiques d’utilisation |
| Apple / Google (boutiques d’applications) | Traitement des paiements |
| Apple / Google (connexion) | Vérification d’identité si vous choisissez de vous connecter |
| RevenueCat | Vérification des achats intégrés |
| Expo | Acheminement des notifications |
| Apple / Google (notifications ; Google via Firebase Cloud Messaging) | Acheminement des notifications |

Ces prestataires peuvent exploiter des serveurs situés hors de votre pays.

## 5. Durée de conservation

- Les données de votre appareil sont conservées jusqu’à ce que vous les supprimiez ou que vous supprimiez l’Application.
- Le registre des points et les droits de décoration sur notre serveur sont conservés **jusqu’à la suppression du compte**, car ils déterminent votre solde et vos droits.
- Les enregistrements d’utilisation de l’IA ne sont nécessaires que pendant la période de limitation d’utilisation.
- **Les images de cartes envoyées au remplissage automatique par IA ne servent qu’au traitement et ne sont pas conservées sur notre serveur.**
- **Les images envoyées à l’importation de matchs ne servent elles aussi qu’au traitement et ne sont pas conservées sur notre serveur.**
- Les cartes téléversées pour un match en ligne sont supprimées automatiquement à la fermeture de la table ou à son expiration (3 heures au maximum).
- Les configurations de plateau partagées avec tout le monde sont conservées jusqu’à ce que vous arrêtiez le partage ou supprimiez le compte.
- Les destinations de notification sont conservées jusqu’à ce que vous désactiviez les notifications ou supprimiez le compte (les destinations qui ne fonctionnent plus sont désactivées).
- Les informations de compte issues de la connexion sont conservées jusqu’à la suppression du compte.

## 6. Vos choix

| Objectif | Comment |
|---|---|
| Ne plus envoyer de statistiques d’utilisation | Réglages → Confidentialité → désactivez « Partager les données d’utilisation » |
| Refuser le suivi publicitaire (iOS) | Refusez la demande au premier lancement, ou Réglages du système → Confidentialité et sécurité → Suivi |
| Modifier le consentement publicitaire (EEE/Royaume-Uni) | Réglages → Publicité → Paramètres de confidentialité des publicités |
| Retirer un plateau que vous avez partagé | Jeux → « Partager » sur ce jeu → « Partager avec tout le monde » → « Arrêter le partage » |
| Ne plus recevoir les notifications de nouveautés | Désactivez Réglages → « Me prévenir des nouveautés », ou utilisez les réglages de notification du système |
| Supprimer les données de votre appareil | Supprimez les éléments dans l’Application, ou supprimez l’Application |
| Supprimer votre compte et les données du serveur (si vous êtes connecté) | Réglages → Compte → « Supprimer le compte TCG-T » |
| Demander la suppression d’autres données du serveur | Contactez-nous à l’adresse ci-dessous |

**Remarque :** tant que vous utilisez l’Application sans vous connecter, le compte est créé de façon anonyme. **Si vous supprimez l’Application, le solde de points et les droits de décoration de ce compte ne peuvent pas être restaurés.** Vous connecter avec Apple ou Google permet de les conserver.

## 7. Enfants

L’Application ne s’adresse pas aux enfants. Si vous êtes parent ou tuteur et que l’utilisation qu’en fait votre enfant vous préoccupe, contactez-nous.

## 8. Sécurité

- Les communications sont chiffrées (HTTPS).
- Les données du serveur sont restreintes de sorte que **seul votre propre compte puisse les lire** (contrôle d’accès au niveau des lignes).
- Les points et les droits ne peuvent être attribués que par le serveur, jamais par l’Application elle-même.

## 9. Modifications de cette politique

Si nous modifions cette politique, nous publierons le texte mis à jour et la date sur cette page, et nous signalerons les changements importants dans l’Application.

## 10. Contact

tcg.training.app@gmail.com

Les demandes de notification de la finalité d’utilisation, ou de communication, de rectification ou d’arrêt de l’utilisation des données personnelles que nous conservons, sont également traitées à cette adresse.

## 11. Informations sur l’exploitant

| Élément | Détail |
|---|---|
| Nom commercial | AIyabane |
| Adresse | 2F-C Shibuya Dogenzaka Tokyu Building, 1-10-8 Dogenzaka, Shibuya-ku, Tokyo 150-0043, Japan |
| Contact pour les questions de données personnelles | tcg.training.app@gmail.com |

Le nom du représentant sera communiqué sans délai sur demande adressée au contact ci-dessus.

Publié conformément à l’article 32 de la loi japonaise sur la protection des informations personnelles.
