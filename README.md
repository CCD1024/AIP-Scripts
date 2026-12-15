# AIP-Scripts

**SHORGB-AIP 1.7** is Philippe Bernhard’s English/French PixInsight script for working with narrowband, RGB and dual-band OSC images. Open **Script > CCD1024 > SHORGB-AIP** and choose the tab for your data.

## User guides and downloads

[English user guide](https://ccd1024.github.io/AIP-Scripts/guides/SHORGB-AIP-1.7-EN.html) · [Notice en français](https://ccd1024.github.io/AIP-Scripts/guides/SHORGB-AIP-1.7-FR.html)

- [Signed manual installation ZIP](https://ccd1024.github.io/AIP-Scripts/manual/SHORGB-AIP-1.7-manual-signed.zip)
- [Signed PixInsight update package](https://ccd1024.github.io/AIP-Scripts/packages/SHORGB-AIP-1.7-signed.zip)

## What changed in 1.7

- **SHORGB** adapts presets to the assigned images. With Ha and OIII, use **Auto HOO** and adjust how much each line contributes to synthetic green.
- **Mono mixing** uses the available layers and disables controls for missing sources.
- **Continuum subtraction** estimates coefficients on stars and shows the photometric results for each line. Process the originals or use paired starless layers. You can generate the starless layers in the script.
- **Dual-band OSC** lets you balance the OIII signal from two filters and mix sensor response (QE), Gaia and a green, blue or averaged channel. You can estimate the weights and then adjust them by hand.
- **Help** opens the included English or French PIDoc guide from any tab. Select the language and click **?**.

## Choose a tab

| Tab | Inputs and output |
| --- | --- |
| SHORGB | Mix up to six SII, Ha, OIII and RGB sources into a colour image. Use the 18-coefficient matrix, Auto SHO, Auto HOO or the nonlinear FORAXX palettes. Linear previews have adjustable STF linking. |
| Mono mixing | Combine narrowband layers into luminance using Mean / Sum, Lighten, Screen, Power mean or Multiscale fusion. |
| Continuum subtraction | Correct each narrowband line with its own broadband reference and amount. Estimate the amount on stellar masters and inspect the original and corrected images before creating the layers. |
| Dual-band OSC | Extract Ha, SII and OIII from linear colour data with one or two dual-band filters. Compare sensor-response and Gaia estimates, adjust the final OIII mix and select the resulting views manually in either mixer. |

**Upgrading from SHOLuminance-AIP.** Monochrome mixing and continuum subtraction are now built into SHORGB-AIP. The update catalogue offers SHORGB-AIP 1.7 as a single package. Previously installed standalone copies may still appear in the Script menu.

## Install

1. Open **Resources > Updates > Manage Repositories**. If AIP-Scripts is new to your installation, add the address below.
2. Check for updates, install SHORGB-AIP and restart PixInsight if prompted.
3. Open **Script > CCD1024 > SHORGB-AIP**.

~~~
https://ccd1024.github.io/AIP-Scripts/
~~~

The update installs the script and both illustrated PIDoc guides. The catalogue covers PixInsight 1.9.4 through 1.9.6 with V8.

For manual installation, extract the signed manual ZIP into a personal folder. Keep the script, signature, icon and notices together, then register the folder under **Script > Feature Scripts > Add**. To enable **?**, copy both `SHORGB_AIP` and `SHORGB_AIP_FR` from the included `doc/scripts` directory to PixInsight’s `doc/scripts` directory, including their images.

## Author, credits and license

Philippe Bernhard signs the scripts and catalogue as Certified PixInsight Developer **CCD1024**. SHORGB-AIP 1.7 as a whole is distributed under GNU GPL version 3 (GPL-3.0-only).

The sensor-response method adapts profiles and OIII weighting from **Raúl Hussein’s DBXtract 1.7**. The Gaia method follows the stellar calibration workflow in **Lighthouse Suite’s NBExtractPI 1.3.0**, which credits **Franklin Marek / Seti Astro** for the design of NBExtract. The preview adapts components of **Jacques Pouyaud’s Badassium238 1.2.3** under the MIT license. [GPLv3](COPYING) · [Third-party notices](THIRD-PARTY-NOTICES.txt) · [Change history](CHANGELOG.md)
