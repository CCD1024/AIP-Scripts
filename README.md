# SHORGB-AIP 3.2 for PixInsight

Philippe Bernhard · CCD1024 · **PixInsight 1.9.6 build 1727 minimum**

[Manuel et tutoriels en français](https://astro-photographie.fr/shorgb-aip.html) · [English manual and tutorials](https://astro-photographie.fr/en/shorgb-aip.html)

**3.2** · Un sélecteur commun répartit les images entre les six ateliers. Sur M31, mesurez k sur les originaux, choisissez les copies sans étoiles pour le retrait du continuum et gardez L pour le rendu de la galaxie.

**3.2** · A shared selector assigns images across six workshops. Follow the M31 example to measure k on the originals, subtract the continuum on starless copies and keep L for the final galaxy image.

## Installation

Le numéro de build figure dans la console de PixInsight au démarrage. Si vous utilisez une version antérieure, mettez PixInsight à jour avant d’installer le script.

Dans **Resources → Updates → Manage Repositories**, ajoutez `https://ccd1024.github.io/AIP-Scripts/` si nécessaire. Lancez **Check for Updates**, installez la mise à jour et redémarrez PixInsight si demandé. Ouvrez **Script → CCD1024 → SHORGB-AIP**. Le bouton **?** affiche le guide rapide hors ligne.

Check the build number in the PixInsight console at startup. If you have an older version, update PixInsight before installing the script.

In **Resources → Updates → Manage Repositories**, add `https://ccd1024.github.io/AIP-Scripts/` if needed. Run **Check for Updates**, install the update and restart PixInsight if prompted. Open **Script → CCD1024 → SHORGB-AIP**. Click **?** for the offline quick start.

[ZIP manuel · Manual ZIP](https://ccd1024.github.io/AIP-Scripts/manual/SHORGB-AIP-3.2-manual-signed.zip) · [Catalogue](https://ccd1024.github.io/AIP-Scripts/updates.xri) · [Paquet de mise à jour · Update package](https://ccd1024.github.io/AIP-Scripts/packages/SHORGB-AIP-3.2-signed.zip)

Pour une installation manuelle, décompressez le ZIP manuel en entier, puis ouvrez `SHORGB-AIP.js` via **Script → Run Script File**. Choisissez une seule méthode d’installation.

For manual installation, extract the entire manual ZIP and open `SHORGB-AIP.js` with **Script → Run Script File**. Use only one installation method.

## Author, credits and license

Philippe Bernhard signs the scripts and catalogue as Certified PixInsight Developer **CCD1024**. SHORGB-AIP 3.2 is distributed under GNU GPL version 3 (GPL-3.0-only).

The sensor-response method adapts profiles and OIII weighting from **Raúl Hussein’s DBXtract 1.7**. The Gaia method follows the stellar calibration workflow in **Lighthouse Suite’s NBExtractPI 1.3.0**, which credits **Franklin Marek / Seti Astro** for the design of NBExtract. The Q controls draw on **NBExtractPI 1.4.1** by Neven Krcmarek. **ContinuumTools** inspired the RGB continuum and star repair options. The preview adapts components of **Jacques Pouyaud’s Badassium238 1.2.3** under the MIT license. The natural Hα workflow draws on Jürgen Terpe’s **CombineHaToRGB**. The FORAXX palettes are credited to The Coldest Nights.

[GPLv3](COPYING) · [Third-party notices](THIRD-PARTY-NOTICES.txt) · [Change history](CHANGELOG.md)
