# AIP-Scripts

**SHORGB-AIP 2.3.2** is Philippe Bernhard’s bilingual PixInsight script for combining narrowband, RGB and dual-band OSC images.

## Guides and downloads

[Notice en français](https://ccd1024.github.io/AIP-Scripts/guides/SHORGB-AIP-2.3.1-FR.html) · [English user guide](https://ccd1024.github.io/AIP-Scripts/guides/SHORGB-AIP-2.3.1-EN.html)

Both packages include the French and English HTML and PIDoc guides from version 2.3.1. Click **?** in any tab to open the offline guide in your selected language.

- [Install with PixInsight Updates](#install-with-pixinsight-updates) · [Signed catalogue](https://ccd1024.github.io/AIP-Scripts/updates.xri) · [Signed update package](https://ccd1024.github.io/AIP-Scripts/packages/SHORGB-AIP-2.3.2-signed.zip)
- [Manual installation ZIP](https://ccd1024.github.io/AIP-Scripts/manual/SHORGB-AIP-2.3.2-manual-signed.zip) · [Release history](CHANGELOG.md)

## Choose a tab

| Tab | What you can do |
| --- | --- |
| [SHORGB](https://ccd1024.github.io/AIP-Scripts/guides/SHORGB-AIP-2.3.1-EN.html#sho) | Combine up to six mono channels into a colour image. Start with Auto SHO or Auto HOO, edit the matrix or apply a FORAXX palette to stretched inputs. |
| [Mono mixing](https://ccd1024.github.io/AIP-Scripts/guides/SHORGB-AIP-2.3.1-EN.html#mono) | Build luminance from the available SII, Hα and OIII layers and adjust fine detail separately from large structures. |
| [Continuum subtraction](https://ccd1024.github.io/AIP-Scripts/guides/SHORGB-AIP-2.3.1-EN.html#continuum) | Remove a broadband reference from each narrowband image. Estimate *k* on stars, then process the originals or their starless copies. |
| [Dual-band OSC](https://ccd1024.github.io/AIP-Scripts/guides/SHORGB-AIP-2.3.1-EN.html#osc) | Extract Hα, SII and OIII from one or two dual-band exposures. Compare the sensor and Gaia methods and blend the OIII results. |
| [RGB continuum](https://ccd1024.github.io/AIP-Scripts/guides/SHORGB-AIP-2.3.1-EN.html#broadband) | Measure and remove emission lines already present in a linear RGB image before replacing them. |
| [RGB + NB](https://ccd1024.github.io/AIP-Scripts/guides/SHORGB-AIP-2.3.1-EN.html#rgb-nb) | Add selected emission lines to a linear or stretched RGB image. Choose a natural mix or adjust individual channel weights. |

## What's new in 2.3.2

Version 2.3.2 restores Philippe Bernhard’s name in the window title, on all six tabs and in the PixInsight script description. Image processing is unchanged.

## Continuum subtraction in 2.3.1

- **Stellar residuals.** A bright spot left in a starless continuum reference can create a dark hole in a subtracted line. Enable [Correct stellar residuals](https://ccd1024.github.io/AIP-Scripts/guides/SHORGB-AIP-2.3.1-EN.html#halos) separately for Hα, SII or OIII. The script checks the original for a star and estimates a radius for each residual. Adjust the strength and compare before and after at 1:1.
- **Correction map.** Inspect the affected pixels or create a full-resolution mask. The correction takes account of signal already restored by dark halo correction and leaves the photometric coefficient *k* unchanged.
- **Starless channels.** Use [All missing](https://ccd1024.github.io/AIP-Scripts/guides/SHORGB-AIP-2.3.1-EN.html#stars) to prepare every loaded channel without a starless copy, including green and blue when OIII is absent. Choose **Missing required** for just the channels needed by the selected lines.
- **Star size matching.** Fixed the error when matching stellar widths during continuum subtraction.
- **Help.** The updated French and English HTML and PIDoc guides explain how to distinguish a dark halo from a residual and check each correction.

**Gaia is optional.** For [Gaia continuum measurements](https://ccd1024.github.io/AIP-Scripts/guides/SHORGB-AIP-2.3.1-EN.html#gaia), use aligned linear originals with stars and a plate solution on at least one layer in each line and reference set. Auto tries DR4/SP first and then DR3/SP. Classical photometry remains available without a local Gaia catalogue.

## Install with PixInsight Updates

1. Open **Resources > Updates > Manage Repositories**. If AIP-Scripts is already listed, keep the same address.
2. Add `https://ccd1024.github.io/AIP-Scripts/` if needed. Check for updates, install SHORGB-AIP and restart PixInsight if prompted.
3. Open **Script > CCD1024 > SHORGB-AIP**. Check that the title shows **2.3.2** and select English or Français.

The signed catalogue covers PixInsight 1.9.4 through 1.9.6 with V8. The signatures were verified in PixInsight 1.9.6 on macOS.

## Install manually

Extract the [signed manual ZIP](https://ccd1024.github.io/AIP-Scripts/manual/SHORGB-AIP-2.3.2-manual-signed.zip) into a personal folder. Keep `SHORGB-AIP.js`, `SHORGB-AIP.xsgn`, `AIP.svg`, both HTML guides and the complete `doc` folder together. Register the folder under **Script > Feature Scripts > Add**. If you already use PixInsight Updates, avoid registering a second copy.

The former SHOLuminance-AIP functions are available under **Mono mixing** and **Continuum subtraction**. The catalogue distributes one combined script.

## Author, credits and license

Philippe Bernhard signs the scripts and catalogue as Certified PixInsight Developer **CCD1024**. SHORGB-AIP 2.3.2 is distributed under GNU GPL version 3 (GPL-3.0-only).

The sensor-response method adapts profiles and OIII weighting from **Raúl Hussein’s DBXtract 1.7**. The Gaia method follows the stellar calibration workflow in **Lighthouse Suite’s NBExtractPI 1.3.0**, which credits **Franklin Marek / Seti Astro** for the design of NBExtract. The Q controls draw on **NBExtractPI 1.4.1** by Neven Krcmarek. **ContinuumTools** inspired the RGB continuum and star repair options. The preview adapts components of **Jacques Pouyaud’s Badassium238 1.2.3** under the MIT license. The natural Hα workflow draws on Jürgen Terpe’s **CombineHaToRGB**. The FORAXX palettes are credited to The Coldest Nights.

[GPLv3](COPYING) · [Third-party notices](THIRD-PARTY-NOTICES.txt) · [Change history](CHANGELOG.md)
