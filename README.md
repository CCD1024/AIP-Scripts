# AIP-Scripts

**SHORGB-AIP 1.5** is Philippe Bernhard’s English/French PixInsight script for working with narrowband, RGB and dual-band OSC images. Open **Script > CCD1024 > SHORGB-AIP** and choose the tab for your data.

## Downloads and user guides

- [English user guide — illustrated PDF, 12 pages](docs/guides/SHORGB-AIP-1.5-EN.pdf)
- [Notice d’utilisation en français — PDF illustré, 12 pages](docs/guides/SHORGB-AIP-1.5-FR.pdf)
- [Signed manual installation ZIP](https://ccd1024.github.io/AIP-Scripts/manual/SHORGB-AIP-1.5-manual-signed.zip)
- [Signed PixInsight update package](https://ccd1024.github.io/AIP-Scripts/packages/SHORGB-AIP-1.5-signed.zip)

## Choose a tab

| Tab | Inputs and output |
| --- | --- |
| SHORGB | Mix up to six SII, Ha, OIII and RGB sources into a colour image. Use the 18-coefficient matrix, Auto SHO or the nonlinear FORAXX palettes. Linear previews have adjustable STF linking. |
| Mono mixing | Combine narrowband layers into luminance using Mean / Sum, Lighten, Screen, Power mean or Multiscale fusion. |
| Continuum subtraction | Correct each narrowband line with its own broadband reference and amount. Estimate the amount on stellar masters and inspect the original and corrected images before creating the layers. |
| Dual-band OSC | Extract Ha, SII and OIII from linear colour data with one or two dual-band filters. Compare sensor-response and Gaia estimates, blend green or blue into OIII and transfer the chosen outputs to a mixer. |

**Upgrading from SHOLuminance-AIP.** Monochrome mixing and continuum subtraction are now built into SHORGB-AIP. The update catalogue offers SHORGB-AIP 1.5 as a single package. Previously installed standalone copies may still appear in the Script menu.

## Install

1. Open **Resources > Updates > Manage Repositories**. If AIP-Scripts is new to your installation, add the address below.
2. Check for updates, install SHORGB-AIP and restart PixInsight if prompted.
3. Open **Script > CCD1024 > SHORGB-AIP**.

~~~
https://ccd1024.github.io/AIP-Scripts/
~~~

For manual installation, extract the signed manual ZIP into a personal folder. Keep the JavaScript, signature, icon and notices together, then add the folder under **Script > Feature Scripts > Add**. The update catalogue targets PixInsight 1.9.4 through 1.9.6 with V8. The 1.5 release was tested on macOS with PixInsight 1.9.6.

## Author, credits and license

Philippe Bernhard signs the scripts and catalogue as Certified PixInsight Developer **CCD1024**. SHORGB-AIP 1.5 as a whole is distributed under GNU GPL version 3 (GPL-3.0-only).

The sensor-response method adapts profiles and OIII weighting from **Raúl Hussein’s DBXtract 1.7**. The Gaia method follows the stellar calibration workflow in **Lighthouse Suite’s NBExtractPI 1.3.0**, which credits **Franklin Marek / Seti Astro** for the design of NBExtract. The preview adapts components of **Jacques Pouyaud’s Badassium238 1.2.3** under the MIT license. [GPLv3](COPYING) · [Third-party notices](THIRD-PARTY-NOTICES.txt) · [Change history](CHANGELOG.md)
