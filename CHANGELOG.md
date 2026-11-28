# Historique AIP-Scripts

## SHORGB-AIP 1.15 et SHOLuminance-AIP 1.02 — 28 novembre 2026

- SHORGB-AIP : palettes FORAXX SHO et HOO avec réglages de couleur, préréglages personnels et gamma des tons moyens en non-linéaire avec protection des neutres.
- SHORGB-AIP : aperçu automatique à 0,10, 0,30 ou 0,50 s et bouton Actualiser en mode manuel, avec réutilisation des couches préparées.
- SHOLuminance-AIP : fusion multiscale avec des poids indépendants pour les détails fins et les grandes structures. Transition de 2 à 64 px, à 16 px par défaut.
- Variantes pour la mise à jour et l’installation manuelle signées séparément. Catalogue commun signé après la création des archives.

## SHORGB-AIP 1.08 — 27 novembre 2026

- HαRGB conserve chaque canal RVB à 100 % et ajoute Ha au rouge à 30 %.
- Hα–OIII–RGB ajoute aussi OIII au vert et au bleu à 25 %.
- HOO direct affecte Ha au rouge et OIII au vert et au bleu, chacun à 100 %.
- Les coefficients de départ restent éditables dans la matrice de mixage.

## SHOLuminance-AIP 1.01 — 27 novembre 2026

- Ajout de la moyenne puissance pondérée. Exposant réglable de 1,0 à 8,0 par pas de 0,1, à 2,0 (RMS) par défaut. À 1,0, le résultat est équivalent à la moyenne pondérée.
- Poids indépendants pour le nouveau mode. L’exposant s’applique à l’aperçu, à l’histogramme final et au rendu en pleine résolution.
- Vérifié dans PixInsight 1.9.6 sur macOS. Variantes pour la mise à jour et l’installation manuelle signées séparément par CCD1024.

## SHORGB-AIP 1.07 et SHOLuminance-AIP 1.00 — 12 novembre 2026

- Publication des versions validées, signées avec l’identité CPD CCD1024 ; variantes manuelles signées séparément, puis catalogue signé après création des archives.
- Gestion des fichiers : ouverture multiple, attribution automatique par filtre/nom/identifiant, réutilisation des images ouvertes, retrait et remplacement par source, contrôle des dimensions. SHOLuminance accepte uniquement des sources monochromes.
- STF d’affichage à médiane cible réglable, transférée à l’image finale en mode linéaire sans modifier ses pixels ; Direct en non-linéaire. Liaison progressive RGB pour SHORGB, STF monochrome pour SHOLuminance.
- SHORGB : pied protégé déplacé dans les options principales au pas de 0,01 ; offset total par canal avec deux curseurs grossier/fin ; finesse de 0,00001 sur ±0,01.
- SHOLuminance : calculs Mean/Sum, Lighten et Screen préservés ; normalisation du preview fondée sur la plage pleine résolution du mélange lorsque nécessaire ; cache des plages et statistiques. Histogrammes DATA conservés avant STF.
- Préférences de production et paramètres des anciennes icônes conservés ; migration des anciens niveaux STF vers la médiane cible. Menu CCD1024, icônes et notices MIT conservés.
- Vérifications de syntaxe, attribution des sources, migration, précision, STF native et cohérence des sorties dans PixInsight 1.9.6 sur macOS. Les données restent linéaires lorsque le mode linéaire est choisi.

## Publication signée — 10 novembre 2026

- SHORGB-AIP 1.03 et SHOLuminance-AIP 0.6.2 signés par Philippe Bernhard, développeur certifié PixInsight (CPD), identifiant CCD1024.
- Signatures propres aux variantes pour installation manuelle.
- Nouvelles archives avec suffixe signed, nouvelles empreintes et remplacement des entrées précédentes ; catalogue signé en dernier.
- Retrait des anciennes archives non signées, dont SHORGB-AIP 1.02.
- Calculs et paramètres inchangés.

## SHORGB-AIP 1.03 — 7 novembre 2026

- Coefficients sur deux décimales, de 0 à 3,00 ; curseurs et boutons -/+ au pas de 0,01. Les anciennes valeurs sont arrondies au centième à leur chargement pour correspondre à l’affichage.
- Actualisation du preview pendant le déplacement des curseurs, avec regroupement des demandes et protection contre les rendus imbriqués.
- Histogramme et calcul de sortie identiques à la version 1.02 ; aucune transformation supplémentaire de niveaux.
- Offsets fins conservés au pas de 0,0001. Préférences, instances, menu CCD1024 et icône AIP conservés.
- Version issue de l’essai 1.03-test2 validé par Philippe Bernhard. Contrôles français/anglais, rafraîchissements pendant un glissement et cohérence preview/sortie/histogramme vérifiés dans PixInsight 1.9.6 sur macOS.

## SHORGB-AIP 1.02 et SHOLuminance-AIP 0.6.2 — 7 novembre 2026

- Attribution explicite du code réutilisé de Badassium238 1.2.3 (PreviewBox, findView, validId, errText), copyright et texte MIT intégral dans chaque script et les paquets.
- SHOLuminance : icône dans rsc/icons/script/SHOLuminance_AIP ; notice et mentions tierces dans doc/scripts/SHOLuminance-AIP.
- Certification : texte corrigé pour désigner l’identité du développeur, candidature en cours.
- Notices et archives manuelles cohérentes ; installation manuelle dans un dossier personnel.
- Une seule entrée active par script dans updates.xri. Anciennes archives retirées du site de mises à jour.
- Aucun changement des calculs ni des identifiants de préférences.


## SHOLuminance-AIP 0.6.1 - 31 octobre 2026

- Première distribution de SHOLuminance-AIP par le dépôt de mises à jour PixInsight commun.
- Menu **Script > CCD1024 > SHOLuminance-AIP**, avec l'icône AIP.svg fournie par Philippe Bernhard.
- Moyenne pondérée, Lighten et Screen, aperçu monochrome et sortie pleine résolution.
- Pieds de source communs ou indépendants ; pieds séparés actifs dès que leur case est cochée.
- Histogrammes individuels et superpositions SII rouge / Ha vert / OIII bleu, avec finale blanche facultative.
- Paramètres des versions 0.x conservés. Vérifications dans PixInsight 1.9.6 sur macOS.

## 1.01 - 31 octobre 2026

- Rangement sous **Script > CCD1024 > SHORGB-AIP**.
- Ajout de l’icône AIP fournie par Philippe Bernhard.
- Icône installée avec les ressources du script.
- Calcul du mixage et réglages enregistrés inchangés.

## 1.00 - 31 octobre 2026

Première version numérotée 1.00, reprenant la V0.2.28.

- 18 coefficients avec boutons -/+ au pas de 0,001.
- Preview et histogramme avec normalisation commune conforme à la sortie.
- Comptage de tous les pixels dans l'histogramme de l'image finale.
- Conservation des préférences des versions 0.2.x.

