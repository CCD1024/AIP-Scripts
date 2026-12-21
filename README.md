# AIP-Scripts

**SHORGB-AIP 2.3** is Philippe Bernhard’s bilingual PixInsight script for combining narrowband, RGB and dual-band OSC images.

## SHORGB-AIP 2.3 guides and downloads

[Notice en français](https://ccd1024.github.io/AIP-Scripts/guides/SHORGB-AIP-2.3-FR.html) · [English user guide](https://ccd1024.github.io/AIP-Scripts/guides/SHORGB-AIP-2.3-EN.html)

Click **?** in any tab to open the offline guide in the selected language. Both installation packages include the interactive HTML guides and the native PixInsight documentation.

- [Install with PixInsight Updates](#install-with-pixinsight-updates) · [Signed catalogue](https://ccd1024.github.io/AIP-Scripts/updates.xri) · [Signed update package](https://ccd1024.github.io/AIP-Scripts/packages/SHORGB-AIP-2.3-signed.zip)
- [Manual installation ZIP](https://ccd1024.github.io/AIP-Scripts/manual/SHORGB-AIP-2.3-manual-signed.zip) · [Release history](CHANGELOG.md)

## Choose a tab

| Tab | What you can do |
| --- | --- |
| [SHORGB](https://ccd1024.github.io/AIP-Scripts/guides/SHORGB-AIP-2.3-EN.html#sho) | Combine up to six mono channels into a colour image. Start with Auto SHO or Auto HOO, edit the matrix or apply a FORAXX palette to stretched inputs. |
| [Mono mixing](https://ccd1024.github.io/AIP-Scripts/guides/SHORGB-AIP-2.3-EN.html#mono) | Build luminance from the available SII, Hα and OIII layers and adjust fine detail separately from large structures. |
| [Continuum subtraction](https://ccd1024.github.io/AIP-Scripts/guides/SHORGB-AIP-2.3-EN.html#continuum) | Remove a broadband reference from each narrowband image. Estimate *k* on stars, then process the originals or their starless copies. |
| [Dual-band OSC](https://ccd1024.github.io/AIP-Scripts/guides/SHORGB-AIP-2.3-EN.html#osc) | Extract Hα, SII and OIII from one or two dual-band exposures. Compare the sensor and Gaia methods and blend the OIII results. |
| [RGB continuum](https://ccd1024.github.io/AIP-Scripts/guides/SHORGB-AIP-2.3-EN.html#broadband) | Measure and remove emission lines already present in a linear RGB image before replacing them. |
| [RGB + NB](https://ccd1024.github.io/AIP-Scripts/guides/SHORGB-AIP-2.3-EN.html#rgb-nb) | Add selected emission lines to a linear or stretched RGB image. Choose a natural mix or adjust individual channel weights. |

## What's new in 2.3

- **Continuum subtraction** can now estimate *k* with Gaia/SP. Compare star selection, BP−RP colour correction and synthetic photometry against the classical fit for each line. Review the [IC 4706-4707 example](https://ccd1024.github.io/AIP-Scripts/guides/SHORGB-AIP-2.3-EN.html#results) to see how to read the report.
- **Dark halos** have separate radius and strength estimates for Hα, SII and OIII. Step through the affected stars and use Blink or the restored signal map to check each correction.
- **RGB continuum** estimates the line emission already present in an RGB image. Separate it from the broadband signal and adjust how much to remove or put back.
- **Dual-band OSC** adds controls for the sensor response and Gaia separation coefficients *Q*. Compare the results on starless copies while retaining the original stars for calibration. Continuum and OSC have independent **Auto**, **DR3/SP** and **DR4/SP** choices.
- **Previews** share histogram controls across all six tabs. Inspect a 1:1 region, compare two results and pause or stop long calculations. Starless generation supports MLStarExtraction, StarXTerminator and StarNet2 when installed.
- **Offline help** includes English and French HTML and PIDoc guides. The HTML editions include three interactive calculators and three worked exercises.

**Gaia is optional.** For [Gaia continuum measurements](https://ccd1024.github.io/AIP-Scripts/guides/SHORGB-AIP-2.3-EN.html#gaia), use aligned linear originals with stars and a plate solution on at least one layer in each line and reference set. Auto tries DR4/SP first and then DR3/SP. Classical photometry remains available without a local Gaia catalogue.

## Install with PixInsight Updates

1. Open **Resources > Updates > Manage Repositories**. If AIP-Scripts is already listed, keep the same address.
2. Add `https://ccd1024.github.io/AIP-Scripts/` if needed. Check for updates, install SHORGB-AIP and restart PixInsight if prompted.
3. Open **Script > CCD1024 > SHORGB-AIP**. Check that the title shows **2.3** and select English or Français.

The signed catalogue covers PixInsight 1.9.4 through 1.9.6 with V8. The signatures were verified in PixInsight 1.9.6 on macOS.

## Install manually

Extract the [signed manual ZIP](https://ccd1024.github.io/AIP-Scripts/manual/SHORGB-AIP-2.3-manual-signed.zip) into a personal folder. Keep `SHORGB-AIP.js`, `SHORGB-AIP.xsgn`, `AIP.svg`, both HTML guides and the complete `doc` folder together. Register the folder under **Script > Feature Scripts > Add**. If you already use PixInsight Updates, avoid registering a second copy.

The former SHOLuminance-AIP functions are available under **Mono mixing** and **Continuum subtraction**. The catalogue distributes one combined script.

## Author, credits and license

Philippe Bernhard signs the scripts and catalogue as Certified PixInsight Developer **CCD1024**. SHORGB-AIP 2.3 is distributed under GNU GPL version 3 (GPL-3.0-only).

The sensor-response method adapts profiles and OIII weighting from **Raúl Hussein’s DBXtract 1.7**. The Gaia method follows the stellar calibration workflow in **Lighthouse Suite’s NBExtractPI 1.3.0**, which credits **Franklin Marek / Seti Astro** for the design of NBExtract. The Q controls draw on **NBExtractPI 1.4.1** by Neven Krcmarek. **ContinuumTools** inspired the RGB continuum and star repair options. The preview adapts components of **Jacques Pouyaud’s Badassium238 1.2.3** under the MIT license. The natural Hα workflow draws on Jürgen Terpe’s **CombineHaToRGB**. The FORAXX palettes are credited to The Coldest Nights.

[GPLv3](COPYING) · [Third-party notices](THIRD-PARTY-NOTICES.txt) · [Change history](CHANGELOG.md)
