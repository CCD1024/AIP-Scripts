# AIP-Scripts

**Scripts PixInsight de Philippe Bernhard — SHORGB-AIP 1.15 et SHOLuminance-AIP 1.02**

Les deux scripts partagent le même dépôt de mises à jour et apparaissent dans **Script > CCD1024**, avec l’icône AIP. Leur interface est disponible en français et en anglais.

## Installation par le dépôt PixInsight

Dans **Resources > Updates > Manage Repositories**, ajouter :

```text
https://ccd1024.github.io/AIP-Scripts/
```

Rechercher ensuite les mises à jour, installer les scripts et redémarrer PixInsight si demandé. L’adresse reste identique pour les utilisateurs des versions précédentes.

Les scripts demandent PixInsight 1.9.4 ou ultérieur avec V8. Le catalogue cible les versions 1.9.4 à 1.9.6. Les vérifications ont été effectuées dans PixInsight 1.9.6 sur macOS ; Windows et Linux n’ont pas été testés dans cette session.

## SHORGB-AIP 1.15

Compose une image RGB à partir de six sources possibles : SII, Ha, OIII, R, G et B.

Les préréglages incluent **HαRGB**, **Hα–OIII–RGB**, **HOO direct** et les palettes dynamiques **FORAXX SHO** et **FORAXX HOO**. Les palettes FORAXX utilisent des couches déjà étirées en mode non linéaire et proposent des réglages de couleur.

- Ouverture de plusieurs fichiers, attribution automatique par filtre ou nom, attribution des images déjà ouvertes, remplacement et retrait individuels des sources.
- Matrice de 18 coefficients de 0 à 3,00 (300 %), curseurs et boutons −/+ au pas de 0,01, préréglages et base Auto SHO.
- Alignement protégé du pied des histogrammes dans les options principales : cible de 0 à 0,50, au pas de 0,01.
- Un offset total par canal R/V/B, avec deux curseurs : grossier de −0,20 à +0,20 au pas de 0,001, fin de −0,01 à +0,01 au pas de 0,00001. La saisie totale conserve cinq décimales.
- STF d’affichage : médiane cible de 0,05 à 0,50, liaison progressive RGB de 0 % (indépendant) à 100 % (commun), ou affichage brut. Affichage Direct pour les sources non linéaires.
- Préréglages personnels nommés et gamma des tons moyens en non-linéaire, commun ou par canal, avec protection des neutres.
- Aperçu automatique à 0,10, 0,30 ou 0,50 s. En mode manuel, **Actualiser** réutilise les couches préparées. Zoom et histogramme DATA avant STF.
- Sortie RGB en pleine résolution ; si nécessaire, remise à l’échelle commune aux trois canaux pour rester dans [0,1] sans écrêtage dur.

