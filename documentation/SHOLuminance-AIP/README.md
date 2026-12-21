# SHOLuminance-AIP 1.02 user guide

**Archived guide for standalone version 1.02.** For the current Mono mixing and Continuum subtraction tabs, use the [SHORGB-AIP 2.3.1 guides](../SHORGB-AIP/README.md).

Philippe Bernhard · PixInsight 1.9.4 or later with V8 · Tested with synthetic images in PixInsight 1.9.6 on macOS

Illustrated PDF guide with a screenshot of the interface: [English](../../docs/guides/SHOLuminance-AIP-1.02-EN.pdf) · [Français](../../docs/guides/SHOLuminance-AIP-1.02-FR.pdf)

## Install and make a first image

1. Add `https://ccd1024.github.io/AIP-Scripts/` under **Resources > Updates > Manage Repositories**. Check for updates, install SHOLuminance-AIP and restart if prompted.
2. Open **Script > CCD1024 > SHOLuminance-AIP**. Use **Open files** for files on disk or assign views already open in PixInsight. Use aligned monochrome SII, Ha and OIII sources of equal dimensions and at the same processing stage.
3. Choose the combination and processing stage, then click **Prepare / refresh**.
4. Adjust the weights. To align source backgrounds, enable a common foot target in the main panel or select **Advanced settings > Use separate foot targets**. Inspect the preview and DATA histograms.
5. Click **Create luminance** to create a full-resolution monochrome image.

