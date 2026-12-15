# SHORGB-AIP 1.7 user guide

[English user guide](https://ccd1024.github.io/AIP-Scripts/guides/SHORGB-AIP-1.7-EN.html) · [Notice en français](https://ccd1024.github.io/AIP-Scripts/guides/SHORGB-AIP-1.7-FR.html)

Both illustrated guides cover all four tabs. The automatic update installs both guides in PixInsight. Select a language and click **?** to open the corresponding guide. For a manual installation, copy the included `doc/scripts/SHORGB_AIP` and `doc/scripts/SHORGB_AIP_FR` folders into PixInsight’s `doc/scripts` directory.

The quick reference below covers the SHORGB colour mixer.

## Install and assign sources

Add `https://ccd1024.github.io/AIP-Scripts/` under **Resources > Updates > Manage Repositories**, check for updates and restart if prompted. Open **Script > CCD1024 > SHORGB-AIP**. For manual installation, extract the signed 1.7 manual ZIP into a personal folder and add it under **Script > Feature Scripts > Add**. Keep the script, signature, icon and notices together. Philippe Bernhard signs the script as **CCD1024**.

Use aligned images of the same dimensions and processing stage. Open several files together or assign views already open in PixInsight. Assignment checks filter metadata first, then the filename and view identifier. Existing assignments are preserved. You can select, replace or remove a source individually. The six slots accept SII, Ha, OIII, R, G and B. A color image can supply its RGB channels. After editing a source image, click **Prepare / Refresh**.

## Mix with the matrix

Each of the three output channels has six source coefficients. Set them from 0 to 3.00 (300%) in steps of 0.01. Load a preset or use **Auto SHO** to set a starting mix. With only Ha and OIII assigned, use **Auto HOO** and adjust their proportions in synthetic green. Refine the coefficients while watching the DATA histogram.

| Matrix preset | Red output | Green output | Blue output |
| --- | --- | --- | --- |
| HαRGB | R + 0.30 × Ha | G | B |
| Hα–OIII–RGB | R + 0.30 × Ha | G + 0.25 × OIII | B + 0.25 × OIII |
| Direct HOO | Ha | OIII | OIII |

These three presets were introduced in 1.08. Their coefficients are editable.

## FORAXX palettes and personal presets

Choose **Data > Nonlinear** for already stretched layers. **FORAXX SHO** uses SII, Ha and OIII. **FORAXX HOO** uses Ha and OIII. Select the palette, then click **Load preset**. Adjust Ha yellow, warm hue, saturation, blue/cyan strength and the hue of cool regions. **Custom / Matrix** returns to the previous matrix. Save personal settings under a name to recall them with the current project’s sources.

## Preview and midtone gamma

Automatic preview updates run 0.10, 0.30 or 0.50 seconds after the last adjustment. In manual mode, click **Update** to apply current settings using the prepared source layers. Prepare the layers again after changing a source.

In nonlinear mode, midtone gamma affects the exported pixels. Link RGB for a common gamma or adjust the three channels independently. Independent gamma provides neutral protection. In linear mode, the STF controls screen brightness only.

## Histogram feet and RGB offsets

Enable protected histogram-foot alignment in the main options. Set the target between 0 and 0.50 in steps of 0.01. Each channel is shifted to bring its low-end signal to the target. Full-resolution minimum protection can raise the effective foot to preserve faint values.

In advanced settings, each output channel has one total offset and two sliders. The coarse slider ranges from −0.20 to +0.20 in steps of 0.001. The fine slider ranges from −0.01 to +0.01 in steps of 0.00001. The total spans −0.21 to +0.21 and accepts five decimal places. Press Enter to commit a typed value. Offsets are added after histogram-foot alignment.

## Display STF

For linear sources, set the STF target median between 0.05 and 0.50 in steps of 0.01. It controls the displayed brightness. At 0% RGB linking, the script computes independent statistics and a separate STF for each channel. At 100%, all three channels share the statistics and transformation. Intermediate values gradually link the channels. Low linking can change the apparent color balance when judging coefficients.

Select raw display to inspect the linear data. The script can attach the preview STF to the new image as a standard PixInsight ScreenTransferFunction. Turn it off to see the underlying linear pixels. Nonlinear sources use Direct display.

## Histogram and output

The DATA histogram shows output after normalization and before the display STF. Changing the count scale or horizontal zoom changes the graph only. The preview uses block-averaged pixels and a range measured at full resolution, so its histogram is an estimate. After creating the image, the script counts every output pixel for the final histogram.

The result is a new, full-resolution 32-bit floating-point RGB image. When needed, the script applies one shift and scale to all three channels to fit [0,1] without hard clipping. All processing reads from the original source images.

## Save settings

Drag the blue triangle onto the PixInsight workspace to create a process icon. Switching the interface between English and French preserves your settings. Earlier preferences and process icons can be loaded. Older STF levels map to their corresponding target medians.

## Credits and license

SHORGB-AIP 1.7 is distributed under GNU GPLv3. [License](../../COPYING) · [Third-party notices](../../THIRD-PARTY-NOTICES.txt)