[Code source](src/SHORGB-AIP.js) · [Notice](documentation/SHORGB-AIP/Lisez-moi.txt) · [Archive manuelle signée 1.15](https://ccd1024.github.io/AIP-Scripts/manual/SHORGB-AIP-1.15-manual-signed.zip)

## SHOLuminance-AIP 1.02

Crée une luminance monochrome à partir de SII, Ha et OIII déjà alignées, de mêmes dimensions et au même stade de traitement.

- Gestion des fichiers et attribution automatique adaptées aux trois sources monochromes ; les images couleur sont refusées.
- Moyenne pondérée ou Somme, Lighten/Maximum, Screen/Écran, Moyenne puissance et Fusion multiscale, avec des poids mémorisés séparément pour chaque mode.
- Moyenne puissance : exposant réglable de 1,0 à 8,0 par pas de 0,1. À 1,0, moyenne pondérée ; à 2,0 (par défaut), moyenne quadratique (RMS).
- Fusion multiscale : poids SII/Ha/OIII indépendants pour les détails fins et les grandes structures. Transition progressive de 2 à 64 px, à 16 px par défaut.
- Pied commun ou pieds de source séparés, avant les poids et la combinaison. Les réglages séparés restent actifs lorsque le panneau avancé est replié.
- Aperçu monochrome avec STF d’affichage à médiane cible réglable de 0,05 à 0,50 ; affichage brut facultatif et Direct en non-linéaire.
- Histogrammes DATA individuels ou superposés : SII rouge, Ha vert, OIII bleu, finale blanche, avant STF.
- Normalisation de l’aperçu cohérente avec la plage du mélange en pleine résolution ; cache des calculs pour les réglages d’affichage.
- Nouvelle image monochrome 32 bits flottants en pleine résolution.

[Code source](src/SHOLuminance-AIP/SHOLuminance-AIP.js) · [Notice](documentation/SHOLuminance-AIP/Lisez-moi.txt) · [Archive manuelle signée 1.02](https://ccd1024.github.io/AIP-Scripts/manual/SHOLuminance-AIP-1.02-manual-signed.zip)

## Affichage STF et données

La STF ne modifie que l’affichage. En mode linéaire, elle peut être transférée à la nouvelle image comme ScreenTransferFunction standard : les pixels restent linéaires. La désactiver dans PixInsight révèle les mêmes données sans étirement. La médiane cible STF est une cible d’affichage, pas une mesure du fond ni une cible de médiane des pixels exportés.

Dans SHORGB-AIP, une liaison RGB faible ou nulle modifie l’équilibre apparent des couleurs. Seule la liaison à 100 % applique une transformation commune aux trois canaux.

Les histogrammes de l’aperçu sont estimés depuis des pixels réduits par moyenne de blocs. SHORGB-AIP recompte tous les pixels de sortie après création. Dans SHOLuminance-AIP, Lighten, Screen, Moyenne puissance (p > 1) et Fusion multiscale sur des sources réduites restent des estimations du calcul en pleine résolution.

## Installation manuelle

1. Télécharger l’archive **manuelle** du script souhaité avec les liens ci-dessus.
2. Extraire son dossier dans un emplacement personnel.
3. Conserver ensemble le fichier `.js`, sa signature `.xsgn`, `AIP.svg` et les notices.
4. Ajouter ce dossier avec **Script > Feature Scripts > Add**.

Chaque variante manuelle possède sa propre signature, car la référence à l’icône locale diffère de celle des paquets du dépôt.

## English

**SHORGB-AIP 1.15** is a six-source SII/Ha/OIII/R/G/B matrix mixer with 18 coefficients (0–3, step 0.01), file loading and automatic source assignment, protected histogram-foot alignment, combined coarse/fine RGB offsets, and a full-resolution RGB output. Display-only STF provides a target median and progressive RGB linking. It offers matrix and FORAXX SHO/HOO presets, named personal presets, adjustable colors and nonlinear output gamma. Preview can be updated manually or automatically after 0.10, 0.30 or 0.50 s.

**SHOLuminance-AIP 1.02** combines three monochrome sources using weighted Mean/Sum, Lighten/Maximum, Screen, Power mean, or Multiscale fusion. Multiscale fusion uses independent weights for fine detail and large structures, with a 2–64 px transition (16 px by default). The power mean exponent ranges from 1.0 to 8.0 in steps of 0.1 and defaults to 2.0 (RMS). It includes file assignment, common or separate source-foot targets, monochrome display-only STF, and source/final DATA histogram overlays.

For linear sources, both scripts can attach their display STF to the new image without stretching its pixels. Nonlinear sources use Direct display. Output is normalized into [0,1] only when needed, without hard clipping. Reduced previews remain estimates, especially for nonlinear or scale-dependent blend operations.

Install through **Resources > Updates > Manage Repositories** using `https://ccd1024.github.io/AIP-Scripts/`, or extract a signed manual ZIP and add its folder in **Script > Feature Scripts > Add**. Keep the `.xsgn` beside the `.js`. Menu: **Script > CCD1024**. Tested with PixInsight 1.9.6 on macOS.

## Crédits et signatures

Scripts : Philippe Bernhard. Les scripts et le catalogue de mises à jour sont signés avec son identité de développeur certifié PixInsight (CPD), **CCD1024**.

Les deux scripts réutilisent et adaptent PreviewBox et des fonctions auxiliaires de Badassium238 1.2.3 par Jacques Pouyaud (MIT). Le copyright et la permission MIT sont intégrés aux scripts et à leurs archives : [THIRD-PARTY-NOTICES.txt](THIRD-PARTY-NOTICES.txt).