The updater installs code in `src/scripts/CCD1024/SHOLuminance-AIP`, the icon in `rsc/icons/script/SHOLuminance_AIP` and documentation in `doc/scripts/SHOLuminance-AIP`. Philippe Bernhard signs the script under his certified developer ID **CCD1024**. For manual installation, extract the [signed ZIP](https://ccd1024.github.io/AIP-Scripts/manual/SHOLuminance-AIP-1.02-manual-signed.zip) into a personal folder. Keep the script, signature and AIP.svg together, then add the folder under **Script > Feature Scripts > Add**. To run it directly, select the JavaScript file under **Script > Execute Script File**.

## Source assignment

The script uses filter metadata first, followed by the filename and view identifier. It preserves current assignments, reuses files already open and reports ambiguous or incompatible images. You can choose, replace or remove each source individually. A missing source is allowed when its weight is zero in the selected blend. At least one source must contribute. For Multiscale fusion, each weight set needs a positive contribution.

Click **Prepare / refresh** after modifying a source. The script measures the full-resolution range when the combination requires it, then caches it. Changing the STF or histogram reuses the prepared data. When exporting with foot alignment enabled, the script rereads the sources to measure their current corrections.

## Align the source histogram feet

A foot target sets the low end of a source histogram before weighting. For each active source, the script estimates the foot at the 0.1st percentile of the reduced image, then shifts the source to the requested target. The original source windows are preserved.

| Setting | Effect |
| --- | --- |
| **Use a common foot target** | Shift each active source by its own offset to reach one shared target. |
| **Use separate foot targets** | Set independent SII, Ha and OIII targets in Advanced settings. This option takes priority and disables the common-foot control while selected. |
| **Copy common foot to all three sources** | Start all three independent targets at the current common value, then fine-tune them. |
| Both options cleared | Apply the mix with no foot correction. The script remembers the values. |

All four targets default to 0.0050 and range from 0.0000 to 0.5000. The sliders and −/+ buttons move in steps of 0.0001. Press Enter after typing a value. As an example, estimated SII, Ha and OIII feet of 0.0200, 0.0800 and 0.0500 need offsets of −0.0150, −0.0750 and −0.0450 to reach 0.0050 when minimum protection is unnecessary. To give each source a different starting level, try targets of 0.0100, 0.0200 and 0.0300 respectively.

The script measures minima at full resolution. With alignment enabled, it protects at least 0.0001 before any common Screen rescaling, even if the requested target is zero. In common mode, protection raises all targets together. In separate mode, it raises only the target that needs it. The status bar shows effective SII, Ha and OIII feet. After export, the console reports each target, effective foot, shift and any minimum protection applied.

Separate targets stay active when you collapse Advanced settings. Clearing the separate-target option restores the previous common-foot checkbox state. Older preferences and process icons initialize new separate targets from their saved common foot when needed. Settings survive mode or language changes.

## Combinations and weights

Below, S, H and O represent the SII, Ha and OIII samples after any source-foot correction. Weights, gains and opacities in the formulas are fractions. Each mode remembers its own settings. Select a preset and click **Apply** to load it.

| Mode | Controls | Luminance calculation |
| --- | --- | --- |
| **Mean / Sum** | Weights from 0–300% | With normalization, L = (wS × S + wH × H + wO × O) / (wS + wH + wO). With normalization off, use the numerator alone. |
| **Lighten / Maximum** | Independent gains from 0–300% | L = max(gS × S, gH × H, gO × O). Each gain acts directly on its source. |
| **Screen** | Independent opacities from 0–100% | L = 1 − (1 − aS × S)(1 − aH × H)(1 − aO × O). Three 100% opacities give the standard three-source Screen blend. |
| **Power mean** | Relative weights from 0–300%, exponent p from 1.0–8.0 in steps of 0.1 | L = [(wS × S^p + wH × H^p + wO × O^p) / (wS + wH + wO)]^(1/p). At p = 1 this is the weighted mean. At p = 2 (default) it is the weighted root mean square. |
| **Multiscale fusion** | Independent sets of SII, Ha and OIII weights from 0–300% for fine detail and large structures | Each set is normalized by its sum. The fine-detail blend receives a smoothed correction equal to the difference between the large-structure and fine-detail blends. Identical proportions in both sets give the weighted mean. |

**Power mean.** Higher exponents give brighter values more influence. A zero weight excludes the source. When p exceeds 1 and an active source contains negative samples, enable foot alignment to shift the samples into a usable range. Process icons and preferences retain the exponent and weights.

**Multiscale fusion.** Select **Fine detail** or **Large structures** and adjust SII, Ha and OIII for that set. A zero in one set leaves the source available in the other. Transition choices are 2, 4, 8, 16, 32 and 64 original-image pixels, with 16 as the default. This is the approximate smoothing standard deviation. Increasing it extends the influence of fine-detail weights to larger structures. Try Ha alone for fine detail and OIII alone for large structures. Compare 8, 16 and 32 pixels, then inspect the full-resolution image at 100%.

**Screen.** Without alignment, active sources must fall in [0,1]. The script reports out-of-range values. With alignment enabled, the script shifts the sources to their protected feet first. If any aligned source exceeds 1, all active sources receive one common scale factor before opacities and blending. This preserves highlights and the relative foot targets. Each effective foot becomes its protected target multiplied by the common factor.

## Read the histograms

The **Show** selector offers final luminance, Ha, OIII, SII, the three sources overlaid, or the three sources plus final luminance. SII is red, Ha green, OIII blue and the final blend white. The preview continues to show final luminance as you change the selected histogram. Preferences and process icons remember the selection. Older settings default to final luminance.

Source curves show samples after foot correction and any common Screen scaling, before weights and blending. The final curve shows the blend after output rescaling and before the STF. Overlays share one horizontal value axis and one vertical count scale. The horizontal axis covers at least [0,1] and expands for source values outside that interval. The final samples are binned on that same axis. This preserves counts and lets you compare the sources directly.

Zoom and **Start** affect all displayed curves. Start uses the displayed axis units. Choose linear, logarithmic, square-root or square count scaling. A missing or incompatible source produces an empty histogram or is omitted from an overlay, with a message. The histogram shows a zero-weight source raw and labels it accordingly. Out-of-range percentages count values below 0 or above 1 in the source data, or in the final mix before output rescaling.

## Display, output and saved settings

The processing order is source-foot correction, weights or opacities, blend, output rescaling if needed, DATA histogram, then optional display STF. Linear sources default to monochrome STF display. Set the target median from 0.05 to 0.50 in steps of 0.01 (default 0.25). The STF changes screen brightness and can accompany the result as a standard ScreenTransferFunction. Toggle it off to see the raw linear pixels. Stretched sources use Direct display.

The preview mixes block-averaged images. Lighten accounts for full-resolution source maxima after the source shifts. Lighten, Screen, Power mean with p above 1 and Multiscale fusion may nevertheless differ locally on reduced data, particularly for very fine structures. The final output is a new, full-resolution, 32-bit floating-point monochrome image. A shift and rescaling bring values into [0,1] when necessary without clipping. The final foot depends on the blend, weights and output rescaling.

Drag the blue triangle onto the PixInsight workspace to save settings as a process icon. Switching languages preserves them. **Reset** keeps your chosen sources and language, restores all four foot targets to 0.0050, clears both corrections and collapses the advanced panel. Prepare the preview again after a reset.

## Credits and license

Code reused and adapted from Badassium238 1.2.3 by Jacques Pouyaud:
PreviewBox, findView(), validId() and errText(). These components are
reused code, not merely architectural inspiration. Preview painting and
range handling have been adapted for SHORGB-AIP and SHOLuminance-AIP.
Upstream: https://github.com/jps-34/Badassium238
The following MIT notice applies to these reused portions:

MIT License

Copyright (c) 2026 Jacques Pouyaud

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
