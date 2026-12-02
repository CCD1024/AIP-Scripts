# Maintaining AIP-Scripts

GitHub Pages serves the PixInsight update repository from the `docs/` directory on `main`. All scripts share the same repository address. Each script has its own versions and packages. [GitHub repository](https://github.com/CCD1024/AIP-Scripts) · [Update repository](https://ccd1024.github.io/AIP-Scripts/)

## Release a script

1. Update the source under `src/` and set an explicit version number. Sign the final script with the Certified PixInsight Developer identity **CCD1024**. Sign the manual-installation variant separately when its icon path differs. Editing a signed script requires a new signature.
2. Build a new, versioned ZIP under `docs/packages/`. Reproduce the PixInsight installation paths inside the archive. For example, install the RGB script under `src/scripts/SHORGB-AIP/`. Include its matching `.xsgn` beside the script.
3. Place icons under `rsc/icons/script/<script-id>/` and reference the icon with `#feature-icon @script_icons_dir/AIP.svg`. Put documentation and third-party notices under `doc/scripts/<script-name>/`. Preserve the full Badassium238 1.2.3 MIT notice in both scripts and all distribution archives.
4. Build the manual-installation ZIP with the corresponding signed script and local icon. Give each new archive a new filename so that existing download links and checksums remain valid.
5. Update the script’s entry in `docs/updates.xri` with the package path, SHA-1 checksum, release date, English description and supported PixInsight versions. Keep one active entry per script. Sign the catalog after the packages and descriptions are final.
6. Update the README, change history, user guides and Pages download links. Verify archive contents, installation paths, signatures and installation before publication. Keep private signing keys private.

## Compatibility

The catalog covers PixInsight 1.9.4 through 1.9.6. Testing used PixInsight 1.9.6 on macOS. Windows and Linux are declared targets with no recorded tests for these releases.
