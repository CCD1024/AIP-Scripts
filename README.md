# AIP-Scripts

PixInsight scripts by Philippe Bernhard for combining narrowband and RGB images. **SHORGB-AIP** builds a color image. **SHOLuminance-AIP** builds a monochrome luminance image. Both appear under **Script > CCD1024** and have English and French interfaces.

## Downloads and guides

| Script | Illustrated PDF in English | Illustrated PDF in French | Manual installation |
| --- | --- | --- | --- |
| SHORGB-AIP 1.16 | [English guide (v1.15, 8 pages)](docs/guides/SHORGB-AIP-1.15-EN.pdf) | [Guide français (v1.15, 8 pages)](docs/guides/SHORGB-AIP-1.15-FR.pdf) | [Signed ZIP](https://ccd1024.github.io/AIP-Scripts/manual/SHORGB-AIP-1.16-manual-signed.zip) |
| SHOLuminance-AIP 1.02 | [English guide (7 pages)](docs/guides/SHOLuminance-AIP-1.02-EN.pdf) | [Guide français (7 pages)](docs/guides/SHOLuminance-AIP-1.02-FR.pdf) | [Signed ZIP](https://ccd1024.github.io/AIP-Scripts/manual/SHOLuminance-AIP-1.02-manual-signed.zip) |

## Install through PixInsight

1. Open **Resources > Updates > Manage Repositories** and add the address below. If you already use AIP-Scripts, your existing entry covers both scripts.
2. Check for updates, install the scripts and restart PixInsight if prompted.
3. Open **Script > CCD1024** and select a script.

```text
https://ccd1024.github.io/AIP-Scripts/
```

The catalog targets PixInsight 1.9.4 through 1.9.6 with V8. Both scripts were tested in PixInsight 1.9.6 on macOS. Testing on Windows and Linux is pending.

For manual installation, download the signed ZIP for your script from the table above. Extract it into a personal folder, keeping the script, its `.xsgn` signature, `AIP.svg` and the accompanying notices together. Add the extracted folder under **Script > Feature Scripts > Add**. Each manual variant has its own signature because it uses a local icon path.

## SHORGB-AIP 1.16

Version 1.16 restores saved RGB offsets and histogram-foot settings from older versions. The preview also adapts to the available height when the FORAXX SHO or HOO panel is open.

Mix up to six aligned sources (SII, Ha, OIII, R, G and B) into three output channels.

- Open several files together or assign existing views. The script uses filter metadata and names to match sources. Replace or remove individual assignments as needed.
- Adjust 18 matrix coefficients from 0 to 3.00 (300%) in steps of 0.01. Start with a preset or let **Auto SHO** set the initial mix. Presets include HαRGB, Hα–OIII–RGB and Direct HOO.
- For stretched sources, use **FORAXX SHO** or **FORAXX HOO** to adjust warm and cool colors. Save named personal presets. Nonlinear output also supports linked or per-channel midtone gamma with neutral protection.
- Align the low end of the RGB histograms with a protected foot target from 0 to 0.50 in steps of 0.01. Each channel has one total offset with coarse (±0.20, step 0.001) and fine (±0.01, step 0.00001) controls.
- Preview linear data with a display STF, setting the target median from 0.05 to 0.50 and RGB linking from 0% to 100%, or view the raw data. Stretched sources use **Direct** display.
- Refresh the preview automatically after 0.10, 0.30 or 0.50 seconds. In manual mode, **Update** reuses the prepared source data. Inspect the DATA histogram with horizontal zoom and several count scales.
- Create a full-resolution RGB image. When necessary, a common shift and scale bring all three channels into [0,1] without hard clipping.

[SHORGB-AIP user guide](documentation/SHORGB-AIP/README.md) · [Source code](src/SHORGB-AIP.js)

## SHOLuminance-AIP 1.02

Combine aligned monochrome SII, Ha and OIII images of the same dimensions and processing stage into a full-resolution, 32-bit floating-point luminance image.

- Open files or assign existing views. The script checks image dimensions and accepts monochrome sources.
- Choose **Mean / Sum**, **Lighten / Maximum**, **Screen**, **Power mean** or **Multiscale fusion**. Each mode remembers its own weights.
- For Power mean, set the exponent from 1.0 to 8.0 in steps of 0.1. Use 1.0 for a weighted mean or 2.0 (the default) for a weighted root mean square.
- For Multiscale fusion, set independent weights for fine detail and large structures. The transition ranges from 2 to 64 pixels and defaults to 16.
- Set one histogram foot target for all sources or a separate target for each source before weighting and blending. Separate targets stay active when you collapse the advanced panel.
- Preview linear luminance with a monochrome STF (target median 0.05–0.50) or view the raw data. Nonlinear sources use Direct display.
- Display individual or overlaid DATA histograms for SII (red), Ha (green), OIII (blue) and final luminance (white). The script uses the full-resolution range when required and caches it for display changes.

[SHOLuminance-AIP user guide](documentation/SHOLuminance-AIP/README.md) · [Source code](src/SHOLuminance-AIP/SHOLuminance-AIP.js)

## Reading the preview

The ScreenTransferFunction (STF) changes how linear pixels appear on screen. Both scripts can attach this display setting to the output image. Turn it off in PixInsight to see the raw linear data. The STF target median controls display brightness. In SHORGB-AIP, a link of 100% applies the same stretch to R, G and B. Lower linking can change the apparent color balance.

The DATA histogram shows values before the display STF. A reduced preview averages blocks of source pixels. SHORGB-AIP counts all output pixels after creating the final image. In SHOLuminance-AIP, Lighten, Screen, Power mean with an exponent above 1 and Multiscale fusion can differ locally between the reduced preview and the full-resolution result.

## Author, signatures and credits

Philippe Bernhard signs the scripts and update catalog with his Certified PixInsight Developer identity, **CCD1024**. Both scripts reuse and adapt PreviewBox and helper functions from Jacques Pouyaud’s *Badassium238* 1.2.3 under the MIT license. The scripts and archives include the copyright and permission notice. [Third-party notices](THIRD-PARTY-NOTICES.txt) · [Change history](CHANGELOG.md)
