# AIP-Scripts change history

## SHORGB-AIP 3.2

- Le sélecteur commun répartit automatiquement les images. Il indique les couches actives, les images en réserve et les exceptions de chaque atelier. Tout vider retire les affectations sans fermer les vues.
- Les originaux, les copies déconvoluées et les deux types de starless sont associés par couche, luminance comprise. La reprise de projet distingue une vue indisponible des anciennes affectations.
- Retrait du continuum sépare Mesurer k + aperçu et Aperçu seul. Les poids vert et bleu de la référence OIII et le contrôle des creux ont été revus.
- PixInsight 1.9.6 build 1727 minimum. [Manuel et tutoriels](https://astro-photographie.fr/shorgb-aip.html).

- A shared selector assigns images automatically. It shows active layers, reserve images and workshop overrides. Clear all removes assignments and keeps image windows open.
- Originals, deconvolved copies and both starless variants are paired by layer, including luminance. Project recovery distinguishes unavailable views from stale assignments.
- Continuum subtraction separates Measure k + preview from Preview only. OIII green and blue reference weights and dark dip controls have been revised.
- Requires PixInsight 1.9.6 build 1727 or later. [Manual and tutorials](https://astro-photographie.fr/en/shorgb-aip.html).

## SHORGB-AIP 3.1

- Les six ateliers distinguent les données de calcul des images de rendu. Le sélecteur indique la portée de chaque choix.
- Isoler les raies compare jusqu’à trois méthodes avec une STF commune, un Blink, des cartes d’écarts et un diagnostic de la référence rouge.
- OSC double bande identifie le profil retenu, propose plusieurs interprétations de la QE et compare les solutions OIII avec estimation du Q maximal.
- PixInsight 1.9.6 build 1727 minimum. [Manuel et tutoriels](https://astro-photographie.fr/shorgb-aip.html).

- The six workshops distinguish calculation inputs from render views and show which assignments are local.
- Isolate lines compares up to three methods with a common STF, Blink, difference maps and a red reference check.
- Dual-band OSC identifies the selected profile, offers explicit QE handling and compares OIII solutions with a maximum Q estimate.
- Requires PixInsight 1.9.6 build 1727 or later. [Manual and tutorials](https://astro-photographie.fr/en/shorgb-aip.html).

## SHORGB-AIP 3.0.1 — December 30, 2026

- Meilleure prise en charge des anciens projets OSC et contrôle des sources à la réouverture.
- Intégration des courbes SPCC avec Gaia, comparaison des mixages OIII et vérification de la restitution du RGB.
- Guide rapide bilingue hors ligne dans **?**. [Manuel et tutoriels](https://astro-photographie.fr/shorgb-aip.html).

- Improved compatibility with older OSC projects and source checks when reopening a project.
- Gaia integration with SPCC curves, OIII mix comparisons and RGB recovery checks.
- Offline quick start in both languages under **?**. [Manual and tutorials](https://astro-photographie.fr/en/shorgb-aip.html).

## SHORGB-AIP 3.0 — December 28, 2026

**Révision du paquet 3.0 (r1).** Si PixInsight affiche « Permission denied » après la première installation de la 3.0, recherchez les mises à jour et installez le paquet corrigé. Les fichiers installés sont désormais lisibles par les utilisateurs du Mac. Le script, les calculs et les signatures des deux scripts sont inchangés.

**Package revision 1.** If the first 3.0 installation reports “Permission denied”, check for updates and install the corrected package. The installer now preserves read access for all users. Both scripts and their signatures are unchanged.

The six tabs share a project image selector. Choose a render version for each source and tick the destination tabs. Shared astrometry checks star positions before copying a WCS. Noise reduction can process copies in batches.

Dual-band OSC supports Hα + OIII, SII + OIII and SII + Hβ. Compare sensor and Gaia methods, mix OIII and blink two blends under one display stretch. Separate RGB and emission can transfer fitted amounts to LRGB & Emissions. Combine RGB with L and optional emission lines, or build a colour mix without L.

Gaia/SP needs a local spectral database and solved star-bearing data. Third-party processes and models are optional and distributed separately.

[Manuel FR](https://ccd1024.github.io/AIP-Scripts/guides/SHORGB-AIP-3.0-FR.html) · [Manual EN](https://ccd1024.github.io/AIP-Scripts/guides/SHORGB-AIP-3.0-EN.html) · [Tutoriel FR](https://ccd1024.github.io/AIP-Scripts/guides/SHORGB-AIP-3.0-Tutorial-FR.html) · [Tutorial EN](https://ccd1024.github.io/AIP-Scripts/guides/SHORGB-AIP-3.0-Tutorial-EN.html) · [Signed manual ZIP](https://ccd1024.github.io/AIP-Scripts/manual/SHORGB-AIP-3.0-r1-manual-signed.zip) · [Offline documentation](https://ccd1024.github.io/AIP-Scripts/guides/SHORGB-AIP-3.0-r1-Documentation.zip)

## SHORGB-AIP 2.3.2 — December 21, 2026

Version 2.3.2 restores Philippe Bernhard’s name in the window title, on all six tabs and in the PixInsight script description. Image processing is unchanged.

The installer and manual ZIP retain the 2.3.1 guides in HTML and PIDoc. [Notice en français](https://ccd1024.github.io/AIP-Scripts/guides/SHORGB-AIP-2.3.1-FR.html) · [English user guide](https://ccd1024.github.io/AIP-Scripts/guides/SHORGB-AIP-2.3.1-EN.html) · [Signed manual ZIP](https://ccd1024.github.io/AIP-Scripts/manual/SHORGB-AIP-2.3.2-manual-signed.zip)

## SHORGB-AIP 2.3.1 — December 21, 2026

- **Stellar residuals.** A bright spot left in a starless continuum reference can create a dark hole in a subtracted line. Enable [Correct stellar residuals](https://ccd1024.github.io/AIP-Scripts/guides/SHORGB-AIP-2.3.1-EN.html#halos) separately for Hα, SII or OIII. The script checks the original for a star and estimates a radius for each residual. Adjust the strength and compare before and after at 1:1.
- **Correction map.** Inspect the affected pixels or create a full-resolution mask. The correction takes account of signal already restored by dark halo correction and leaves the photometric coefficient *k* unchanged.
- **Starless channels.** Use [All missing](https://ccd1024.github.io/AIP-Scripts/guides/SHORGB-AIP-2.3.1-EN.html#stars) to prepare every loaded channel without a starless copy, including green and blue when OIII is absent. Choose **Missing required** for just the channels needed by the selected lines.
- **Star size matching.** Fixed the error when matching stellar widths during continuum subtraction.
- **Help.** The updated French and English HTML and PIDoc guides explain how to distinguish a dark halo from a residual and check each correction.

[Notice en français](https://ccd1024.github.io/AIP-Scripts/guides/SHORGB-AIP-2.3.1-FR.html) · [English user guide](https://ccd1024.github.io/AIP-Scripts/guides/SHORGB-AIP-2.3.1-EN.html) · [Signed manual ZIP](https://ccd1024.github.io/AIP-Scripts/manual/SHORGB-AIP-2.3.1-manual-signed.zip)

## SHORGB-AIP 2.3 — December 21, 2026

- **Continuum subtraction** can now estimate *k* with Gaia/SP. Compare star selection, BP−RP colour correction and synthetic photometry against the classical fit for each line. Review the [IC 4706-4707 example](https://ccd1024.github.io/AIP-Scripts/guides/SHORGB-AIP-2.3-EN.html#results) to see how to read the report.
- **Dark halos** have separate radius and strength estimates for Hα, SII and OIII. Step through the affected stars and use Blink or the restored signal map to check each correction.
- **RGB continuum** estimates the line emission already present in an RGB image. Separate it from the broadband signal and adjust how much to remove or put back.
- **Dual-band OSC** adds controls for the sensor response and Gaia separation coefficients *Q*. Compare the results on starless copies while retaining the original stars for calibration. Continuum and OSC have independent **Auto**, **DR3/SP** and **DR4/SP** choices.
- **Previews** share histogram controls across all six tabs. Inspect a 1:1 region, compare two results and pause or stop long calculations. Starless generation supports MLStarExtraction, StarXTerminator and StarNet2 when installed.
- **Offline help** includes English and French HTML and PIDoc guides. The HTML editions include three interactive calculators and three worked exercises.

[Notice en français](https://ccd1024.github.io/AIP-Scripts/guides/SHORGB-AIP-2.3-FR.html) · [English user guide](https://ccd1024.github.io/AIP-Scripts/guides/SHORGB-AIP-2.3-EN.html)

## SHORGB-AIP 2.0 — December 20, 2026

- **RGB + NB** adds emission lines to a linear or stretched RGB image. Use **Natural mix** for Hα and SII in red and OIII in green and blue, or **Custom mix** for independent control of nine channel weights.
- **Estimate all** in Natural mix sets the active sky curves and line strengths, balances Hα and SII, and estimates the green/blue split of OIII. Fine-tune the results or undo the estimate in one step.
- **Continuum subtraction** can measure stars across the full image. Variable *k* compares a constant, a plane and a quadratic surface for each line. Review the four photometry plots before creating the corrected layers.
- **Preview** a rectangle at native resolution in any tab. Use Blink to compare results. In RGB + NB, freeze the display STF, overlay the input and output histograms and inspect the contribution of each line.
- **Projects** save the settings and image references for all five tabs. Save your actual images separately.
- **Illustrated guides** in English and French are included in both downloads. Click **?** beside the language selector to read the guide offline.

[English user guide](https://ccd1024.github.io/AIP-Scripts/guides/SHORGB-AIP-2.0-EN.html) · [Notice en français](https://ccd1024.github.io/AIP-Scripts/guides/SHORGB-AIP-2.0-FR.html)

## SHORGB-AIP 1.7 — December 15, 2026

- **SHORGB** adapts presets to the assigned images. With Ha and OIII, use **Auto HOO** and adjust how much each line contributes to synthetic green.
- **Mono mixing** uses the available layers and disables controls for missing sources.
- **Continuum subtraction** estimates coefficients on stars and shows the photometric results for each line. Process the originals or use paired starless layers. You can generate the starless layers in the script.
- **Dual-band OSC** lets you balance the OIII signal from two filters and mix sensor response (QE), Gaia and a green, blue or averaged channel. You can estimate the weights and then adjust them by hand.
- **Help** opens the included English or French PIDoc guide from any tab. Select the language and click **?**.

## SHORGB-AIP 1.5.2 — December 13, 2026

- Dual-band OSC uses Gaia DR4/SP when configured, with DR3/SP support for earlier installations. Calibration uses the original images with stars.
- Generate starless copies with an installed StarXTerminator or StarNet2 process, import a process icon and choose the preview and output sources independently.
- Individual OIII outputs use filtreOH for Ha + OIII and filtreOS for SII + OIII. Output views stay open for manual selection in either mixer. The transfer controls have been removed.
- Continuum subtraction recognises individual red, green and blue references and uses the native star detector on PixInsight 1.9.6.
- Updated the English and French illustrated user guides with both star-removal dialogs and a worked HOO example.

## SHORGB-AIP 1.5 — December 12, 2026

- Combined SHORGB, Mono mixing, Continuum subtraction and Dual-band OSC in one signed script. The standalone SHOLuminance-AIP package is retired from the active catalogue.
- Added per-line continuum estimation, starless workflows, OSC method comparison, independent display STFs, OIII channel blending and transfer to either mixer.
- Published full illustrated English and French guides. SHORGB-AIP 1.5 is licensed as a whole under GPL-3.0-only, with upstream notices included.

## SHORGB-AIP 1.16 — December 2, 2026

- Restored legacy per-channel offsets, shared offsets and saved histogram-foot targets when loading preferences, process icons and personal presets.
- Fixed matrix controls overlapping the preview in nonlinear FORAXX SHO and HOO, including when resizing the window.

## SHORGB-AIP 1.15 and SHOLuminance-AIP 1.02 — November 28, 2026

- SHORGB-AIP added FORAXX SHO and HOO palettes with adjustable colors, named personal presets and nonlinear midtone gamma with neutral protection.
- Automatic preview updates can run after 0.10, 0.30 or 0.50 seconds. In manual mode, **Update** reuses the prepared source layers.
- SHOLuminance-AIP added Multiscale fusion with separate weights for fine detail and large structures. The transition ranges from 2 to 64 pixels and defaults to 16.
- The updater and manual variants were signed separately. The shared catalog was signed after the archives were built.

## SHORGB-AIP 1.08 — November 27, 2026

- HαRGB keeps each RGB input channel at 100% and adds 30% Ha to red.
- Hα–OIII–RGB also adds 25% OIII to green and blue.
- Direct HOO assigns 100% Ha to red and 100% OIII to both green and blue.
- Each preset provides starting coefficients that users can edit in the matrix.

## SHOLuminance-AIP 1.01 — November 27, 2026

- Added weighted Power mean with an exponent from 1.0 to 8.0 in steps of 0.1. At 1.0 it gives the weighted mean. At the default 2.0 it gives the weighted root mean square.
- The mode stores its own weights. The exponent applies to the preview, final histogram and full-resolution output.
- Verified in PixInsight 1.9.6 on macOS. CCD1024 signed the updater and manual variants separately.

## SHORGB-AIP 1.07 and SHOLuminance-AIP 1.00 — November 12, 2026

- Released the tested versions under the CCD1024 Certified PixInsight Developer identity. The manual variants received separate signatures. The catalog was signed after packaging.
- Added multi-file loading, automatic assignment by filter, filename or view ID, reuse of open images, per-source removal and replacement, and dimension checks. SHOLuminance accepts monochrome sources.
- Added display STF with an adjustable target median. Linear output can carry this display setting while preserving its pixel data. Nonlinear data uses Direct display. SHORGB supports progressive RGB linking, and SHOLuminance uses a monochrome STF.
- SHORGB moved protected histogram-foot alignment to the main options with a 0.01 step. Each output channel gained a total offset with coarse and fine controls. The fine range is ±0.01 in steps of 0.00001.
- SHOLuminance retained the Mean / Sum, Lighten and Screen calculations. The preview uses the full-resolution blend range when required and caches ranges and statistics. DATA histograms are measured before the STF.
- Existing preferences and process-icon settings were retained. Older STF levels migrate to target medians. Both scripts keep the CCD1024 menu, icons and MIT notices.
- Syntax, source assignment, migration, precision, native STF and output consistency were checked in PixInsight 1.9.6 on macOS.

## Signed release — November 10, 2026

- Philippe Bernhard signed SHORGB-AIP 1.03 and SHOLuminance-AIP 0.6.2 under his Certified PixInsight Developer identity, CCD1024. Manual installation variants received their own signatures.
- New archives with a signed suffix and new checksums replaced the previous catalog entries. The catalog was signed last.
- Older unsigned archives, including SHORGB-AIP 1.02, were removed. The release retained the existing calculations and settings.

## SHORGB-AIP 1.03 — November 7, 2026

- Coefficients use two decimal places from 0 to 3.00. Sliders and −/+ buttons move in steps of 0.01. Loading earlier values rounds them to the nearest hundredth for consistency with the display.
- The preview updates during slider drags. Multiple update requests are combined and nested renders prevented.
- Output and histogram calculations follow 1.02. Fine offsets retain their 0.0001 step. Preferences, process instances, the CCD1024 menu and the AIP icon were preserved.
- Based on 1.03-test2, validated by Philippe Bernhard. French and English controls, updates during slider drags and agreement between preview, output and histogram were checked in PixInsight 1.9.6 on macOS.

## SHORGB-AIP 1.02 and SHOLuminance-AIP 0.6.2 — November 7, 2026

- Both scripts and packages explicitly credit the code reused from Badassium238 1.2.3 (PreviewBox, findView, validId and errText) and include the copyright and full MIT license.
- SHOLuminance installs its icon in `rsc/icons/script/SHOLuminance_AIP` and documentation and third-party notices in `doc/scripts/SHOLuminance-AIP`.
- Updated the certification wording to refer to the developer’s identity. The application was pending at the time.
- Aligned the user guides with the manual archives and documented installation in a personal folder.
- Kept one active entry per script in `updates.xri` and removed older archives from the update site. Calculations and preference identifiers were preserved.

## SHOLuminance-AIP 0.6.1 — October 31, 2026

- First SHOLuminance-AIP distribution through the shared PixInsight update repository, under **Script > CCD1024 > SHOLuminance-AIP**, with the AIP.svg icon supplied by Philippe Bernhard.
- Added weighted Mean, Lighten and Screen, a monochrome preview and full-resolution output.
- Source histogram feet can share one target or use independent targets. Selecting the separate-foot checkbox activates those targets.
- Individual and overlaid histograms show SII in red, Ha in green and OIII in blue, with optional final luminance in white.
- Preserved settings from the 0.x releases. Verified in PixInsight 1.9.6 on macOS.

## SHORGB-AIP 1.01 — October 31, 2026

- Moved the script to **Script > CCD1024 > SHORGB-AIP**.
- Added the AIP icon supplied by Philippe Bernhard and installed it with the script resources.
- Preserved the mixing calculation and saved settings.

## SHORGB-AIP 1.00 — October 31, 2026

The first 1.00 release was based on version 0.2.28.

- Added −/+ buttons for the 18 coefficients in steps of 0.001.
- The preview and histogram use the same common normalization as the output.
- The final image histogram counts all output pixels.
- Settings from the 0.2.x releases are retained.
