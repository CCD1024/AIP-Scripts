# SHORGB-AIP 3.0 · Documentation

[Manuel FR](https://ccd1024.github.io/AIP-Scripts/guides/SHORGB-AIP-3.0-FR.html) · [Manual EN](https://ccd1024.github.io/AIP-Scripts/guides/SHORGB-AIP-3.0-EN.html) · [Tutoriel FR](https://ccd1024.github.io/AIP-Scripts/guides/SHORGB-AIP-3.0-Tutorial-FR.html) · [Tutorial EN](https://ccd1024.github.io/AIP-Scripts/guides/SHORGB-AIP-3.0-Tutorial-EN.html)

[Documentation hors ligne · Offline documentation](https://ccd1024.github.io/AIP-Scripts/guides/SHORGB-AIP-3.0-r1-Documentation.zip) · [ZIP manuel · Manual ZIP](https://ccd1024.github.io/AIP-Scripts/manual/SHORGB-AIP-3.0-r1-manual-signed.zip) · [Catalogue](https://ccd1024.github.io/AIP-Scripts/updates.xri) · [Paquet de mise à jour · Update package](https://ccd1024.github.io/AIP-Scripts/packages/SHORGB-AIP-3.0-r1-signed.zip)

Chaque manuel comporte 34 chapitres. Le tutoriel propose six ateliers, un par onglet. Ouvrez le manuel avec **?** dans PixInsight ou choisissez un atelier ci-dessous.

Each manual has 34 chapters. The tutorial takes you through all six tabs. Use **?** in PixInsight for offline help or choose a workshop below.

| Atelier | Français | English |
| --- | --- | --- |
| 1 | [Mixage SHORGB](https://ccd1024.github.io/AIP-Scripts/guides/SHORGB-AIP-3.0-Tutorial-FR.html#sho) · M16 | [SHORGB mixing](https://ccd1024.github.io/AIP-Scripts/guides/SHORGB-AIP-3.0-Tutorial-EN.html#sho) · M16 |
| 2 | [Mixage mono](https://ccd1024.github.io/AIP-Scripts/guides/SHORGB-AIP-3.0-Tutorial-FR.html#mono) · IC 4706-4707 | [Mono mixing](https://ccd1024.github.io/AIP-Scripts/guides/SHORGB-AIP-3.0-Tutorial-EN.html#mono) · IC 4706-4707 |
| 3 | [Isoler les raies](https://ccd1024.github.io/AIP-Scripts/guides/SHORGB-AIP-3.0-Tutorial-FR.html#continuum) · IC 4706-4707 | [Isolate lines](https://ccd1024.github.io/AIP-Scripts/guides/SHORGB-AIP-3.0-Tutorial-EN.html#continuum) · IC 4706-4707 |
| 4 | [OSC double bande](https://ccd1024.github.io/AIP-Scripts/guides/SHORGB-AIP-3.0-Tutorial-FR.html#osc) · Nébuleuse Californie | [Dual-band OSC](https://ccd1024.github.io/AIP-Scripts/guides/SHORGB-AIP-3.0-Tutorial-EN.html#osc) · California Nebula |
| 5 | [Séparer RGB et émissions](https://ccd1024.github.io/AIP-Scripts/guides/SHORGB-AIP-3.0-Tutorial-FR.html#broadband) · Mesure des émissions | [Separate RGB and emission](https://ccd1024.github.io/AIP-Scripts/guides/SHORGB-AIP-3.0-Tutorial-EN.html#broadband) · Measure the line contribution |
| 6 | [LRGB & Émissions](https://ccd1024.github.io/AIP-Scripts/guides/SHORGB-AIP-3.0-Tutorial-FR.html#rgb-nb) · NGC 300 et réinjection des raies | [LRGB & Emissions](https://ccd1024.github.io/AIP-Scripts/guides/SHORGB-AIP-3.0-Tutorial-EN.html#rgb-nb) · NGC 300 and restoring emission lines |

## PIDoc

L’archive de documentation contient les quatre pages HTML autonomes, l’aide native compilée, les sources PIDoc et les illustrations. Gardez les quatre pages du dossier HTML ensemble. Pour reconstruire l’aide native, compilez deux fois les quatre sources du dossier `sources` dans un système PIDoc local complet.

The documentation archive includes the four self-contained HTML pages, compiled native help, PIDoc sources and illustrations. Keep the four files in HTML together. To rebuild native help, compile the four files in `sources` twice in a complete local PIDoc system.

## Français

Les six onglets partagent les **Images du projet**. Choisissez les originaux ou les copies à utiliser pour le rendu de chaque couche, puis cochez les onglets destinataires. Le script vérifie l’alignement sur les étoiles avant de copier l’astrométrie. Vous pouvez aussi débruiter plusieurs copies en une seule opération.

- Sur la [nébuleuse Californie](https://ccd1024.github.io/AIP-Scripts/guides/SHORGB-AIP-3.0-Tutorial-FR.html#osc), comparez les extractions du capteur et de Gaia, puis deux mélanges OIII avec Blink et une STF commune. Les filtres pris en charge sont Hα + OIII, SII + OIII et SII + Hβ.
- Pour une galaxie comme [NGC 300](https://ccd1024.github.io/AIP-Scripts/guides/SHORGB-AIP-3.0-Tutorial-FR.html#rgb-nb), associez une luminance L à votre RGB, même sans raies. Si vous avez séparé les émissions, transférez les coefficients mesurés dans **LRGB & Émissions** pour ajuster leur contribution.

### Installation dans PixInsight

1. Dans **Resources → Updates → Manage Repositories**, ajoutez `https://ccd1024.github.io/AIP-Scripts/` si cette adresse est absente.
2. Recherchez les mises à jour et installez SHORGB-AIP. Redémarrez PixInsight s’il le demande.
3. Ouvrez **Script → CCD1024 → SHORGB-AIP**, vérifiez la version **3.0**, choisissez **Français** et cliquez sur **?** pour consulter l’aide hors ligne.

Pour une installation manuelle, décompressez [l’archive signée](https://ccd1024.github.io/AIP-Scripts/manual/SHORGB-AIP-3.0-r1-manual-signed.zip) en entier. Ouvrez le fichier `SHORGB-AIP.js` dans **Script → Run Script File** ou ajoutez le dossier dans **Script → Feature Scripts → Add**. Une seule méthode d’installation suffit.

Les mesures Gaia/SP demandent une base spectrale locale et des originaux résolus avec étoiles. Les extensions et leurs modèles sont fournis séparément.

## English

The six tabs share **Project images**. Select the originals or processed copies for each layer, then tick the tabs that should receive them. The script checks stellar alignment before copying astrometry. You can also denoise a batch of copies.

- In the [California Nebula workshop](https://ccd1024.github.io/AIP-Scripts/guides/SHORGB-AIP-3.0-Tutorial-EN.html#osc), compare sensor and Gaia extractions, then blink two OIII mixes under the same display stretch. Supported filters include Hα + OIII, SII + OIII and SII + Hβ.
- For a galaxy such as [NGC 300](https://ccd1024.github.io/AIP-Scripts/guides/SHORGB-AIP-3.0-Tutorial-EN.html#rgb-nb), combine L with RGB, with or without emission lines. After separating the emissions you can transfer fitted coefficients to **LRGB & Emissions** and adjust how much signal you restore.

### Install with PixInsight Updates

1. Open **Resources → Updates → Manage Repositories**. Add `https://ccd1024.github.io/AIP-Scripts/` if the address is missing.
2. Check for updates and install SHORGB-AIP. Restart PixInsight if prompted.
3. Open **Script → CCD1024 → SHORGB-AIP**, check that the title shows **3.0**, choose **English** and click **?** for offline help.

For manual installation, extract the complete [signed ZIP](https://ccd1024.github.io/AIP-Scripts/manual/SHORGB-AIP-3.0-r1-manual-signed.zip). Keep the script, signature, icon, all four HTML pages and the `doc` folder together. Open `SHORGB-AIP.js` under **Script → Run Script File** or register the folder under **Script → Feature Scripts → Add**. Avoid duplicate registrations.

Gaia/SP measurements need a local spectral database and plate-solved originals with stars. Optional third-party processes and models are distributed separately.

PixInsight 1.9.4–1.9.6 · V8 · Testé sur macOS avec PixInsight 1.9.6 / Tested on macOS with PixInsight 1.9.6.
