# AIP-Scripts

**SHORGB-AIP 2.0** is Philippe Bernhard’s bilingual PixInsight script for narrowband, RGB and dual-band OSC images. Its five tabs take you from extracting emission lines to blending them into a colour image.

## Guides and downloads

[English user guide](https://ccd1024.github.io/AIP-Scripts/guides/SHORGB-AIP-2.0-EN.html) · [Notice en français](https://ccd1024.github.io/AIP-Scripts/guides/SHORGB-AIP-2.0-FR.html)

- [Signed ZIP for manual installation](https://ccd1024.github.io/AIP-Scripts/manual/SHORGB-AIP-2.0-manual-signed.zip)
- [Signed PixInsight update package](https://ccd1024.github.io/AIP-Scripts/packages/SHORGB-AIP-2.0-signed.zip)
- [Update catalogue](https://ccd1024.github.io/AIP-Scripts/updates.xri) · [Release history](CHANGELOG.md)

## Choose a tab

| Tab | Use it to |
| --- | --- |
| SHORGB | Build a colour image from up to six mono channels. Start with Auto SHO or Auto HOO, edit the matrix, or apply a FORAXX palette to stretched inputs. |
| Mono mixing | Combine the available SII, Hα and OIII layers into a luminance image, with separate control over large structures and fine details. |
| Continuum subtraction | Estimate the scale factor on stars and subtract a broadband reference from each line. Work on originals or paired starless copies. |
| Dual-band OSC | Extract Hα, SII and OIII from one or two dual-band exposures. Compare sensor response and Gaia photometry, then adjust the OIII mix. |
| RGB + NB | Enhance an existing RGB image with one or more emission lines. Click **Use checked lines** to bring in corrections directly from Continuum subtraction. |

## What's new in 2.0

- **RGB + NB** adds emission lines to a linear or stretched RGB image. Use **Natural mix** for Hα and SII in red and OIII in green and blue, or **Custom mix** for independent control of nine channel weights.
- **Estimate all** in Natural mix sets the active sky curves and line strengths, balances Hα and SII, and estimates the green/blue split of OIII. Fine-tune the results or undo the estimate in one step.
- **Continuum subtraction** can measure stars across the full image. Variable *k* compares a constant, a plane and a quadratic surface for each line. Review the four photometry plots before creating the corrected layers.
- **Preview** a rectangle at native resolution in any tab. Use Blink to compare results. In RGB + NB, freeze the display STF, overlay the input and output histograms and inspect the contribution of each line.
- **Projects** save the settings and image references for all five tabs. Save your actual images separately.
- **Illustrated guides** in English and French are included in both downloads. Click **?** beside the language selector to read the guide offline.

## Install with PixInsight Updates

1. Open **Resources > Updates > Manage Repositories**. If AIP-Scripts is already listed, keep the same address.
2. Add `https://ccd1024.github.io/AIP-Scripts/` if needed. Check for updates, install SHORGB-AIP and restart PixInsight if prompted.
3. Choose **Script > CCD1024 > SHORGB-AIP**. Check that the title shows **2.0** and select English or Français.

The signed catalogue targets PixInsight 1.9.4 through 1.9.6 with V8. Tests used PixInsight 1.9.6 on macOS with simulated images.

## Install manually

Extract the [manual installation ZIP](https://ccd1024.github.io/AIP-Scripts/manual/SHORGB-AIP-2.0-manual-signed.zip) into a personal folder. Keep `SHORGB-AIP.js`, `SHORGB-AIP.xsgn`, `AIP.svg` and the complete `doc` folder together. Register the folder under **Script > Feature Scripts > Add**. The script opens the bundled guides directly. If you already use the repository edition, avoid registering a second copy.

The former SHOLuminance-AIP functions are available under **Mono mixing** and **Continuum subtraction**. The catalogue distributes one combined script.

## Author, credits and license

Philippe Bernhard signs the scripts and catalogue as Certified PixInsight Developer **CCD1024**. SHORGB-AIP 2.0 is distributed under GNU GPL version 3 (GPL-3.0-only).

The sensor-response method adapts profiles and OIII weighting from **Raúl Hussein’s DBXtract 1.7**. The Gaia method follows the stellar calibration workflow in **Lighthouse Suite’s NBExtractPI 1.3.0**, which credits **Franklin Marek / Seti Astro** for the design of NBExtract. The preview adapts components of **Jacques Pouyaud’s Badassium238 1.2.3** under the MIT license. The natural Hα workflow draws on Jürgen Terpe’s **CombineHaToRGB**. The FORAXX palettes are credited to The Coldest Nights.

[GPLv3](COPYING) · [Third-party notices](THIRD-PARTY-NOTICES.txt) · [Change history](CHANGELOG.md)
