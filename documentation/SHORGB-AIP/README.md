# SHORGB-AIP 2.3.2 user guide

[Notice en français](https://ccd1024.github.io/AIP-Scripts/guides/SHORGB-AIP-2.3.1-FR.html) · [English user guide](https://ccd1024.github.io/AIP-Scripts/guides/SHORGB-AIP-2.3.1-EN.html)

SHORGB-AIP 2.3.2 uses the 2.3.1 guides. The 26 chapters cover all six tabs. Press **/** to search the HTML guide or click an illustration to enlarge it. Inside PixInsight, **?** opens the offline guide in the selected language.

## Install

1. Open **Resources > Updates > Manage Repositories**. If AIP-Scripts is already listed, keep the same address.
2. Add `https://ccd1024.github.io/AIP-Scripts/` if needed. Check for updates, install SHORGB-AIP and restart PixInsight if prompted.
3. Open **Script > CCD1024 > SHORGB-AIP**. Check that the title shows **2.3.2** and select English or Français.

The signed catalogue covers PixInsight 1.9.4 through 1.9.6 with V8. The signatures were verified in PixInsight 1.9.6 on macOS.

Extract the [signed manual ZIP](https://ccd1024.github.io/AIP-Scripts/manual/SHORGB-AIP-2.3.2-manual-signed.zip) into a personal folder. Keep `SHORGB-AIP.js`, `SHORGB-AIP.xsgn`, `AIP.svg`, both HTML guides and the complete `doc` folder together. Register the folder under **Script > Feature Scripts > Add**. If you already use PixInsight Updates, avoid registering a second copy.

## Continuum subtraction with Gaia/SP

1. Load registered linear originals with stars. Choose R for Hα and SII, and G, B or a combination of G and B for OIII.
2. For Gaia measurements, make sure at least one layer in each line and reference set is plate solved. Enable Gaia/SP in step 3. **Auto** tries DR4/SP and then DR3/SP. Select a specific release if you want to use only that catalogue.
3. Run **Estimate all** and [read the validation results](https://ccd1024.github.io/AIP-Scripts/guides/SHORGB-AIP-2.3.1-EN.html#results). **Diagnostics only** retains the classical estimate. **Auto per line** compares the candidates on the same validation stars.
4. Choose whether to subtract on originals or starless copies. Inspect dark rings at 1:1 and [check the restored signal](https://ccd1024.github.io/AIP-Scripts/guides/SHORGB-AIP-2.3.1-EN.html#halos) before creating the full-resolution layers.

For a linear RGB image, [RGB continuum](https://ccd1024.github.io/AIP-Scripts/guides/SHORGB-AIP-2.3.1-EN.html#broadband) measures how much emission is already in the broadband channels. Its coefficients are separate from the stellar *k* values.

## Check starless subtraction at 1:1

1. Keep the aligned originals for photometry. [Generate starless copies](https://ccd1024.github.io/AIP-Scripts/guides/SHORGB-AIP-2.3.1-EN.html#stars) or associate existing monochrome copies. Hα and SII share the red reference. Select **All missing** to include green and blue even without OIII.
2. Select **On starless images**. If a compact bright spot in the starless reference coincides with a dark hole in the corrected line, enable **Correct stellar residuals** for that line. The script checks the original star and estimates the radius automatically.
3. [Compare the two views](https://ccd1024.github.io/AIP-Scripts/guides/SHORGB-AIP-2.3.1-EN.html#halos) with a shared STF. Inspect the map of corrected pixels and nearby filaments. Lower the strength if the centre looks too bright. **Create mask** exports the full field even when the preview shows only a small region.

## Quick start with RGB + NB

1. Load a registered RGB image and choose **Linear** or **Stretched** according to the actual pixel data. A display STF leaves a linear image linear.
2. Add the available lines. For a linear base, use linear inputs. To use the work from **Continuum subtraction**, click **Use checked lines**.
3. Select **Natural mix** and click **Estimate all**. For a local estimate, prepare the preview, draw a rectangle and select **1:1 region** first.
4. Adjust red, OIII and global strength. Use **Freeze STF** on linear data, compare with Blink and check the histogram before and after injection.
5. Click **Create blended RGB**. The script creates the full image even when a diagnostic map or a region is visible.

## Quick reference for the SHORGB matrix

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

SHORGB-AIP 2.3.2 is distributed under GNU GPLv3. [License](../../COPYING) · [Third-party notices](../../THIRD-PARTY-NOTICES.txt)
