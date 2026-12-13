#engine v8
#feature-id SHORGB_AIP : CCD1024 > SHORGB-AIP
#feature-icon @script_icons_dir/AIP.svg
#feature-info SHORGB-AIP — RGB mixing, monochrome mixing, continuum subtraction and OSC dual-band extraction. English/French.

/*
 * SHORGB-AIP 1.5.2 — Copyright (C) 2026 Philippe Bernhard and contributors.
 * SPDX-License-Identifier: GPL-3.0-only
 * This program may be redistributed and modified under version 3 of the
 * GNU General Public License, as published by the Free Software Foundation.
 * It is distributed WITHOUT ANY WARRANTY, including the implied warranties
 * of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See COPYING.
 * The upstream copyright and license notices are in THIRD-PARTY-NOTICES.txt.
 * Modified 2026-12-13 for SHORGB-AIP 1.5.2. Added spectral catalogue selection,
 * optional star removal, broadband assignments and manual layer selection.
 */
// Use PixInsight's native StarDetector when available.
#iflt __PI_VERSION__ 1.9.6
#define __PJSR_USE_STAR_DETECTOR_V2
#define __PJSR_NO_STAR_DETECTOR_TEST_ROUTINES
#include <pjsr/StarDetector.jsh>
#endif

CoreApplication.ensureMinimumVersion(1,9,4);
var suiteVersion="1.5.2";
var suiteRoot="SHORGB-AIP/suite/";
var suiteTestRoot="SHORGB-AIP/combined-test/";
var suiteSectionKey="SHORGB_AIP_section";
function suiteRead(key,...previousKeys) {
   for(var path of [suiteRoot+key,"SHORGB-AIP/gaia-test/"+key,suiteTestRoot+key,...previousKeys]){
      var value=Settings.read(path,DataType.String);
      if(value!=null)return value;
   }
   return null;
}
// One modal window owns all processing panels. A tab change never ends
// the modal event loop or requests a new window geometry.
function suiteTabs(d,section,language) {
   var en=language=="en", tabs=d.sectionTabs=new TabBox(d);
   var titles=["SHORGB",en?"Mono mixing":"Mixage mono",en?"Continuum subtraction":"Retrait du continuum",en?"Dual-band OSC":"OSC double bande"];
   for(var name of titles) {
      var page=new Control(tabs);
      page.setFixedHeight(0);
      tabs.addPage(page,name);
   }
   tabs.currentPageIndex=section;
   tabs.adjustToContents();
   tabs.setFixedHeight(tabs.height);
   tabs.setFixedWidth(tabs.font.width(titles.join(""))+d.logicalPixelsToPhysical(118));
   tabs.onPageSelected=function(index) {
      var host=d.host;
      if(host.switching || host.active!==d || index==host.section)return;
      try { host.selectSection(index); }
      finally { if(tabs.currentPageIndex!=host.section)tabs.currentPageIndex=host.section; }
   };
   return tabs;
}
var suiteRGB=(function(){
/*
 * SHORGB-AIP RGB mixer
 * Philippe Bernhard
 * PixInsight >= 1.9.4 / PJSR V8
 *
 * Original implementation for a 6 -> 3 narrowband/RGB matrix mixer.
 * PreviewBox and helper functions reuse and adapt Badassium238 1.2.3 code.
 * No Badassium238 colour-separation algorithm is reused here.
 */

/*
 * Code reused and adapted from Badassium238 1.2.3 by Jacques Pouyaud:
 * PreviewBox, findView(), validId() and errText(). These components are
 * reused code, not merely architectural inspiration. Preview painting and
 * range handling have been adapted for SHORGB-AIP and SHOLuminance-AIP.
 * Upstream: https://github.com/jps-34/Badassium238
 * The following MIT notice applies to these reused portions:
 * 
 * MIT License
 * 
 * Copyright (c) 2026 Jacques Pouyaud
 * 
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 * 
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 * 
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */

CoreApplication.ensureMinimumVersion( 1, 9, 4 );

var TITLE = "SHORGB-AIP";
var VERSION = suiteVersion;
// Keep the released preference and process-icon keys.
var INSTANCE_KEY = "NB_RGB_Matrix_Mixer_configuration";
var SETTINGS_KEY = "NB_RGB_Matrix_Mixer/settings_v02";
var LANGUAGE_KEY = "SHORGB-AIP/language";
var PERSONAL_PRESETS_KEY = "SHORGB-AIP/personal-presets";

var SOURCE_NAMES = [ "SII", "Ha", "OIII", "R", "G", "B" ];
var OUTPUT_NAMES = [ "R", "G", "B" ];
var HIST_BINS = 16384; // Fine DATA bins preserve detail under horizontal zoom.
var BLOCK_ROWS = 128;
var PREVIEW_SIZES = [ 1200, 1800, 2400 ];
var HIST_ZOOMS = [ 1, 2, 5, 10, 20 ];
var LEGACY_STF_TARGETS = [ 0.15, 0.25, 0.35 ]; // Migrate older display levels.
var MIDTONES_GAMMA_MIN_TICK = 80;
var MIDTONES_GAMMA_MAX_TICK = 125;
var PREVIEW_UPDATE_DELAYS = [ 0.10, 0.30, 0.50 ];

var PRESET_MATRICES = [
   [ [1,0,0,0,0,0], [0,1,0,0,0,0], [0,0,1,0,0,0] ], // SHO
   [ [0,1,0,0,0,0], [0,0.5,0.5,0,0,0], [0,0,1,0,0,0] ], // HOO
   [ [0,0,0,1,0,0], [0,0,0,0,1,0], [0,0,0,0,0,1] ], // RGB
   [ [0.8,0,0,0.2,0,0], [0,0.8,0,0,0.2,0], [0,0,0.8,0,0,0.2] ], // SHORGB 80/20
   [ [0,0.8,0,0.2,0,0], [0,0.4,0.4,0,0.2,0], [0,0,0.8,0,0,0.2] ], // HOORGB 80/20
   [ [0,0,0,0,0,0], [0,0,0,0,0,0], [0,0,0,0,0,0] ], // Zero
   [ [0,0.3,0,1,0,0], [0,0,0,0,1,0], [0,0,0,0,0,1] ], // HaRGB
   [ [0,0.3,0,1,0,0], [0,0,0.25,0,1,0], [0,0,0.25,0,0,1] ], // Ha-OIII-RGB
   [ [0,1,0,0,0,0], [0,0,1,0,0,0], [0,0,1,0,0,0] ], // Direct HOO
   [ [0,1,0,0,0,0], [1,0,0,0,0,0], [0,0,1,0,0,0] ], // HSO
   [ [0,1,0,0,0,0], [0,0,1,0,0,0], [1,0,0,0,0,0] ] // HOS
];
var DYNAMIC_PALETTES = [
   { id: "foraxx-sho", french: "FORAXX SHO", english: "FORAXX SHO",
     used: [true,true,true,false,false,false] },
   { id: "dynamic-hoo", french: "FORAXX HOO", english: "FORAXX HOO",
     used: [false,true,true,false,false,false] }
];
var FORAXX_RAW = { yellow:0, hue:0, saturation:0, blueCyan:0, blueCyanHue:0 };
var FORAXX_ADJUSTMENTS = [
   { key:"yellow", limit:100, fr:"Jaune Ha (%) :", en:"Ha yellow (%):",
     helpFr:"Augmente ou réduit la part de jaune dans les zones dominées par Ha.",
     helpEn:"Adds or reduces yellow in Ha-dominant regions." },
   { key:"hue", limit:30, fr:"Teinte chaude (°) :", en:"Warm hue (°):",
     helpFr:"Valeur positive : déplace les tons chauds vers l’or. Valeur négative : vers le rouge.",
     helpEn:"Positive values move warm colors toward gold. Negative values move them toward red." },
   { key:"saturation", limit:100, fr:"Saturation (%) :", en:"Saturation (%):",
     helpFr:"Règle l’intensité des couleurs en préservant les pixels neutres et leur valeur maximale.",
     helpEn:"Adjusts color intensity while preserving neutral pixels and their maximum channel value." },
   { key:"blueCyan", limit:100, fr:"Bleu / cyan (%) :", en:"Blue / cyan (%):",
     helpFr:"Renforce ou atténue la saturation du bleu et du cyan. Les teintes chaudes sont préservées.",
     helpEn:"Increases or reduces blue and cyan saturation. Warm hues are preserved." },
   { key:"blueCyanHue", limit:100, fr:"Teinte cyan ↔ bleu (%) :", en:"Cyan ↔ blue hue (%):",
     helpFr:"Valeurs négatives vers le cyan, positives vers le bleu. Agit sur la teinte des couleurs froides.",
     helpEn:"Negative values move cool hues toward cyan; positive values move them toward blue." }
];
var FIRST_DYNAMIC_PRESET = PRESET_MATRICES.length;
var PRESET_CUSTOM = FIRST_DYNAMIC_PRESET + DYNAMIC_PALETTES.length;

function dynamicPaletteById( id )
{
   for ( var i = 0; i < DYNAMIC_PALETTES.length; ++i )
      if ( DYNAMIC_PALETTES[i].id == id ) return DYNAMIC_PALETTES[i];
   return null;
}

function requireNonlinearPaletteMode()
{
   if ( P.mode != 1 )
      throw new Error(tr("Choisir Données → Non-linéaire et fournir des couches déjà étirées.",
                         "Select Data → Nonlinear and supply already stretched channels."));
}

function presetIndexForMatrix( matrix )
{
   for ( var preset = 0; preset < PRESET_MATRICES.length; ++preset )
   {
      var matches = true;
      for ( var row = 0; row < 3 && matches; ++row )
         for ( var source = 0; source < 6; ++source )
            if ( Math.abs( matrix[row][source] - PRESET_MATRICES[preset][row][source] ) > 1e-9 )
            {
               matches = false;
               break;
            }
      if ( matches ) return preset;
   }
   return PRESET_CUSTOM;
}

var DEFAULTS = {
   language: "fr",
   showAdvanced: false,
   ids: [ "", "", "", "", "", "" ],
   weights: [
      [ 1, 0, 0, 0, 0, 0 ],
      [ 0, 1, 0, 0, 0, 0 ],
      [ 0, 0, 1, 0, 0, 0 ]
   ],
   mode: 0,                 // 0 linear, 1 non-linear
   dynamicPalette: "",      // Empty selects the matrix; retain its weights in either mode.
   foraxxFinishes: {
      "foraxx-sho": { yellow:15, hue:8, saturation:15, blueCyan:0, blueCyanHue:0 },
      "dynamic-hoo": { yellow:30, hue:8, saturation:15, blueCyan:0, blueCyanHue:0 }
   },
   backgroundNormalization: false, // Positive histogram-foot alignment (legacy setting name)
   histFloorTarget: 0.01, // 0..0.5, step 0.01
   offsetsCoarse: [ 0.000, 0.000, 0.000 ], // R, G, B: +/-0.2, step 0.001
   offsetsFine: [ 0.00000, 0.00000, 0.00000 ], // R, G, B: +/-0.01, step 0.00001
   linearDisplayMode: 0, // 0 display-only STF, 2 linear raw
   stfTargetMedian: 0.25,
   stfLink: 100,          // 0 independent channels, 100 pooled RGB statistics
   midtonesGamma: { linked:true, common:1, channels:null, neutralProtection:0 },
   displayGamma: 0.35,
   previewAuto: true,
   previewDelay: 0.50,
   previewSizeIndex: 1,
   histMode: 0,             // 0 RGB, 1 R, 2 G, 3 B, 4 L
   histScale: 1,            // 0 linear, 1 logarithm, 2 square root, 3 square
   histZoomIndex: 0,        // Horizontal zoom: x1, x2, x5, x10, x20
   histStart: 0             // Left edge of the visible DATA interval
};

var P = null;
var CACHE = null;

function previewUpdateItem()
{
   return P.previewAuto ? PREVIEW_UPDATE_DELAYS.indexOf(P.previewDelay) : PREVIEW_UPDATE_DELAYS.length;
}

// FR/EN selector follows the interface pattern shown in Badassium238
// (Jacques Pouyaud); all image-processing operations remain those of SHORGB-AIP.
function tr( french, english )
{
   return P != null && P.language == "en" ? english : french;
}

function preferredLanguage()
{
   try
   {
      var language = suiteRead("rgb-lang",LANGUAGE_KEY);
      if ( language == "fr" || language == "en" ) return language;
   }
   catch ( e ) {}
   return "fr";
}

function cloneDefaults()
{
   return JSON.parse( JSON.stringify( DEFAULTS ) );
}

function clamp( x, a, b )
{
   return x < a ? a : ( x > b ? b : x );
}

function clamp01( x )
{
   return clamp( x, 0, 1 );
}

function safeNumber( x, d )
{
   return ( typeof x == "number" && isFinite( x ) ) ? x : d;
}

function coefficientValue( value )
{
   return Math.round(clamp(safeNumber(value,0),0,3)*100)/100;
}

function midtonesGammaValue( value, fallback )
{
   return clamp(Math.round(safeNumber(value,fallback)*100),MIDTONES_GAMMA_MIN_TICK,MIDTONES_GAMMA_MAX_TICK)/100;
}

function neutralProtectionValue( value )
{
   return clamp(Math.round(safeNumber(value,0)),0,100);
}

function restoreMidtonesGamma( saved )
{
   if ( !saved || typeof saved != "object" ) return;
   var common = midtonesGammaValue(saved.common,1);
   P.midtonesGamma = {
      linked: saved.linked !== false,
      common: common,
      channels: Array.isArray(saved.channels) && saved.channels.length == 3 ?
         saved.channels.map(function(gamma) { return midtonesGammaValue(gamma,common); }) : null,
      neutralProtection: neutralProtectionValue(saved.neutralProtection)
   };
}

function independentMidtonesGamma()
{
   var gamma = P.midtonesGamma;
   return gamma.channels || [gamma.common,gamma.common,gamma.common];
}

function activeMidtonesGammaExponents()
{
   if ( P.mode != 1 ) return null;
   var gamma = P.midtonesGamma;
   var values = gamma.linked ? [gamma.common,gamma.common,gamma.common] : independentMidtonesGamma();
   return values.every(function(value) { return value == 1; }) ? null :
      values.map(function(value) { return 1/value; });
}

function activeNeutralProtection( exponents )
{
   return exponents && (exponents[0] != exponents[1] || exponents[1] != exponents[2]) ?
      P.midtonesGamma.neutralProtection/100 : 0;
}

function foraxxAdjustmentValue( setting, value, fallback )
{
   return clamp(Math.round(safeNumber(value,fallback)),-setting.limit,setting.limit);
}

function restoreForaxxFinishes( saved )
{
   for ( var palette of DYNAMIC_PALETTES )
   {
      var stored = saved.foraxxFinishes && saved.foraxxFinishes[palette.id];
      var finish = P.foraxxFinishes[palette.id];
      if ( stored )
         for ( var setting of FORAXX_ADJUSTMENTS )
            finish[setting.key] = foraxxAdjustmentValue(setting,stored[setting.key],finish[setting.key]);
   }
   // Carry over a custom test2 HOO look without adding a new hue/saturation shift.
   var oldYellow = foraxxAdjustmentValue(FORAXX_ADJUSTMENTS[0],saved.hooYellow,0);
   if ( oldYellow != 0 && !(saved.foraxxFinishes && saved.foraxxFinishes["dynamic-hoo"]) )
      P.foraxxFinishes["dynamic-hoo"] = Object.assign({},FORAXX_RAW,{yellow:oldYellow});
}

function roundedOffset( value, limit, precision )
{
   var scale = Math.pow( 10, precision );
   return Math.round( clamp( safeNumber( value, 0 ), -limit, limit )*scale )/scale;
}

// Single-value presets historically accepted up to 0.25 per channel.
function splitOffsetTotal( value, coarseLimit )
{
   var total = roundedOffset(value,0.25,5);
   var coarse = roundedOffset(total,coarseLimit,3);
   return [coarse,roundedOffset(total-coarse,0.02,5)];
}

function storedChannel( values, channel )
{
   return Array.isArray(values) ? safeNumber(values[channel],null) : null;
}

function readOffsetPair( saved, channel )
{
   var coarse = storedChannel(saved.offsetsCoarse,channel);
   var fine = storedChannel(saved.offsetsFine,channel);
   if ( coarse != null || fine != null )
      return [roundedOffset(coarse,0.24,3),roundedOffset(fine,0.02,5)];
   var total = storedChannel(saved.offsets,channel);
   if ( total == null ) total = storedChannel(saved.backgroundOffsets,channel);
   if ( total == null ) total = clamp(safeNumber(saved.rgbOffset,0),0,0.1);
   return splitOffsetTotal(total,Math.abs(total)>0.21 ? 0.24 : 0.2);
}

function histogramFootValue( value )
{
   return Math.round(clamp(safeNumber(value,DEFAULTS.histFloorTarget),0,0.5)*10000)/10000;
}

function effectiveOffsets()
{
   var offsets = [];
   for ( var c = 0; c < 3; ++c )
      offsets[c] = roundedOffset( P.offsetsCoarse[c] + P.offsetsFine[c], 0.25, 5 );
   return offsets;
}

function findView( id )
{
   if ( id == null || id.length == 0 )
      return null;
   var v = View.viewById( id );
   return ( v == null || v.isNull ) ? null : v;
}

function validId( base )
{
   var id = base.replace( /[^A-Za-z0-9_]/g, "_" );
   if ( /^[0-9]/.test( id ) )
      id = "_" + id;
   if ( findView( id ) == null )
      return id;
   var n = 1;
   while ( findView( id + n ) != null )
      ++n;
   return id + n;
}

function errText( e )
{
   return ( e && e.message ) ? e.message : String( e );
}

function showError( parent, msg )
{
   ( new MessageBox( "<p>" + msg + "</p>", TITLE, StdIcon.Error, StdButton.Ok ) ).execute();
}

function restoreMixSettings( o )
{
   if ( o.weights && o.weights.length == 3 )
   {
      var ok = true;
      for ( var r = 0; r < 3; ++r )
         ok = ok && o.weights[r] && o.weights[r].length == 6;
      if ( ok )
      {
         P.weights = [ [], [], [] ];
         for ( var r = 0; r < 3; ++r )
            for ( var c = 0; c < 6; ++c )
               P.weights[r][c] = coefficientValue(safeNumber(o.weights[r][c],DEFAULTS.weights[r][c]));
      }
   }
   P.mode = clamp(Math.round(safeNumber(o.mode,P.mode)),0,1);
   P.dynamicPalette = P.mode == 1 && dynamicPaletteById(o.dynamicPalette) != null ? o.dynamicPalette : "";
   restoreForaxxFinishes(o);
   P.backgroundNormalization =
      ( o.backgroundNormalization === undefined ) ?
         P.backgroundNormalization :
         !!o.backgroundNormalization;
   P.histFloorTarget = histogramFootValue( safeNumber(o.histFloorTarget,P.histFloorTarget) );
   for ( var c = 0; c < 3; ++c )
   {
      var pair = readOffsetPair(o,c);
      P.offsetsCoarse[c] = pair[0];
      P.offsetsFine[c] = pair[1];
   }
   restoreMidtonesGamma(o.midtonesGamma);
}

function loadSettings()
{
   P = cloneDefaults();
   P.language = preferredLanguage();
   try
   {
      // A process icon owns its settings; ordinary launches use saved preferences.
      var fromInstance = (Parameters.isGlobalTarget || Parameters.isViewTarget) &&
                         Parameters.has( INSTANCE_KEY );
      var s = fromInstance ? Parameters.getString( INSTANCE_KEY ) :
                             suiteRead("rgb",SETTINGS_KEY);
      if ( s == null || s.length == 0 ) return;
      var o = JSON.parse( s );
      if ( o.language == "fr" || o.language == "en" ) P.language = o.language;
      P.showAdvanced = !!o.showAdvanced;
      if ( o.ids && o.ids.length == 6 )
         P.ids = o.ids.slice( 0 );
      restoreMixSettings(o);
      // Legacy output-clipping choices are ignored; export normalization is automatic.
      var display = restoredDisplaySettings(o);
      P.linearDisplayMode = display.mode;
      P.stfTargetMedian = display.target;
      P.stfLink = display.link;
      P.displayGamma = clamp( safeNumber( o.displayGamma, P.displayGamma ), 0.10, 1.00 );
      P.previewAuto = o.previewAuto !== false;
      if ( PREVIEW_UPDATE_DELAYS.indexOf(o.previewDelay) >= 0 ) P.previewDelay = o.previewDelay;
      P.previewSizeIndex = clamp( Math.round( safeNumber( o.previewSizeIndex, P.previewSizeIndex ) ), 0, PREVIEW_SIZES.length - 1 );
      P.histMode = clamp( Math.round( safeNumber( o.histMode, P.histMode ) ), 0, 4 );
      P.histScale = clamp( Math.round( safeNumber( o.histScale, P.histScale ) ), 0, 3 );
      P.histZoomIndex = clamp( Math.round( safeNumber( o.histZoomIndex, 0 ) ), 0, HIST_ZOOMS.length - 1 );
      P.histStart = clamp( safeNumber( o.histStart, 0 ), 0, 1 - 1/HIST_ZOOMS[P.histZoomIndex] );
   }
   catch ( e )
   {
      P = cloneDefaults();
      P.language = preferredLanguage();
   }
}

function saveSettings()
{
   try
   {
      Settings.write( suiteRoot+"rgb", DataType.String, JSON.stringify( P ) );
      Settings.write( suiteRoot+"rgb-lang", DataType.String, P.language );
   }
   catch ( e )
   {
   }
}

function exportInstanceParameters()
{
   suiteExport(0);
}

function personalPresetName( value )
{
   if ( typeof value != "string" ) return "";
   var name = value.trim().normalize("NFC");
   return name.length > 0 && name.length <= 64 && !/[\x00-\x1f\x7f]/.test(name) ? name : "";
}

function readPersonalPresets()
{
   var stored = suiteRead("presets",PERSONAL_PRESETS_KEY);
   if ( !stored ) return [];
   var presets = JSON.parse(stored);
   if ( !Array.isArray(presets) || presets.some(function(preset)
   {
      return !preset || !personalPresetName(preset.name) || !preset.settings ||
         !Array.isArray(preset.settings.weights) || preset.settings.weights.length != 3 ||
         preset.settings.weights.some(function(row) { return !Array.isArray(row) || row.length != 6; });
   }) )
      throw new Error(tr("Impossible de lire les préréglages personnels.","Cannot read personal presets."));
   return presets;
}

function personalPresetIndex( presets, name )
{
   var key = personalPresetName(name).toLowerCase();
   return presets.findIndex(function(preset) { return personalPresetName(preset.name).toLowerCase() == key; });
}

function capturePersonalPreset()
{
   var finishes = {};
   if ( P.dynamicPalette != "" )
      finishes[P.dynamicPalette] = Object.assign({},P.foraxxFinishes[P.dynamicPalette]);
   return {
      mode: P.mode,
      weights: matrixForCalculation(),
      dynamicPalette: P.dynamicPalette,
      foraxxFinishes: finishes,
      backgroundNormalization: P.backgroundNormalization,
      histFloorTarget: P.histFloorTarget,
      offsetsCoarse: P.offsetsCoarse.slice(),
      offsetsFine: P.offsetsFine.slice(),
      midtonesGamma: JSON.parse(JSON.stringify(P.midtonesGamma))
   };
}

function writePersonalPreset( name, replace )
{
   name = personalPresetName(name);
   if ( !name )
      throw new Error(tr("Entrer un nom de 1 à 64 caractères.","Enter a name of 1 to 64 characters."));
   var presets = readPersonalPresets(), index = personalPresetIndex(presets,name);
   if ( index >= 0 && !replace )
      throw new Error(tr("Ce nom est déjà utilisé.","This name is already in use."));
   var item = {name:name,settings:capturePersonalPreset()};
   if ( index < 0 ) presets.push(item); else presets[index] = item;
   if ( Settings.write(suiteRoot+"presets",DataType.String,JSON.stringify(presets)) === false )
      throw new Error(tr("Échec de l’enregistrement du préréglage.","Could not save the preset."));
   return presets;
}

function askPersonalPresetName( initial )
{
   var dialog = new Dialog;
   dialog.windowTitle = tr("Enregistrer un préréglage","Save a preset");
   var label = new Label(dialog);
   label.text = tr("Nom du préréglage","Preset name");
   var edit = new Edit(dialog);
   edit.text = initial;
   edit.setScaledMinWidth(300);
   var save = new PushButton(dialog);
   save.text = tr("Enregistrer","Save");
   save.defaultButton = true;
   var cancel = new PushButton(dialog);
   cancel.text = tr("Annuler","Cancel");
   var name = "";
   save.onClick = function()
   {
      name = personalPresetName(edit.text);
      if ( name ) dialog.ok();
      else label.text = tr("Entrer un nom de 1 à 64 caractères.","Enter a name of 1 to 64 characters.");
   };
   cancel.onClick = function() { dialog.cancel(); };
   var buttons = new HorizontalSizer;
   buttons.spacing = 6;
   buttons.addStretch();
   buttons.add(save);
   buttons.add(cancel);
   dialog.sizer = new VerticalSizer;
   dialog.sizer.margin = 10;
   dialog.sizer.spacing = 8;
   dialog.sizer.add(label);
   dialog.sizer.add(edit);
   dialog.sizer.add(buttons);
   edit.hasFocus = true;
   return dialog.execute() ? name : "";
}

function sourceChannel( sourceIndex, image )
{
   if ( sourceIndex < 3 )
      return 0;
   if ( !image.isColor || image.numberOfChannels < 3 )
      return 0;
   return sourceIndex - 3;
}

function matrixForCalculation()
{
   // V0.2.3: matrix coefficients are always used exactly as entered.
   // Optional positive-foot alignment and coarse + fine RGB offsets follow the matrix.
   // Coefficients are never rescaled or renormalized.
   var m = [ [], [], [] ];
   for ( var o = 0; o < 3; ++o )
      for ( var s = 0; s < 6; ++s )
         m[o][s] = P.weights[o][s];
   return m;
}

function sourceNeeded( sourceIndex, matrix )
{
   for ( var o = 0; o < 3; ++o )
      if ( Math.abs( matrix[o][sourceIndex] ) > 1e-12 )
         return true;
   return false;
}

function collectSources( matrix, palette )
{
   var views = new Array( 6 );
   var channels = new Array( 6 );
   var width = -1, height = -1;

   for ( var s = 0; s < 6; ++s )
   {
      var required = palette ? palette.used[s] : sourceNeeded(s,matrix);
      var v = palette && !required ? null : findView(P.ids[s]);
      if ( v == null )
      {
         if ( required )
            throw new Error( tr( "Source manquante : ", "Missing source: " ) + SOURCE_NAMES[s] );
         views[s] = null;
         channels[s] = 0;
         continue;
      }

      if ( s < 3 && required && v.image.isColor )
         throw new Error( SOURCE_NAMES[s] + tr( " doit être une image monochrome.", " must be a monochrome image." ) );

      if ( width < 0 )
      {
         width = v.image.width;
         height = v.image.height;
      }
      else if ( v.image.width != width || v.image.height != height )
      {
         throw new Error( tr( "Toutes les sources utilisées doivent être alignées et avoir les mêmes dimensions.\n", "All sources in use must be aligned and have the same dimensions.\n" ) +
                          SOURCE_NAMES[s] + " : " + v.image.width + " × " + v.image.height +
                          tr( " ; référence : ", "; reference: " ) + width + " × " + height + "." );
      }

      views[s] = v;
      channels[s] = sourceChannel( s, v.image );
   }

   if ( width < 0 )
      throw new Error( tr( "Aucune source utilisable n'est sélectionnée.", "No usable source is selected." ) );

   return { views: views, channels: channels, width: width, height: height };
}

function cacheKey( src, maxDim )
{
   var a = [ src.width, src.height, maxDim ];
   for ( var s = 0; s < 6; ++s )
      a.push( src.views[s] == null ? "-" : src.views[s].id + "#" + src.channels[s] );
   return JSON.stringify( a );
}

function blockAverageView( view, channel, step, ww, wh, statistics )
{
   var image = view.image, W = image.width, H = image.height;
   var acc = new Float64Array( ww*wh );
   var minimum = Infinity, maximum = -Infinity;
   // Copy bounded blocks: no ArrayBuffer is borrowed from an image.
   for ( var y0 = 0; y0 < H; y0 += BLOCK_ROWS )
   {
      var y1 = Math.min( H, y0 + BLOCK_ROWS );
      var samples = new Float64Array( W*(y1-y0) );
      image.getSamples( samples, new Rect( 0, y0, W, y1 ), channel );
      for ( var y = y0; y < y1; ++y )
      {
         var row = (y-y0)*W, base = Math.floor(y/step)*ww;
         for ( var x = 0; x < W; ++x )
         {
            var value = samples[row+x];
            if ( !isFinite(value) )
               throw new Error( tr( "Source contenant un pixel non valide : ", "Source contains a non-finite pixel: " ) + view.id );
            acc[base+Math.floor(x/step)] += value;
            if ( value < minimum ) minimum = value;
            if ( value > maximum ) maximum = value;
         }
      }
      if ( y0 > 0 && y0 % (BLOCK_ROWS*8) == 0 ) CoreApplication.processEvents();
   }
   var out = new Float32Array( ww*wh );
   for ( var by = 0; by < wh; ++by )
      for ( var bx = 0; bx < ww; ++bx )
      {
         var area = Math.min(step,H-by*step)*Math.min(step,W-bx*step);
         var i = by*ww+bx;
         out[i] = acc[i]/area;
         if ( !isFinite(out[i]) )
            throw new Error( tr( "Valeur hors format dans la source : ", "Out-of-format sample in source: " ) + view.id );
      }
   if ( statistics )
   {
      statistics.minimum = isFinite(minimum) ? minimum : 0;
      statistics.maximum = isFinite(maximum) ? maximum : 0;
   }
   return out;
}

function buildPreviewCache( dialog, force, matrix )
{
   // An explicit matrix is used by Auto SHO even while a dynamic palette is active.
   var palette = matrix == null ? dynamicPaletteById(P.dynamicPalette) : null;
   if ( palette ) requireNonlinearPaletteMode();
   var m = matrix == null ? matrixForCalculation() : matrix;
   var src = collectSources(m,palette);

   var maxDim = PREVIEW_SIZES[P.previewSizeIndex];
   var key = cacheKey( src, maxDim );

   if ( !force && CACHE != null && CACHE.key == key )
      return CACHE;

   var step = Math.max( 1, Math.ceil( Math.max( src.width, src.height ) / maxDim ) );
   var ww = Math.ceil( src.width / step );
   var wh = Math.ceil( src.height / step );
   var data = new Array( 6 );
   var minima = new Array( 6 ), maxima = new Array( 6 );
   var memo = {}, memoMinima = {}, memoMaxima = {};

   if ( dialog )
   {
      dialog.statusLabel.text = tr( "<b>Préparation du preview...</b>", "<b>Preparing preview...</b>" );
      CoreApplication.processEvents();
   }

   for ( var s = 0; s < 6; ++s )
   {
      if ( src.views[s] == null )
      {
         data[s] = new Float32Array( ww * wh );
         minima[s] = 0;
         maxima[s] = 0;
         continue;
      }
      var mk = src.views[s].id + "#" + src.channels[s];
      if ( memo[mk] !== undefined )
      {
         data[s] = memo[mk];
         minima[s] = memoMinima[mk];
         maxima[s] = memoMaxima[mk];
         continue;
      }

      if ( dialog )
      {
         dialog.statusLabel.text = tr( "Préparation : ", "Preparing: " ) + SOURCE_NAMES[s] + "…";
         CoreApplication.processEvents();
      }
      var statistics = {};
      data[s] = blockAverageView( src.views[s], src.channels[s], step, ww, wh, statistics );
      minima[s] = statistics.minimum;
      maxima[s] = statistics.maximum;
      memo[mk] = data[s];
      memoMinima[mk] = minima[s];
      memoMaxima[mk] = maxima[s];
   }

   CACHE = {
      key: key,
      width: src.width,
      height: src.height,
      step: step,
      ww: ww,
      wh: wh,
      data: data,
      minima: minima, // True full-resolution source extrema, before block averaging.
      maxima: maxima,
      rangeCache: [], // Exact mixed ranges for recent matrices; offsets need no rescan.
      present: src.views.map( function( v ) { return v != null; } )
   };

   if ( dialog )
      dialog.statusLabel.text = format( tr( "Preview prêt : %dx%d (réduction ×%d)", "Preview ready: %dx%d (downsampled ×%d)" ), ww, wh, step );

   return CACHE;
}

function percentileFromHistogram( h, p )
{
   var total = 0;
   for ( var i = 0; i < h.length; ++i )
      total += h[i];
   if ( total <= 0 )
      return 0;
   var target = p * 0.01 * ( total - 1 );
   var acc = 0;
   for ( var i = 0; i < h.length; ++i )
   {
      acc += h[i];
      if ( acc > target )
         return i / ( h.length - 1 );
   }
   return 1;
}

// ============================================================================
// Positive histogram-foot alignment: additive translations, never a white-point
// normalization. The 0.1th percentile identifies the low tail on the preview.
// A full-resolution lower bound prevents the automatic shift creating negatives:
//   bound[c] = sum( weight[c][s] * trueSourceMinimum[s] ), for nonnegative weights.
//   shift[c] = max( target - lowTail[c], 0.0001 - bound[c] ).
// Manual coarse + fine offsets are added afterwards and can lower this margin.
// ============================================================================

function sampledPercentiles( values, fractions )
{
   var count = Math.min( 65536, values.length );
   var samples = [];
   for ( var i = 0; i < count; ++i )
   {
      var value = values[Math.floor( ( i + 0.5 )*values.length/count )];
      if ( isFinite( value ) ) samples.push( value );
   }
   if ( samples.length == 0 )
      throw new Error( tr( "Impossible d'estimer le pied : aucun pixel valide.", "Cannot estimate the histogram foot: no valid pixels." ) );
   samples.sort( function( a, b ) { return a - b; } );
   var result = [];
   for ( var k = 0; k < fractions.length; ++k )
   {
      var position = clamp( fractions[k], 0, 1 )*( samples.length - 1 );
      var index = Math.floor( position );
      result[k] = samples[index] + ( position - index )*( samples[Math.min( index + 1, samples.length - 1 )] - samples[index] );
   }
   return result;
}

function histogramFootCorrection( raw, cache, matrix )
{
   if ( !cache.minima || cache.minima.length != 6 )
      throw new Error( tr( "Préparer/rafraîchir le preview pour mesurer les minima des sources.", "Prepare/refresh the preview to measure the source minima." ) );
   var result = { shifts: [], lowTails: [], lowerBounds: [], guarded: [], target: P.histFloorTarget };
   for ( var c = 0; c < 3; ++c )
   {
      var lowerBound = 0;
      for ( var source = 0; source < 6; ++source )
      {
         if ( matrix[c][source] < 0 )
            throw new Error( tr( "Le pied protégé nécessite des coefficients de mixage positifs ou nuls.", "The protected histogram foot requires nonnegative mixing coefficients." ) );
         lowerBound += matrix[c][source]*cache.minima[source];
      }
      var lowTail = sampledPercentiles( raw[c], [0.001] )[0];
      var requestedShift = P.histFloorTarget - lowTail;
      var safeShift = 0.0001 - lowerBound;
      result.shifts[c] = Math.max( requestedShift, safeShift );
      result.lowTails[c] = lowTail;
      result.lowerBounds[c] = lowerBound;
      result.guarded[c] = safeShift > requestedShift;
   }
   return result;
}

function estimateMixedFootCorrection( cache, matrix )
{
   var n = cache.ww*cache.wh;
   var raw = [ new Float32Array( n ), new Float32Array( n ), new Float32Array( n ) ];
   for ( var i = 0; i < n; ++i )
      for ( var c = 0; c < 3; ++c )
      {
         var value = 0;
         for ( var source = 0; source < 6; ++source )
            if ( matrix[c][source] != 0 ) value += matrix[c][source]*cache.data[source][i];
         raw[c][i] = value;
      }
   return histogramFootCorrection( raw, cache, matrix );
}

// Auto SHO compares the source signal between the low tail and percentile 90.
// No histogram peak or white point is used in this estimate.
function autoSHOSignal( values )
{
   if ( values.length < 16 )
      throw new Error( tr( "Auto SHO : pas assez de pixels pour analyser les sources.", "Auto SHO: not enough pixels to analyse the sources." ) );
   var percentiles = sampledPercentiles( values, [0.001, 0.9] );
   var signal = percentiles[1] - percentiles[0];
   if ( !( signal > 1e-10 ) )
      throw new Error( tr( "Auto SHO : signal insuffisant au-dessus du pied dans une des sources.", "Auto SHO: insufficient signal above the histogram foot in one of the sources." ) );
   return { signal: signal, lowTail: percentiles[0] };
}

function calculateAutoSHO( cache )
{
   var stats = [];
   for ( var c = 0; c < 3; ++c )
   {
      if ( !cache.present[c] )
         throw new Error( tr( "Auto SHO : source manquante : ", "Auto SHO: missing source: " ) + SOURCE_NAMES[c] );
      stats[c] = autoSHOSignal( cache.data[c] );
   }
   // Symmetric reference: no single source is assumed to have the correct gain.
   var reference = Math.exp( ( Math.log( stats[0].signal ) + Math.log( stats[1].signal ) + Math.log( stats[2].signal ) )/3 );
   var coefficients = [], weights = [ [0,0,0,0,0,0], [0,0,0,0,0,0], [0,0,0,0,0,0] ];
   for ( var c = 0; c < 3; ++c )
   {
      coefficients[c] = coefficientValue(clamp(reference/stats[c].signal,0.2,2.5));
      weights[c][c] = coefficients[c];
   }
   return { weights: weights, coefficients: coefficients, statistics: stats };
}

function zeroHist4()
{
   return [ new Uint32Array( HIST_BINS ), new Uint32Array( HIST_BINS ),
            new Uint32Array( HIST_BINS ), new Uint32Array( HIST_BINS ) ];
}

function validateDynamicRange( minimum, maximum, source )
{
   if ( !(minimum >= 0 && maximum <= 1) )
      throw new Error(SOURCE_NAMES[source] +
         tr(" : la palette dynamique exige des pixels finis dans [0,1]. Préparer la couche étirée avant le mélange.",
            ": dynamic palettes require finite samples in [0,1]. Prepare the stretched channel before mixing."));
}

function foraxxHSVComponent( offset, hue, value, chroma )
{
   var k = (offset+hue)%6;
   return value-chroma*clamp01(Math.min(k,4-k));
}

function adjustForaxxChroma( chroma, value, strength )
{
   return strength > 0 ? chroma + strength*chroma*(1-chroma/value) : chroma*(1+strength);
}

// A warm-hue shift and smooth HSV saturation change. Preserve the value of
// the brightest channel and keep achromatic pixels on the neutral axis.
function writeForaxxColor( out, index, red, green, blue, hueShift, saturation, blueCyan, blueCyanHue )
{
   var value = Math.max(red,green,blue), chroma = value-Math.min(red,green,blue);
   if ( chroma > 0 )
   {
      var hue;
      if ( value == red ) hue = (green-blue)/chroma;
      else if ( value == green ) hue = 2+(blue-red)/chroma;
      else hue = 4+(red-green)/chroma;

      var warm = clamp01(1-Math.abs(hue-0.4)/0.6);
      var rotation = hueShift*warm*warm*(3-2*warm);
      if ( rotation > 0 ) hue += Math.min(rotation,1-hue);
      else if ( rotation < 0 ) hue += Math.max(rotation,-Math.max(0,hue));
      if ( hue < 0 ) hue += 6;

      var coolSaturation = 0;
      var coolHueShift = 0;
      if ( blueCyan != 0 || blueCyanHue != 0 )
      {
         // Hue is measured in 60° sectors. Fade in from 150° to cyan and
         // fade out from blue to 270°, keeping the neighboring hues smooth.
         var cool = clamp01(2*Math.min(hue-2.5,4.5-hue));
         var weight = cool*cool*(3-2*cool);
         coolSaturation = blueCyan*cool*cool*(3-2*cool);
         var targetHue = blueCyanHue > 0 ? 4 : 3;
         coolHueShift = Math.abs(blueCyanHue)*weight*(targetHue-hue);
         hue += coolHueShift;
      }
      if ( hueShift != 0 || saturation != 0 || coolSaturation != 0 || coolHueShift != 0 )
      {
         chroma = adjustForaxxChroma(chroma,value,saturation);
         if ( coolSaturation != 0 ) chroma = adjustForaxxChroma(chroma,value,coolSaturation);
         red = foraxxHSVComponent(5,hue,value,chroma);
         green = foraxxHSVComponent(3,hue,value,chroma);
         blue = foraxxHSVComponent(1,hue,value,chroma);
      }
   }
   out[0][index] = red;
   out[1][index] = green;
   out[2][index] = blue;
}

// Original per-pixel recipes by Ludo (ForaxX), The Coldest Nights:
// https://thecoldestnights.com/2020/06/pixinsight-dynamic-narrowband-combinations-with-pixelmath/
// Independently implemented here from the published equations.
function dynamicRGB( inputs, palette, count, validateSamples, finish )
{
   if ( validateSamples )
      for ( var source = 0; source < 3; ++source )
         if ( palette.used[source] )
            for ( var i = 0; i < count; ++i )
            {
               var sample = inputs[source][i];
               if ( !(sample >= 0 && sample <= 1) )
                  validateDynamicRange(sample,sample,source);
            }

   var out = [new Float32Array(count),new Float32Array(count),new Float32Array(count)];
   var sulfur = inputs[0], hydrogen = inputs[1], oxygen = inputs[2];
   var yellow = finish.yellow/100, hueShift = finish.hue/60, saturation = finish.saturation/100;
   var blueCyan = finish.blueCyan/100;
   var blueCyanHue = finish.blueCyanHue/100;
   var adjustColor = hueShift != 0 || saturation != 0 || blueCyan != 0 || blueCyanHue != 0;
   for ( var i = 0; i < count; ++i )
   {
      var h = hydrogen[i], o = oxygen[i], product = h*o;
      var greenWeight = Math.pow(product,1-product);
      var red = h;
      if ( palette.used[0] )
      {
         var redWeight = Math.pow(o,1-o);
         red = redWeight*sulfur[i] + (1-redWeight)*h;
      }
      var green = greenWeight*h + (1-greenWeight)*o;
      // Move green toward the red channel for yellow, or back toward OIII.
      // Use Ha-dominant pixels where the red output also exceeds blue.
      if ( yellow != 0 && h > o && red > o )
      {
         var target = yellow > 0 ? red : o;
         green += Math.abs(yellow)*(1-o/h)*(target-green);
      }
      if ( adjustColor )
         writeForaxxColor(out,i,red,green,o,hueShift,saturation,blueCyan,blueCyanHue);
      else
      {
         out[0][i] = red;
         out[1][i] = green;
         out[2][i] = o;
      }
   }
   return out;
}

function accumulateRGBHistogram( out, hist, count )
{
   for ( var i = 0; i < count; ++i )
   {
      var r = out[0][i], g = out[1][i], b = out[2][i];
      ++hist[0][Math.round(r*(HIST_BINS-1))];
      ++hist[1][Math.round(g*(HIST_BINS-1))];
      ++hist[2][Math.round(b*(HIST_BINS-1))];
      var luminance = 0.2126*r + 0.7152*g + 0.0722*b;
      ++hist[3][Math.round(clamp01(luminance)*(HIST_BINS-1))];
   }
}

// Gamma grades the normalized output. The endpoints of [0,1] are fixed.
// Share this stage between the preview DATA and the full-resolution export.
function applyMidtonesGamma( out, count, exponents, protection )
{
   if ( exponents == null ) return;
   if ( protection > 0 )
   {
      var common = (exponents[0]+exponents[1]+exponents[2])/3;
      var red = out[0], green = out[1], blue = out[2];
      for ( var i = 0; i < count; ++i )
      {
         var r = red[i], g = green[i], b = blue[i];
         var maximum = Math.max(r,g,b);
         if ( maximum == 0 ) continue;
         var saturation = (maximum-Math.min(r,g,b))/maximum;
         // Smooth falloff from grays to fully independent gamma at 20% saturation.
         var neutral = 1-clamp01(saturation/0.20);
         var weight = protection*neutral*neutral*(3-2*neutral);
         red[i] = Math.pow(r,(1-weight)*exponents[0]+weight*common);
         green[i] = Math.pow(g,(1-weight)*exponents[1]+weight*common);
         blue[i] = Math.pow(b,(1-weight)*exponents[2]+weight*common);
      }
      return;
   }
   for ( var channel = 0; channel < 3; ++channel )
   {
      var exponent = exponents[channel];
      if ( exponent == 1 ) continue;
      var samples = out[channel];
      for ( var i = 0; i < count; ++i ) samples[i] = Math.pow(samples[i],exponent);
   }
}

function mixDynamicPreview( cache, palette )
{
   requireNonlinearPaletteMode();
   for ( var source = 0; source < 3; ++source )
      if ( palette.used[source] )
      {
         if ( !cache.present[source] )
            throw new Error(tr("Source manquante : ","Missing source: ") + SOURCE_NAMES[source]);
         validateDynamicRange(cache.minima[source],cache.maxima[source],source);
      }
   // The same recipe runs on the preview block means, and on the original
   // pixels at export. A reduced preview is therefore an estimate.
   var n = cache.ww*cache.wh;
   var out = dynamicRGB(cache.data,palette,n,false,P.foraxxFinishes[palette.id]), hist = zeroHist4();
   var gamma = activeMidtonesGammaExponents();
   applyMidtonesGamma(out,n,gamma,activeNeutralProtection(gamma));
   accumulateRGBHistogram(out,hist,n);
   return {out:out,hist:hist,n:n,low:[0,0,0],high:[0,0,0],
           transform:normalizationForExport(0,1)};
}

function mixReduced( cache, dialog )
{
   var palette = dynamicPaletteById(P.dynamicPalette);
   if ( palette ) return mixDynamicPreview(cache,palette);
   var matrix = matrixForCalculation(), offsets = effectiveOffsets();
   for ( var source = 0; source < 6; ++source )
      if ( sourceNeeded(source,matrix) && !cache.present[source] )
         throw new Error(tr("Source manquante pour le preview : ","Missing source for the preview: ") + SOURCE_NAMES[source] +
                         tr(". Sélectionner la source puis rafraîchir.",". Select the source and refresh."));

   var correction = P.backgroundNormalization ? estimateMixedFootCorrection(cache,matrix) :
      { shifts: [0,0,0], lowTails: [], lowerBounds: [], guarded: [false,false,false], target: P.histFloorTarget };
   // The same full-resolution extrema and affine transform as the final output.
   // Block-averaged pixels only estimate the shape/counts of the histogram.
   var range = rangeAfterAdjustments(previewMixedRanges(cache,matrix,dialog),correction.shifts,offsets);
   var transform = normalizationForExport(range.minimum,range.maximum);
   var n = cache.ww*cache.wh;
   var out = [new Float32Array(n),new Float32Array(n),new Float32Array(n)];
   for ( var i = 0; i < n; ++i )
   {
      for ( var channel = 0; channel < 3; ++channel )
      {
         var value = 0;
         for ( var source = 0; source < 6; ++source )
            if ( matrix[channel][source] != 0 ) value += matrix[channel][source]*cache.data[source][i];
         value = value + correction.shifts[channel] + offsets[channel];
         out[channel][i] = normalizedOutputSample(value,transform,true);
      }
   }
   var hist = zeroHist4();
   var gamma = activeMidtonesGammaExponents();
   applyMidtonesGamma(out,n,gamma,activeNeutralProtection(gamma));
   accumulateRGBHistogram(out,hist,n);
   return { out: out, hist: hist, low: [0,0,0], high: [0,0,0], n: n,
            floorCorrection: correction, offsets: offsets.slice(0),
            transform: transform, range: range };
}

// Midtones transfer function used by PixInsight-style STF displays.
function mtf( m, x )
{
   x = clamp01( x );
   if ( x <= 0 ) return 0;
   if ( x >= 1 ) return 1;
   m = clamp( m, 1e-6, 1 - 1e-6 );
   var d = ( 2*m - 1 )*x - m;
   if ( Math.abs( d ) < 1e-12 )
      return x;
   return clamp01( ( ( m - 1 )*x ) / d );
}

// Finds the MTF midtones parameter m such that mtf(m,x) = target.
function mtfParameterForTarget( target, x )
{
   target = clamp( target, 1e-4, 1 - 1e-4 );
   x = clamp( x, 1e-8, 1 - 1e-8 );
   var d = x + target - 2*x*target;
   if ( Math.abs( d ) < 1e-12 )
      return 0.5;
   return clamp( x*( 1 - target )/d, 1e-5, 1 - 1e-5 );
}

function fineHistogramOfArray( arr, bins )
{
   var h = new Uint32Array( bins );
   for ( var i = 0; i < arr.length; ++i )
   {
      var v = arr[i];
      if ( !isFinite( v ) )
         continue;
      ++h[Math.round( clamp01( v )*( bins - 1 ) )];
   }
   return h;
}

function madFromArray( arr, median, bins )
{
   var h = new Uint32Array( bins );
   for ( var i = 0; i < arr.length; ++i )
   {
      var v = arr[i];
      if ( !isFinite( v ) )
         continue;
      var d = Math.abs( clamp01( v ) - median );
      ++h[Math.round( clamp01( d )*( bins - 1 ) )];
   }
   return percentileFromHistogram( h, 50 );
}

// One black point and MTF derived from median and MAD.
function stfFromStatistics( median, mad )
{
   var sigma = 1.4826*mad;
   var c0 = clamp( median - 2.8*sigma, 0, 1 );
   if ( c0 >= median - 1e-8 ) c0 = 0;
   var x = clamp( (median-c0)/Math.max(1e-8,1-c0), 1e-8, 1-1e-8 );
   return { c0:c0, m:mtfParameterForTarget(stfTargetValue(P.stfTargetMedian),x), median:median, mad:mad };
}

function stfTargetValue( value )
{
   return Math.round(clamp(safeNumber(value,0.25),0.05,0.5)*100)/100;
}

function restoredDisplaySettings( saved )
{
   var legacyMode = saved.linearDisplayMode === undefined ? (saved.autoDisplay === false ? 2 : 0) :
      clamp(Math.round(safeNumber(saved.linearDisplayMode,0)),0,2);
   var legacyLevel = clamp(Math.round(safeNumber(saved.stfLevel,1)),0,2);
   return {
      mode: legacyMode == 2 ? 2 : 0,
      target: stfTargetValue(safeNumber(saved.stfTargetMedian,LEGACY_STF_TARGETS[legacyLevel])),
      link: clamp(Math.round(safeNumber(saved.stfLink,legacyMode == 1 ? 0 : 100)),0,100)
   };
}

// Independent implementation: interpolate RGB statistics, never image samples.
// Statistics are reused when only the STF display controls change.
function measuredSTFStatistics( mix )
{
   if ( mix.stfStatistics ) return mix.stfStatistics;
   var bins=65536, pooled=new Uint32Array(bins), medians=[], mads=[];
   for ( var c=0; c<3; ++c )
   {
      var h=fineHistogramOfArray(mix.out[c],bins);
      medians[c]=percentileFromHistogram(h,50);
      for ( var b=0; b<bins; ++b ) pooled[b]+=h[b];
   }
   var median=percentileFromHistogram(pooled,50);
   var commonDeviations=new Uint32Array(bins);
   for ( var c=0; c<3; ++c )
   {
      var deviations=new Uint32Array(bins);
      for ( var i=0; i<mix.out[c].length; ++i )
      {
         var value=mix.out[c][i];
         if ( !isFinite(value) ) continue;
         value=clamp01(value);
         ++deviations[Math.round(Math.abs(value-medians[c])*(bins-1))];
         ++commonDeviations[Math.round(Math.abs(value-median)*(bins-1))];
      }
      mads[c]=percentileFromHistogram(deviations,50);
   }
   mix.stfStatistics={median:median,mad:percentileFromHistogram(commonDeviations,50),medians:medians,mads:mads};
   return mix.stfStatistics;
}

function linkedSTFParameters( mix )
{
   var statistics=measuredSTFStatistics(mix);
   return stfFromStatistics(statistics.median,statistics.mad);
}

function unlinkedSTFParameters( mix )
{
   var statistics=measuredSTFStatistics(mix), result=[];
   for ( var c=0; c<3; ++c ) result[c]=stfFromStatistics(statistics.medians[c],statistics.mads[c]);
   return result;
}

function displaySTFParameters( mix )
{
   if ( P.mode!=0 || P.linearDisplayMode==2 ) return null;
   var link=clamp(safeNumber(P.stfLink,100),0,100)/100;
   var statistics=measuredSTFStatistics(mix), result=[];
   for ( var c=0; c<3; ++c )
   {
      var median=(1-link)*statistics.medians[c]+link*statistics.median;
      var mad=(1-link)*statistics.mads[c]+link*statistics.mad;
      result[c]=stfFromStatistics(median,mad);
   }
   return result;
}

function previewDataKey()
{
   var gamma = activeMidtonesGammaExponents();
   var protection = activeNeutralProtection(gamma);
   if ( P.dynamicPalette != "" ) return JSON.stringify([P.dynamicPalette,P.foraxxFinishes[P.dynamicPalette],gamma,protection]);
   return JSON.stringify([P.weights,P.backgroundNormalization,P.histFloorTarget,P.offsetsCoarse,P.offsetsFine,gamma,protection]);
}

// ScreenTransferFunction is a display process. It never transforms pixels.
// Its process-row order is c0,c1,m,r0,r1; View.stf uses m,c0,c1,r0,r1.
function transferDisplaySTF( view, parameters )
{
   var process=new ScreenTransferFunction;
   var rows=[];
   for ( var c=0; c<3; ++c )
      rows[c]=parameters == null ? [0,1,0.5,0,1] : [parameters[c].c0,1,parameters[c].m,0,1];
   rows[3]=[0,1,0.5,0,1];
   process.STF=rows;
   if ( !process.executeOn(view,false) )
      throw new Error(tr("Impossible de transmettre la STF d'affichage.","Cannot transfer the display STF."));
}

function applySTF( v, stf )
{
   return mtf(stf.m,clamp01((v-stf.c0)/Math.max(1e-8,1-stf.c0)));
}

function previewBitmap( cache, mix )
{
   var image = new Image( cache.ww, cache.wh, 3, ColorSpace.RGB, 32, PixelSampleType.Float );
   try
   {
      var stf = displaySTFParameters( mix );
      var rect = new Rect( 0, 0, cache.ww, cache.wh );
      for ( var channel = 0; channel < 3; ++channel )
      {
         var samples = new Float32Array( cache.ww*cache.wh );
         for ( var i = 0; i < samples.length; ++i )
         {
            var value = mix.out[channel][i];
            if ( !isFinite(value) )
               throw new Error( tr( "Le preview contient une valeur non valide. Vérifier les sources.", "The preview contains a non-finite value. Check the sources." ) );
            samples[i] = stf != null ? applySTF(value,stf[channel]) : clamp01(value);
         }
         image.setSamples( samples, rect, channel );
      }
      return image.render();
   }
   finally
   {
      image.free();
   }
}

// Prepare sparse terms once and read only sources that actually contribute.
function makeMixPlan( matrix )
{
   var plan = { indices: [[],[],[]], weights: [[],[],[]], used: [false,false,false,false,false,false] };
   for ( var channel = 0; channel < 3; ++channel )
      for ( var source = 0; source < 6; ++source )
         if ( matrix[channel][source] != 0 )
         {
            plan.indices[channel].push(source);
            plan.weights[channel].push(matrix[channel][source]);
            plan.used[source] = true;
         }
   return plan;
}

function readMixBlock( sources, plan, rect, count )
{
   var buffers = new Array(6);
   for ( var source = 0; source < 6; ++source )
      if ( plan.used[source] )
      {
         buffers[source] = new Float64Array(count);
         if ( sources.views[source] != null )
            sources.views[source].image.getSamples(buffers[source],rect,sources.channels[source]);
      }
   return buffers;
}

function mixedSample( buffers, plan, channel, index )
{
   var value = 0, indices = plan.indices[channel], weights = plan.weights[channel];
   for ( var i = 0; i < indices.length; ++i ) value += weights[i]*buffers[indices[i]][index];
   return value;
}

function normalizationForExport( minimum, maximum )
{
   if ( !isFinite(minimum) || !isFinite(maximum) || minimum > maximum )
      throw new Error( tr( "La sortie contient des valeurs non valides.", "The output contains non-finite values." ) );
   var addition = 0, scale = 1;
   // One common RGB transform preserves all samples without hard clipping.
   // Samples already in [0,1] are left unchanged.
   if ( minimum < 0 ) addition = -minimum + 0.0001;
   var shiftedMaximum = maximum + addition;
   if ( shiftedMaximum > 1 ) scale = 1/shiftedMaximum;
   if ( !isFinite(addition) || !isFinite(scale) || !(scale > 0) )
      throw new Error( tr( "La plage de sortie ne peut pas être normalisée.", "The output range cannot be normalized." ) );
   return { addition: addition, scale: scale, applied: addition != 0 || scale != 1 };
}

// Measure every mixed pixel with copied source blocks. No image is allocated.
function scanMixedRanges( sources, matrix, dialog )
{
   var plan = makeMixPlan(matrix), W = sources.width, H = sources.height;
   var result = { minima: [Infinity,Infinity,Infinity], maxima: [-Infinity,-Infinity,-Infinity] };
   for ( var y0 = 0; y0 < H; y0 += BLOCK_ROWS )
   {
      var y1 = Math.min(H,y0+BLOCK_ROWS), n = W*(y1-y0);
      var input = readMixBlock(sources,plan,new Rect(0,y0,W,y1),n);
      for ( var channel = 0; channel < 3; ++channel )
         for ( var i = 0; i < n; ++i )
         {
            var value = mixedSample(input,plan,channel,i);
            if ( !isFinite(value) )
               throw new Error(tr("Le mélange contient un pixel non valide. Vérifier les sources.","The mix contains a non-finite pixel. Check the sources."));
            if ( value < result.minima[channel] ) result.minima[channel] = value;
            if ( value > result.maxima[channel] ) result.maxima[channel] = value;
         }
      if ( dialog && y0 % (BLOCK_ROWS*8) == 0 )
      {
         dialog.statusLabel.text = format(tr("Vérification de la plage réelle : %.0f %%","Checking the full-resolution range: %.0f %%"),100*y1/H);
         CoreApplication.processEvents();
      }
   }
   return result;
}

function previewMixedRanges( cache, matrix, dialog )
{
   if ( !cache.minima || !cache.maxima )
      throw new Error(tr("Préparer/rafraîchir le preview pour mesurer les extrema des sources.","Prepare/refresh the preview to measure the source extrema."));
   var key = JSON.stringify(matrix);
   if ( !cache.rangeCache ) cache.rangeCache = [];
   for ( var i = 0; i < cache.rangeCache.length; ++i )
      if ( cache.rangeCache[i].key == key ) return cache.rangeCache[i].range;
   var range = { minima: [0,0,0], maxima: [0,0,0] }, needsScan = false;
   for ( var channel = 0; channel < 3; ++channel )
   {
      var count = 0;
      for ( var source = 0; source < 6; ++source )
         if ( matrix[channel][source] != 0 )
         {
            ++count;
            var a = matrix[channel][source]*cache.minima[source];
            var b = matrix[channel][source]*cache.maxima[source];
            range.minima[channel] = Math.min(a,b);
            range.maxima[channel] = Math.max(a,b);
         }
      if ( count > 1 ) needsScan = true;
   }
   if ( needsScan )
   {
      // Blended sources can peak at different pixels: summing their individual
      // maxima would give an incorrect scale. Scan the actual weighted mixture.
      var sources = collectSources(matrix,null);
      if ( cache.key != cacheKey(sources,PREVIEW_SIZES[P.previewSizeIndex]) )
         throw new Error(tr("Les sources ont changé. Préparer/rafraîchir le preview.","Sources have changed. Prepare/refresh the preview."));
      var wasEnabled = dialog ? dialog.enabled : false;
      if ( dialog )
      {
         dialog.checkingPreviewRange = true;
         dialog.timer.stop();
         dialog.enabled = false;
      }
      try { range = scanMixedRanges(sources,matrix,dialog); }
      finally
      {
         if ( dialog )
         {
            dialog.enabled = wasEnabled;
            dialog.checkingPreviewRange = false;
         }
      }
   }
   cache.rangeCache.unshift({key:key,range:range});
   if ( cache.rangeCache.length > 8 ) cache.rangeCache.pop();
   return range;
}

function rangeAfterAdjustments( range, shifts, offsets )
{
   var minimum = Infinity, maximum = -Infinity;
   for ( var channel = 0; channel < 3; ++channel )
   {
      minimum = Math.min(minimum,range.minima[channel]+shifts[channel]+offsets[channel]);
      maximum = Math.max(maximum,range.maxima[channel]+shifts[channel]+offsets[channel]);
   }
   return { minimum: minimum, maximum: maximum };
}

function normalizedOutputSample( value, transform, reducedPreview )
{
   var stored = Math.fround((value+transform.addition)*transform.scale);
   // Source block means are stored as Float32. Their final rounding can cross
   // an endpoint by a few ulps; only that preview rounding is absorbed here.
   if ( reducedPreview && isFinite(stored) && stored >= -1e-6 && stored <= 1+1e-6 )
      stored = clamp01(stored);
   if ( !isFinite(value) || !isFinite(stored) || stored < 0 || stored > 1 )
      throw new Error(tr("Création annulée : une valeur de sortie ne peut pas être affichée en sécurité.","Creation cancelled: an output sample cannot be displayed safely."));
   return stored;
}

// Vertical count scale only; DATA bins and horizontal values are unchanged.
function histogramCountForScale( count, scale )
{
   switch ( scale )
   {
   case 1: return Math.log( 1 + count );
   case 2: return Math.sqrt( count );
   case 3: return count*count;
   default: return count;
   }
}

// Aggregate only visible high-resolution DATA bins into screen columns.
// No source counts are changed; this is an independent display operation.
function histogramForDisplay( histogram, start, end, columns )
{
   columns = Math.max( 2, Math.round( columns ) );
   var result = new Float64Array( columns );
   var scale = histogram.length - 1;
   var first = Math.max( 0, Math.ceil( start*scale - 1e-9 ) );
   var last = Math.min( scale, Math.floor( end*scale + 1e-9 ) );
   var span = Math.max( 1e-12, end - start );
   for ( var i = first; i <= last; ++i )
   {
      var column = clamp( Math.round( ( i/scale - start )/span*( columns - 1 ) ), 0, columns - 1 );
      result[column] += histogram[i];
   }
   return result;
}

var HistogramControl = class extends Control {
constructor( parent )
{
   super( parent );
   this.hist = zeroHist4();
   this.mode = P.histMode;
   this.scale = P.histScale;
   this.zoom = HIST_ZOOMS[P.histZoomIndex];
   this.start = P.histStart;
   this.setMinSize( this.logicalPixelsToPhysical( 390 ), this.logicalPixelsToPhysical( 80 ) );
   var self = this;

   // PJSR painting callbacks must be assigned explicitly. Defining a class
   // method named onPaint is not sufficient to register the event handler.
   this.onPaint = function( x0, y0, x1, y1 )
   {
      var g = new Graphics( this );
      try
      {
         g.fillRect( x0, y0, x1, y1, new Brush( 0xff151515 ) );
         var lm = 30, rm = 8, tm = 8, bm = 24;
         var w = Math.max( 1, this.width - lm - rm );
         var h = Math.max( 1, this.height - tm - bm );
         g.pen = new Pen( 0xff6b6b6b, 1 );
         g.drawLine( lm, tm, lm, tm + h );
         g.drawLine( lm, tm + h, lm + w, tm + h );

         var channels = self.mode == 0 ? [0,1,2] : [ self.mode == 4 ? 3 : self.mode - 1 ];
         var colors = [ 0xffff5555, 0xff55dd77, 0xff5599ff, 0xffdddddd ];
         var start = self.start, end = start + 1/self.zoom;
         var columns = Math.max( 2, Math.round( w ) );
         var display = [];
         var maxY = 0;
         for ( var k = 0; k < channels.length; ++k )
         {
            var hh = histogramForDisplay( self.hist[channels[k]], start, end, columns );
            display[k] = hh;
            for ( var i = 0; i < columns; ++i )
               maxY = Math.max( maxY, histogramCountForScale( hh[i], self.scale ) );
         }
         if ( maxY <= 0 ) maxY = 1;

         for ( var k = 0; k < channels.length; ++k )
         {
            var c = channels[k], hh = display[k];
            g.pen = new Pen( colors[c], 1 );
            var px = lm, py = tm + h;
            for ( var i = 0; i < columns; ++i )
            {
               var xx = lm + Math.round( i*( w - 1 )/( columns - 1 ) );
               var yy = tm + h - Math.round( histogramCountForScale( hh[i], self.scale )*h/maxY );
               if ( i > 0 ) g.drawLine( px, py, xx, yy );
               px = xx; py = yy;
            }
         }

         var leftLabel = self.zoom == 1 ? "0" : start.toFixed( 4 );
         var middleLabel = self.zoom == 1 ? "0.5" : ( start + 0.5/self.zoom ).toFixed( 4 );
         var rightLabel = self.zoom == 1 ? "1" : end.toFixed( 4 );
         g.pen = new Pen( 0xffaaaaaa, 1 );
         g.drawText( lm, tm + h + 17, leftLabel );
         g.drawText( lm + Math.round( ( w - self.font.width( middleLabel ) )/2 ), tm + h + 17, middleLabel );
         g.drawText( lm + w - self.font.width( rightLabel ), tm + h + 17, rightLabel );
      }
      finally
      {
         g.end();
      }
   };
}

setData( h )
{
   this.hist = h;
   this.update();
}

setMode( mode )
{
   this.mode = mode;
   this.update();
}

setScale( scale )
{
   this.scale = clamp( Math.round( safeNumber( scale, 1 ) ), 0, 3 );
   this.update();
}

setViewport( zoom, start )
{
   this.zoom = clamp( safeNumber( zoom, 1 ), 1, HIST_ZOOMS[HIST_ZOOMS.length - 1] );
   this.start = clamp( safeNumber( start, 0 ), 0, 1 - 1/this.zoom );
   this.update();
}
};

var PreviewBox = class extends ScrollBox {
constructor( parent )
{
   super( parent );
   this.bitmap = null;
   this.zoom = 1;
   this.fit = true;
   this.dragging = false;
   this.dx0 = 0; this.dy0 = 0; this.sx0 = 0; this.sy0 = 0;
   this.autoScroll = true;
   this.tracking = true;
   var self = this;

   this.onHorizontalScrollPosUpdated = function() { this.viewport.update(); };
   this.onVerticalScrollPosUpdated = function() { this.viewport.update(); };
   this.viewport.onResize = function()
   {
      if ( self.fit ) self.zoomFit(); else self.updateRange();
   };
   this.viewport.onMousePress = function( x, y )
   {
      self.dragging = true;
      self.dx0 = x; self.dy0 = y;
      self.sx0 = self.horizontalScrollPosition;
      self.sy0 = self.verticalScrollPosition;
   };
   this.viewport.onMouseRelease = function() { self.dragging = false; };
   this.viewport.onMouseMove = function( x, y )
   {
      if ( self.dragging )
      {
         self.horizontalScrollPosition = self.sx0 + ( self.dx0 - x );
         self.verticalScrollPosition = self.sy0 + ( self.dy0 - y );
      }
   };
   this.viewport.onMouseWheel = function( x, y, delta )
   {
      var z = delta > 0 ? Math.min( self.zoom * 1.25, 8 ) : Math.max( self.zoom * 0.8, 0.05 );
      self.fit = false;
      self.zoomAt( z, x, y );
   };
   this.viewport.onPaint = function( x0, y0, x1, y1 )
   {
      var g = new Graphics( this );
      try
      {
         g.fillRect( x0, y0, x1, y1, new Brush( 0xff181818 ) );
         var bmp = self.bitmap;
         if ( bmp != null )
         {
            var bw = Math.round( bmp.width * self.zoom );
            var bh = Math.round( bmp.height * self.zoom );
            var ox = ( self.maxHorizontalScrollPosition > 0 ) ? -self.horizontalScrollPosition : Math.floor( ( this.width - bw ) / 2 );
            var oy = ( self.maxVerticalScrollPosition > 0 ) ? -self.verticalScrollPosition : Math.floor( ( this.height - bh ) / 2 );
            g.drawScaledBitmap( new Rect( ox, oy, ox + bw, oy + bh ), bmp );
         }
      }
      finally
      {
         g.end();
      }
   };
}

updateRange()
{
   var bmp = this.bitmap;
   if ( bmp == null )
   {
      this.setHorizontalScrollRange( 0, 0 );
      this.setVerticalScrollRange( 0, 0 );
   }
   else
   {
      var bw = Math.round( bmp.width * this.zoom );
      var bh = Math.round( bmp.height * this.zoom );
      this.setHorizontalScrollRange( 0, Math.max( 0, bw - this.viewport.width ) );
      this.setVerticalScrollRange( 0, Math.max( 0, bh - this.viewport.height ) );
   }
   this.viewport.update();
}

zoomAt( z, vx, vy )
{
   var ratio = z / this.zoom;
   this.zoom = z;
   this.updateRange();
   this.horizontalScrollPosition = Math.max( 0, ( this.horizontalScrollPosition + vx ) * ratio - vx );
   this.verticalScrollPosition = Math.max( 0, ( this.verticalScrollPosition + vy ) * ratio - vy );
}

zoomFit()
{
   this.fit = true;
   var bmp = this.bitmap;
   if ( bmp == null )
      return this.updateRange();
   this.zoom = Math.max( 0.05, Math.min( this.viewport.width / bmp.width, this.viewport.height / bmp.height ) );
   this.horizontalScrollPosition = 0;
   this.verticalScrollPosition = 0;
   this.updateRange();
}

zoomOne()
{
   this.fit = false;
   this.zoom = 1;
   this.updateRange();
}

setBitmap( bmp )
{
   this.bitmap = bmp;
   if ( this.fit ) this.zoomFit(); else this.updateRange();
}


};

function fullRender( dialog )
{
   var palette = dynamicPaletteById(P.dynamicPalette);
   if ( palette ) requireNonlinearPaletteMode();
   var finish = palette ? Object.assign({},P.foraxxFinishes[palette.id]) : null;
   var gamma = activeMidtonesGammaExponents();
   var neutralProtection = activeNeutralProtection(gamma);
   var matrix = matrixForCalculation(), offsets = effectiveOffsets();
   var sources = collectSources(matrix,palette), plan = palette || makeMixPlan(matrix);
   var correction = { shifts: [0,0,0] };
   var W = sources.width, H = sources.height, total = W*H;
   var transform = normalizationForExport(0,1);
   if ( palette )
   {
      console.writeln(tr(palette.french,palette.english) + " — The Coldest Nights");
      console.writeln(format(tr("Finition : jaune Ha %+d %% | teinte chaude %+d° | saturation %+d %% | bleu/cyan %+d %% | teinte cyan–bleu %+d %%",
                               "Finish: Ha yellow %+d %% | warm hue %+d° | saturation %+d %% | blue/cyan %+d %% | cyan–blue hue %+d %%"),
                             finish.yellow,finish.hue,finish.saturation,finish.blueCyan,finish.blueCyanHue));
   }
   else
   {
      if ( P.backgroundNormalization )
         correction = estimateMixedFootCorrection(buildPreviewCache(dialog,false),matrix);
      // Recheck the current source pixels even if a preview range exists.
      var range = rangeAfterAdjustments(scanMixedRanges(sources,matrix,dialog),correction.shifts,offsets);
      transform = normalizationForExport(range.minimum,range.maximum);
      console.writeln(format(tr("Sortie brute : min %.8f | max %.8f","Raw output: min %.8f | max %.8f"),
                             range.minimum,range.maximum));
      if ( transform.applied )
         console.writeln(format(tr("Normalisation commune RGB sans écrêtage : ajout %.8f | facteur %.8f","Common RGB normalization without clipping: addition %.8f | scale %.8f"),transform.addition,transform.scale));
   }

   if ( gamma )
      console.writeln(format(tr("Gamma de sortie R/V/B : %.2f / %.2f / %.2f | protection des neutres %.0f %%",
                                "Output gamma R/G/B: %.2f / %.2f / %.2f | neutral protection %.0f %%"),
                             1/gamma[0],1/gamma[1],1/gamma[2],100*neutralProtection));
   var id = validId(palette ? "SHORGB_AIP_" + palette.id.replace(/-/g,"_") : "SHORGB_AIP_Mix");
   var window = new ImageWindow(W,H,3,32,true,true,id);
   if ( window == null || window.isNull )
      throw new Error(tr("Impossible de créer l'image de sortie.","Cannot create the output image."));
   var view = window.mainView, image = view.image, completed = false;
   var hist = zeroHist4();
   view.beginProcess(UndoFlag.NoSwapFile);
   try
   {
      for ( var y0 = 0; y0 < H; y0 += BLOCK_ROWS )
      {
         var y1 = Math.min(H,y0+BLOCK_ROWS), rect = new Rect(0,y0,W,y1), n = W*(y1-y0);
         var input = readMixBlock(sources,plan,rect,n);
         var output;
         if ( palette )
            output = dynamicRGB(input,palette,n,true,finish);
         else
         {
            output = [new Float32Array(n),new Float32Array(n),new Float32Array(n)];
            for ( var channel = 0; channel < 3; ++channel )
               for ( var i = 0; i < n; ++i )
               {
                  var value = mixedSample(input,plan,channel,i) + correction.shifts[channel] + offsets[channel];
                  output[channel][i] = normalizedOutputSample(value,transform,false);
               }
         }
         applyMidtonesGamma(output,n,gamma,neutralProtection);
         accumulateRGBHistogram(output,hist,n);
         for ( var channel = 0; channel < 3; ++channel ) image.setSamples(output[channel],rect,channel);
         if ( y0 % (BLOCK_ROWS*8) == 0 )
         {
            dialog.statusLabel.text = format(tr("Création image finale : %.0f %%","Rendering final image: %.0f %%"),100*y1/H);
            CoreApplication.processEvents();
         }
      }
      image.resetSelections();
      completed = true;
   }
   finally
   {
      view.endProcess();
      if ( !completed ) window.forceClose();
   }
   var outputSTF=null;
   if ( P.mode==0 && P.linearDisplayMode!=2 )
   {
      var displayCache=buildPreviewCache(dialog,false);
      var displayMix=mixReduced(displayCache,dialog);
      displayMix.cacheReference=displayCache;
      displayMix.dataKey=previewDataKey();
      if ( P.previewAuto ) dialog.lastMix=displayMix;
      outputSTF=displaySTFParameters(displayMix);
   }
   transferDisplaySTF(view,outputSTF);
   dialog.histControl.setData(hist);
   dialog.setClipLabel([0,0,0],[0,0,0],total,
                      transform.applied?tr("Image finale normalisée","Normalized final image"):tr("Image finale","Final image"),transform);
   dialog.statusLabel.text = transform.applied ?
      format(tr("Image finale créée — normalisation commune ×%.6f","Final image created — common normalization ×%.6f"),transform.scale) :
      tr("Rendu terminé : ","Rendering complete: ")+id;
   if ( outputSTF!=null )
      dialog.statusLabel.text+=tr(" - STF d'affichage transmise (pixels linéaires)"," - display STF transferred (linear pixels)");
   window.show();
   window.zoomToFit();
   return window;
}

// Source-management workflow inspired by CommonCrop (Jacques Pouyaud).
// Independently implemented for the six SHORGB-AIP inputs; no CommonCrop code
// is incorporated. Existing image-processing and third-party notices are kept.
var SOURCE_IO = { directory: "" };

function sourceHtml( value )
{
   return String(value).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
}

// Return -1 for an unknown label, -2 for conflicting channel names.
function sourceIndexFromLabel( value )
{
   var label = String(value || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");
   var compact = label.replace(/[^a-z0-9]/g,"");
   var patterns = [
      /(?:^|[^a-z0-9])(?:sii|s2|s|sulfur|sulphur|soufre)(?=$|[^a-z0-9])/,
      /(?:^|[^a-z0-9])(?:ha|h|halpha)(?=$|[^a-z0-9])/,
      /(?:^|[^a-z0-9])(?:oiii|o3|o|oxygen|oxygene)(?=$|[^a-z0-9])/,
      /(?:^|[^a-z0-9])(?:r|red|rouge)(?=$|[^a-z0-9])/,
      /(?:^|[^a-z0-9])(?:g|green|vert)(?=$|[^a-z0-9])/,
      /(?:^|[^a-z0-9])(?:b|blue|bleu)(?=$|[^a-z0-9])/
   ];
   var matches = [];
   for ( var s = 0; s < 6; ++s )
   {
      var match = patterns[s].test(label);
      if ( s == 0 ) match = match || /(?:sulfur|sulphur)(?:ii|2)/.test(compact);
      if ( s == 1 ) match = match || /hydrogenalpha|halpha/.test(compact);
      if ( s == 2 ) match = match || /oxygen(?:iii|3)/.test(compact);
      if ( match ) matches.push(s);
   }
   return matches.length == 1 ? matches[0] : (matches.length > 1 ? -2 : -1);
}

function sourceFilterText( window )
{
   var keywords = window.keywords;
   for ( var keyword of keywords )
      if ( String(keyword.name).trim().toUpperCase() == "FILTER" )
         return String(keyword.value).trim().replace(/^['"]|['"]$/g,"").trim();
   return "";
}

function sourceWindowLabel( window )
{
   return window.mainView.id + (window.filePath ? "  [" + File.extractNameAndExtension(window.filePath) + "]" : "");
}

function sourceIsAuxiliary( window )
{
   var text = window.mainView.id + " " + (window.filePath ? File.extractName(window.filePath) : "");
   return /rejection|slope[_ -]?map|(?:^|[_ -])(?:weight|coverage)[_ -]?map/i.test(text);
}

function sourceIdentity( window )
{
   var labels = [sourceFilterText(window), window.filePath ? File.extractName(window.filePath) : "", window.mainView.id];
   var names = ["FILTER", tr("fichier","file"), tr("identifiant","identifier")];
   for ( var i = 0; i < labels.length; ++i )
   {
      var index = sourceIndexFromLabel(labels[i]);
      if ( index != -1 ) return { index: index, evidence: names[i] + " = " + labels[i] };
   }
   return { index: -1, evidence: tr("filtre non reconnu","unrecognized filter") };
}

function sourceAssignmentProblem( view, index, ids )
{
   if ( view == null || view.isNull ) return "";
   var image = view.image;
   if ( image.isComplex ) return tr("Les images complexes ne sont pas prises en charge.","Complex images are not supported.");
   if ( index < 3 && image.isColor )
      return SOURCE_NAMES[index] + tr(" nécessite une image monochrome."," requires a monochrome image.");
   if ( image.isColor && image.numberOfChannels < 3 )
      return tr("L'image couleur doit posséder trois canaux RGB.","A color image must have three RGB channels.");
   for ( var s = 0; s < 6; ++s )
   {
      if ( s == index ) continue;
      var other = findView(ids[s]);
      if ( other != null && (other.image.width != image.width || other.image.height != image.height) )
         return format(tr("Dimensions %d x %d incompatibles avec %s (%d x %d).","Dimensions %d x %d do not match %s (%d x %d)."),
                       image.width,image.height,SOURCE_NAMES[s],other.image.width,other.image.height);
   }
   return "";
}

function sourcePathKey( path )
{
   return File.fullPath(path).replace(/\\/g,"/");
}

// Reuse all windows of an already open file, including multi-image XISF files.
function sourceWindowsForPath( path )
{
   var key = sourcePathKey(path), matches = [];
   for ( var window of ImageWindow.windows )
      if ( window != null && !window.isNull && window.filePath && sourcePathKey(window.filePath) == key )
         matches.push(window);
   if ( matches.length ) return { windows: matches, reused: true };
   var opened = ImageWindow.open(path);
   if ( opened == null || opened.length == 0 )
      throw new Error(tr("Impossible d'ouvrir : ","Cannot open: ") + path);
   for ( var window of opened ) window.show();
   return { windows: opened, reused: false };
}

// One editable total and two independent additive sliders for each channel.
var SharedOffsetControl = class extends Control {
constructor(parent,channel,dialog)
{
   super(parent);
   var self=this;
   this.channel=channel;
   this.ownerDialog=dialog;
   this.synchronizing=false;
   this.totalControl=new NumericEdit(this);
   this.totalControl.label.text="Offset "+OUTPUT_NAMES[channel]+" :";
   this.totalControl.label.minWidth=this.font.width("Offset R :")+4;
   this.totalControl.setReal(true);
   this.totalControl.setRange(-0.21,0.21);
   this.totalControl.setPrecision(5);
   this.totalControl.enableFixedPrecision(true);
   this.totalControl.enableFixedSign(true);
   this.totalControl.toolTip=tr(
      "Offset total = grossier + fin, avec reprise de la plage des anciens réglages si nécessaire. Saisir le total ici, puis valider avec Entrée. Les deux curseurs ajustent cette même valeur. Le total est appliqué aux données, après le pied des histogrammes.",
      "Total offset = coarse + fine, including the historical range when restoring older values. Enter the total here and press Enter. Both sliders adjust this same value. The total is applied to the data after histogram-foot alignment.");
   this.totalControl.onValueUpdated=function(value)
   {
      if(self.synchronizing||dialog.updating)return;
      self.setTotal(value);
      dialog.schedulePreview();
   };
   this.coarse=this.makePart(false);
   this.fine=this.makePart(true);
   var left=new VerticalSizer;
   left.addStretch();
   left.add(this.totalControl);
   left.addStretch();
   var right=new VerticalSizer;
   right.spacing=2;
   right.add(this.coarse.row);
   right.add(this.fine.row);
   this.sizer=new HorizontalSizer;
   this.sizer.spacing=8;
   this.sizer.add(left);
   this.sizer.add(right,100);
   this.syncFromParameters(true);
}

makePart(isFine)
{
   var self=this,dialog=this.ownerDialog;
   var center=isFine?1000:200,step=isFine?0.00001:0.001;
   var limit=isFine?0.01:0.2,precision=isFine?5:3;
   var part={};
   part.configureRange=function(extended)
   {
      limit=isFine?(extended?0.02:0.01):(extended?0.24:0.2);
      center=Math.round(limit/step);
      part.slider.setRange(0,2*center);
   };
   part.label=new Label(this);
   part.label.text=isFine?tr("Fin","Fine"):tr("Grossier","Coarse");
   part.label.setFixedWidth(this.font.width(tr("Grossier","Coarse"))+4);
   part.label.textAlignment=TextAlignment.Right|TextAlignment.VertCenter;
   part.slider=new HorizontalSlider(this);
   part.slider.setRange(0,2*center);
   part.slider.stepSize=1;
   part.slider.pageSize=1;
   part.slider.setScaledMinWidth(66);
   part.slider.setFixedHeight(this.totalControl.edit.height);
   part.slider.toolTip=isFine ?
      tr("Composante fine (plage étendue pour les anciens réglages), par pas de 0,00001. Ajoutée à la composante grossière. Les boutons −/+ donnent un pas exact.",
         "Fine component: −0.01 to +0.01 in 0.00001 steps. Added to the coarse component. The −/+ buttons move exactly one step.") :
      tr("Composante grossière (plage étendue pour les anciens réglages), par pas de 0,001. La composante fine est conservée.",
         "Coarse component: −0.2 to +0.2 in 0.001 steps. The fine component is preserved.");
   Object.defineProperty(part,"value",{get:function(){return isFine?P.offsetsFine[self.channel]:P.offsetsCoarse[self.channel];}});
   part.edit=this.totalControl.edit; // The only numeric field, shared by both rows.
   part.sliderValueToControl=function(tick){return roundedOffset((clamp(tick,0,2*center)-center)*step,limit,precision);};
   part.controlValueToSlider=function(value){return clamp(center+Math.round(value/step),0,2*center);};
   part.setValue=function(value)
   {
      value=roundedOffset(value,limit,precision);
      if(isFine)P.offsetsFine[self.channel]=value;else P.offsetsCoarse[self.channel]=value;
      self.syncFromParameters();
   };
   part.onValueUpdated=function(value)
   {
      if(self.synchronizing||dialog.updating)return;
      part.setValue(value);
      dialog.schedulePreview();
   };
   part.slider.onValueUpdated=function(tick)
   {
      if(self.synchronizing||dialog.updating)return;
      self.totalControl.evaluate();
      part.onValueUpdated(part.sliderValueToControl(tick));
   };
   part.stepOffset=function(direction)
   {
      self.totalControl.evaluate();
      var tick=clamp(part.controlValueToSlider(part.value)+(direction<0?-1:1),0,2*center);
      var value=part.sliderValueToControl(tick);
      if(value!=part.value)part.onValueUpdated(value);
   };
   part.row=new HorizontalSizer;
   part.row.spacing=4;
   part.row.add(part.label);
   part.row.add(part.slider,100);
   for(let direction of [-1,1])
   {
      let button=new ToolButton(this);
      button.text=direction<0?"−":"+";
      button.setScaledFixedSize(20,20);
      button.toolTip=(direction<0?tr("Diminuer","Decrease"):tr("Augmenter","Increase"))+
         (isFine?tr(" l'offset total de 0,00001."," the total offset by 0.00001."):tr(" l'offset total de 0,001."," the total offset by 0.001."));
      button.onClick=function(){part.stepOffset(direction);};
      part.row.add(button);
      if(direction<0)part.decreaseButton=button;else part.increaseButton=button;
   }
   return part;
}

setTotal(value)
{
   if ( value == effectiveOffsets()[this.channel] ) return;
   var pair=splitOffsetTotal(value,this.coarse.slider.maxValue/2000);
   P.offsetsCoarse[this.channel]=pair[0];
   P.offsetsFine[this.channel]=pair[1];
   this.syncFromParameters();
}

syncFromParameters(restoreRange)
{
   this.synchronizing=true;
   try
   {
      if ( restoreRange )
      {
         var oldCoarse=Math.abs(this.coarse.value)>0.2, oldFine=Math.abs(this.fine.value)>0.01;
         this.coarse.configureRange(oldCoarse);
         this.fine.configureRange(oldFine);
         var totalLimit=Math.min(0.25,(oldCoarse?0.24:0.2)+(oldFine?0.02:0.01));
         this.totalControl.setRange(-totalLimit,totalLimit);
      }
      this.totalControl.setValue(effectiveOffsets()[this.channel]);
      if(this.coarse)this.coarse.slider.value=this.coarse.controlValueToSlider(this.coarse.value);
      if(this.fine)this.fine.slider.value=this.fine.controlValueToSlider(this.fine.value);
   }
   finally{this.synchronizing=false;}
}
};

var MixerDialog = class extends Control {
constructor(host)
{
   super(host);
   this.host=host;
   var self = this;
   this.updating = false;
   this.lastMix = null;
   this.relaunch = false;
   this.relaunchState = null;
   this.rendering = false;
   this.previewRefreshing = false;
   this.previewPending = false;
   this.previewDirty = true;
   this.checkingPreviewRange = false;
   this.compactSize = null;
   this.advancedExpanded = false;

   this.titleLabel = new Label( this );
   this.titleLabel.useRichText = true;
   this.titleLabel.text = "<b>" + TITLE + " " + VERSION + "</b> — Philippe Bernhard — SII · Ha · OIII · R · G · B → RGB";

   this.languageLabel = new Label( this );
   this.languageLabel.text = "Langue / Language :";
   this.languageCombo = new ComboBox( this );
   this.languageCombo.addItem( "Français" );
   this.languageCombo.addItem( "English" );
   this.languageCombo.currentItem = P.language == "en" ? 1 : 0;
   this.languageCombo.toolTip = tr(
      "Change la langue en conservant les sources, les réglages et le preview. Le choix est mémorisé.",
      "Changes the language while keeping sources, settings and the preview. The choice is remembered." );
   this.languageCombo.onItemSelected = function( index )
   {
      var language = index == 1 ? "en" : "fr";
      if ( self.updating || self.sourceIOBusy() || language == P.language ) return;
      self.syncIds();
      self.commitBackgroundControls();
      self.commitForaxxFinish();
      self.commitMidtonesGamma();
      self.timer.stop();
      self.relaunchState = self.captureInterfaceState();
      P.language = language;
      saveSettings();
      self.relaunch = true;
      self.host.ok();
   };
   var headerRow = new HorizontalSizer;
   headerRow.spacing = 8;
   headerRow.add(suiteTabs(this,0,P.language));
   headerRow.addSpacing(8);
   headerRow.add( this.titleLabel );
   headerRow.addStretch();
   headerRow.add( this.languageLabel );
   headerRow.add( this.languageCombo );

   this.subtitleLabel = new Label( this );
   this.subtitleLabel.wordWrapping = true;
   this.subtitleLabel.text = tr(
      "18 coefficients indépendants. Le preview réduit sert au réglage interactif ; l'image finale est calculée depuis les sources originales. " +
      "En linéaire, médiane cible et liaison STF règlent uniquement l'affichage, également transmis à l'image créée. Le DATA reste avant STF. Le pied est dans les options principales ; les offsets et la qualité sont dans les réglages avancés.",
      "18 independent coefficients. The reduced preview is used for interactive adjustments; the final image is rendered from the original sources. " +
      "In linear mode, target median and STF linking affect only display, also transferred to the created image. DATA remains before STF. Histogram foot is in the main options; offsets and quality are in advanced settings." );

   // Six explicit inputs, with independent file opening and assignment tools.
   this.sourcesGroup = new GroupBox(this);
   this.sourcesGroup.title = tr("Sources - fichiers et vues","Sources - files and views");
   this.sourceLists = [];
   this.sourceDimensions = [];
   this.sourceBrowseButtons = [];
   this.sourceClearButtons = [];
   this.sourceReportLines = [];
   this.sourceReportSummary = "";
   this.loadingSources = false;
   var ss = new VerticalSizer;
   ss.margin = 6;
   ss.spacing = 4;
   var sourceActions = new HorizontalSizer;
   sourceActions.spacing = 4;
   this.sourceOpenButton = new PushButton(this.sourcesGroup);
   this.sourceOpenButton.text = tr("Ouvrir fichiers...","Open files...");
   this.sourceOpenButton.toolTip = tr("Ouvrir plusieurs images. Attribution automatique : FILTER, nom de fichier, identifiant. Une image RGB remplit R/G/B. Les emplacements occupés sont conservés.","Open multiple images. Automatic assignment: FILTER, file name, identifier. An RGB image fills R/G/B. Existing assignments are kept.");
   this.sourceOpenButton.onClick = function() { self.chooseSourceFiles(-1); };
   this.sourceViewsButton = new PushButton(this.sourcesGroup);
   this.sourceViewsButton.text = tr("Attribuer vues","Assign views");
   this.sourceViewsButton.toolTip = tr("Attribuer les images déjà ouvertes aux emplacements libres ; ignorer les cartes de rejet et les filtres inconnus.","Assign already open images to empty slots; ignore rejection maps and unknown filters.");
   this.sourceViewsButton.onClick = function() { self.assignOpenSourceViews(); };
   this.sourceClearAllButton = new PushButton(this.sourcesGroup);
   this.sourceClearAllButton.text = tr("Tout vider","Clear all");
   this.sourceClearAllButton.toolTip = tr("Retirer les six attributions, sans fermer les images.","Clear all six assignments without closing images.");
   this.sourceClearAllButton.onClick = function() { self.clearSourceAssignments(); };
   this.sourceRefreshButton = new ToolButton(this.sourcesGroup);
   this.sourceRefreshButton.icon = this.scaledResource(":/icons/reload.png");
   this.sourceRefreshButton.setScaledFixedSize(22,22);
   this.sourceRefreshButton.toolTip = tr("Actualiser les listes des images ouvertes.","Refresh the lists of open images.");
   this.sourceRefreshButton.onClick = function() { self.refreshSourceLists(); };
   sourceActions.add(this.sourceOpenButton);
   sourceActions.add(this.sourceViewsButton);
   sourceActions.add(this.sourceClearAllButton);
   sourceActions.addStretch();
   sourceActions.add(this.sourceRefreshButton);
   ss.add(sourceActions);
   for ( let s = 0; s < 6; ++s )
   {
      let row = new HorizontalSizer;
      row.spacing = 4;
      let label = new Label(this.sourcesGroup);
      label.text = SOURCE_NAMES[s] + " :";
      label.setFixedWidth(this.font.width("OIII :") + 6);
      label.textAlignment = TextAlignment.Right | TextAlignment.VertCenter;
      let list = new ViewList(this.sourcesGroup);
      list.getMainViews();
      list.setMinWidth(this.logicalPixelsToPhysical(125));
      let view = findView(P.ids[s]);
      P.ids[s] = view == null ? "" : view.id;
      list.currentView = view;
      list.onViewSelected = function(view)
      {
         // Hidden native ViewLists can receive reset notifications when an output closes.
         if ( self.host.active !== self || self.updating || self.loadingSources ) return;
         try { self.setSourceView(s,view); }
         catch ( e )
         {
            self.refreshSourceLists();
            showError(self,sourceHtml(errText(e)));
         }
      };
      let dimensions = new Label(this.sourcesGroup);
      dimensions.setFixedWidth(this.font.width("99999 x 99999") + 3);
      dimensions.textAlignment = TextAlignment.Right | TextAlignment.VertCenter;
      let browse = new ToolButton(this.sourcesGroup);
      browse.icon = this.scaledResource(":/icons/select-file.png");
      browse.setScaledFixedSize(20,20);
      browse.toolTip = tr("Ouvrir une image pour ","Open an image for ") + SOURCE_NAMES[s];
      browse.onClick = function() { self.chooseSourceFiles(s); };
      let clear = new ToolButton(this.sourcesGroup);
      clear.icon = this.scaledResource(":/icons/clear.png");
      clear.setScaledFixedSize(20,20);
      clear.toolTip = tr("Retirer cette attribution sans fermer l'image.","Clear this assignment without closing the image.");
      clear.onClick = function() { self.setSourceView(s,null); };
      this.sourceLists.push(list);
      this.sourceDimensions.push(dimensions);
      this.sourceBrowseButtons.push(browse);
      this.sourceClearButtons.push(clear);
      row.add(label);
      row.add(list,100);
      row.add(dimensions);
      row.add(browse);
      row.add(clear);
      ss.add(row);
   }
   this.sourceInfoLabel = new Label(this.sourcesGroup);
   this.sourceInfoLabel.text = "";
   this.sourceDetailsButton = new PushButton(this.sourcesGroup);
   this.sourceDetailsButton.text = tr("Bilan...","Report...");
   this.sourceDetailsButton.enabled = false;
   this.sourceDetailsButton.onClick = function() { self.showSourceReport(); };
   var sourceInfoRow = new HorizontalSizer;
   sourceInfoRow.spacing = 4;
   sourceInfoRow.add(this.sourceInfoLabel,100);
   sourceInfoRow.add(this.sourceDetailsButton);
   ss.add(sourceInfoRow);
   this.sourcesGroup.sizer = ss;
   this.updateSourceMetadata();

   // Options -----------------------------------------------------------------
   this.optionsGroup = new GroupBox( this );
   this.optionsGroup.title = "Options";

   this.advancedCheck = new CheckBox( this.optionsGroup );
   this.advancedCheck.text = tr( "Réglages avancés", "Advanced settings" );
   this.advancedCheck.checked = P.showAdvanced;
   this.advancedCheck.toolTip = tr(
      "Afficher les offsets, la qualité du preview et le gamma des tons moyens. Les réglages actifs restent appliqués lorsque les panneaux sont repliés.",
      "Show offsets, preview quality and midtone gamma. Active adjustments are applied when the panels are collapsed." );
   this.advancedGroup = new GroupBox( this.optionsGroup );
   this.advancedGroup.title = tr( "Offsets RGB et qualité", "RGB offsets and quality" );
   this.advancedCheck.onCheck = function( value )
   {
      if ( self.updating ) return;
      if ( !value ) self.commitMidtonesGamma();
      P.showAdvanced = !!value;
      self.updateAdvancedVisibility();
   };


   this.modeCombo = new ComboBox( this.optionsGroup );
   this.modeCombo.addItem( tr( "Linéaire", "Linear" ) );
   this.modeCombo.addItem( tr( "Non-linéaire", "Nonlinear" ) );
   this.modeCombo.currentItem = P.mode;
   this.modeCombo.onItemSelected = function( idx )
   {
      if ( self.updating || self.sourceIOBusy() ) return;
      self.commitMidtonesGamma();
      P.mode = idx;
      if ( idx == 0 && P.dynamicPalette != "" )
      {
         self.returnToMatrix();
         return;
      }
      self.updateDisplayControls();
      self.syncMidtonesGammaControls();
      self.updatePresetButton();
      self.schedulePreview();
   };

   // Positive histogram-foot alignment --------------------------------------
   this.backgroundCheck = new CheckBox( this.optionsGroup );
   this.backgroundCheck.text = tr( "Aligner le pied des histogrammes", "Align histogram feet" );
   this.backgroundCheck.checked = P.backgroundNormalization;
   this.backgroundCheck.toolTip =
      tr( "<p>Décale chaque canal pour placer son pied près d'une valeur positive.</p>", "<p>Shifts each channel to place its histogram foot near a positive value.</p>" ) +
      tr( "<p>Le percentile 0,1 % repère le pied ; les minima réels des sources protègent ", "<p>The 0.1st percentile locates the foot; the true source minima protect " ) +
      tr( "contre les valeurs négatives créées par ce décalage.</p>", "against negative values created by this shift.</p>" ) +
      tr( "<p>Translation seule : aucun maximum utilisé, aucun étirement vers 1. ", "<p>Additive shift only: no maximum is used and there is no scaling to 1. " ) +
      tr( "Les offsets manuels sont ajoutés ensuite.</p>", "Manual offsets are added afterwards.</p>" );
   this.backgroundCheck.onCheck = function( v )
   {
      P.backgroundNormalization = v;
      self.floorTargetControl.enabled = v;
      self.schedulePreview();
   };
   this.floorTargetControl = new NumericControl( this.optionsGroup );
   this.floorTargetControl.label.text = tr( "Pied cible :", "Foot target:" );
   this.floorTargetControl.label.minWidth = this.font.width( tr( "Offset R grossier :", "R coarse offset:" ) ) + 8;
   this.floorTargetControl.setReal( true );
   this.floorTargetControl.setRange( 0, 0.5 );
   this.floorTargetControl.setPrecision( 4 );
   this.floorTargetControl.enableFixedPrecision( true );
   // One tick is 0.01 across the histogram-foot range [0,0.5].
   this.floorTargetControl.sliderValueToControl = function( tick )
   {
      return Math.round( clamp( tick, 0, 50 ) )/100;
   };
   this.floorTargetControl.controlValueToSlider = function( value )
   {
      return clamp( Math.round( value*100 ), this.slider.minValue, this.slider.maxValue );
   };
   this.floorTargetControl.slider.setRange( 0, 50 );
   this.floorTargetControl.slider.stepSize = 1;
   this.floorTargetControl.slider.pageSize = 1;
   this.floorTargetControl.setValue( P.histFloorTarget );
   this.floorTargetControl.enabled = P.backgroundNormalization;
   this.floorTargetControl.toolTip =
      tr( "<p>Pied robuste souhaité de 0,00 à 0,50, par pas de 0,01, avant les offsets manuels. Défaut : 0,01.</p>", "<p>Desired robust histogram foot from 0.00 to 0.50 in 0.01 steps, before manual offsets. Default: 0.01.</p>" ) +
      tr( "<p>Le curseur actualise le preview pendant le réglage, après sa préparation. ", "<p>The slider updates the preview while adjusting, once it has been prepared. " ) +
      tr( "Les boutons − et + règlent la cible de 0,01 par clic. ", "The − and + buttons adjust the target by 0.01 per click. " ) +
      tr( "Valider une saisie au clavier avec Entrée.</p>", "Press Enter to confirm a typed value.</p>" ) +
      tr( "<p>La protection contre l'écrêtage reste active, y compris avec une cible à zéro. ", "<p>Protection against low-end clipping remains active, including with a zero target. " ) +
      tr( "Si des pixels plus bas l'exigent, le canal est davantage relevé pour rester positif.</p>", "If lower pixels require it, the channel is lifted further to stay positive.</p>" );
   this.floorTargetControl.onValueUpdated = function( value )
   {
      if ( self.updating ) return;
      P.histFloorTarget = histogramFootValue(value);
      self.floorTargetControl.setValue(P.histFloorTarget);
      self.schedulePreview();
   };
   this.floorTargetControl.stepTarget = function( direction )
   {
      this.evaluate();
      var grid = Math.round(this.value*10000)/100;
      var tick = clamp( direction < 0 ? Math.ceil(grid)-1 : Math.floor(grid)+1,
                        this.slider.minValue, this.slider.maxValue );
      var value = this.sliderValueToControl( tick );
      if ( value != this.value )
      {
         this.setValue( value );
         this.onValueUpdated( value );
      }
   };
   for ( let direction of [ -1, 1 ] )
   {
      let button = new ToolButton( this.floorTargetControl );
      button.text = direction < 0 ? "−" : "+";
      button.setScaledFixedSize( 22, 22 );
      button.toolTip = ( direction < 0 ? tr( "Diminuer", "Decrease" ) : tr( "Augmenter", "Increase" ) ) + tr( " le pied cible de 0,01 par clic.", " the foot target by 0.01 per click." );
      button.onClick = function() { self.floorTargetControl.stepTarget( direction ); };
      this.floorTargetControl.sizer.add( button );
      if ( direction < 0 ) this.floorTargetControl.decreaseButton = button;
      else this.floorTargetControl.increaseButton = button;
   }

   this.offsetControls=[];
   this.offsetCoarseControls=[];
   this.offsetFineControls=[];
   for(var c=0;c<3;++c)
   {
      var offset=new SharedOffsetControl(this.advancedGroup,c,this);
      this.offsetControls.push(offset);
      this.offsetCoarseControls.push(offset.coarse);
      this.offsetFineControls.push(offset.fine);
   }

   this.displayLabel = new Label(this.optionsGroup);
   this.displayLabel.text = tr("Affichage linéaire :","Linear display:");
   this.linearDisplayCombo = new ComboBox(this.optionsGroup);
   this.linearDisplayCombo.addItem(tr("STF (affichage seul)","STF (display only)"));
   this.linearDisplayCombo.addItem(tr("Linéaire brut","Linear raw"));
   this.linearDisplayCombo.currentItem = P.linearDisplayMode == 2 ? 1 : 0;
   this.linearDisplayCombo.toolTip = tr(
      "La STF améliore l'affichage du preview et de l'image créée. Les pixels exportés restent linéaires. Linéaire brut désactive la STF. En non-linéaire, l'affichage est Direct.",
      "The STF improves the preview and created-image display. Exported pixels remain linear. Linear raw disables the STF. Nonlinear images are displayed directly.");
   this.linearDisplayCombo.onItemSelected = function(index)
   {
      if ( self.updating ) return;
      P.linearDisplayMode = index == 1 ? 2 : 0;
      self.updateDisplayControls();
      self.schedulePreview();
   };
   var displayRow = new HorizontalSizer;
   displayRow.spacing = 5;
   displayRow.add(this.displayLabel);
   displayRow.add(this.linearDisplayCombo);
   displayRow.addStretch();

   this.stfTargetControl = new NumericControl(this.optionsGroup);
   this.stfTargetControl.label.text = tr("Médiane cible STF :","STF target median:");
   this.stfTargetControl.label.minWidth = this.font.width(tr("Médiane cible STF :","STF target median:"))+8;
   this.stfTargetControl.setReal(true);
   this.stfTargetControl.setRange(0.05,0.5);
   this.stfTargetControl.setPrecision(2);
   this.stfTargetControl.enableFixedPrecision(true);
   this.stfTargetControl.slider.setRange(5,50);
   this.stfTargetControl.slider.stepSize=1;
   this.stfTargetControl.slider.pageSize=1;
   this.stfTargetControl.sliderValueToControl=function(tick){return Math.round(clamp(tick,5,50))/100;};
   this.stfTargetControl.controlValueToSlider=function(value){return clamp(Math.round(value*100),5,50);};
   this.stfTargetControl.setValue(P.stfTargetMedian);
   this.stfTargetControl.toolTip=tr(
      "Luminosité de l'affichage : 0,05 à 0,50 par pas de 0,01. Défaut 0,25. La cible porte sur les statistiques de référence de la STF ; elle ne déplace pas le pied des histogrammes DATA et ne modifie aucun pixel.",
      "Display brightness: 0.05 to 0.50 in 0.01 steps. Default 0.25. The target applies to the STF reference statistics; it does not shift DATA histogram feet or change any pixel.");
   this.stfTargetControl.onValueUpdated=function(value)
   {
      if ( self.updating ) return;
      P.stfTargetMedian=stfTargetValue(value);
      self.stfTargetControl.setValue(P.stfTargetMedian);
      self.schedulePreview();
   };

   this.stfLinkControl = new NumericControl(this.optionsGroup);
   this.stfLinkControl.label.text=tr("Liaison STF (%) :","STF link (%) :");
   this.stfLinkControl.label.minWidth=this.stfTargetControl.label.minWidth;
   this.stfLinkControl.setReal(false);
   this.stfLinkControl.setRange(0,100);
   this.stfLinkControl.slider.setRange(0,100);
   this.stfLinkControl.slider.stepSize=1;
   this.stfLinkControl.slider.pageSize=1;
   this.stfLinkControl.sliderValueToControl=function(tick){return Math.round(clamp(tick,0,100));};
   this.stfLinkControl.controlValueToSlider=function(value){return Math.round(clamp(value,0,100));};
   this.stfLinkControl.setValue(P.stfLink);
   this.stfLinkControl.toolTip=tr(
      "0 % : STF indépendante R/G/B. 100 % : une STF commune. Entre les deux : liaison progressive des statistiques d'affichage. Affecte l'équilibre apparent des couleurs, jamais les coefficients ni les pixels exportés.",
      "0%: independent R/G/B STFs. 100%: one shared STF. In between: progressively linked display statistics. Affects apparent color balance, never coefficients or exported pixels.");
   this.stfLinkControl.onValueUpdated=function(value)
   {
      if ( self.updating ) return;
      P.stfLink=Math.round(clamp(safeNumber(value,100),0,100));
      self.stfLinkControl.setValue(P.stfLink);
      self.updateDisplayControls();
      self.schedulePreview();
   };

   for ( let control of [this.stfTargetControl,this.stfLinkControl] )
      for ( let direction of [-1,1] )
      {
         let button=new ToolButton(control);
         button.text=direction<0 ? "−" : "+";
         button.setScaledFixedSize(20,20);
         button.toolTip=tr("Un cran d'affichage STF.","One STF display step.");
         button.onClick=function()
         {
            control.evaluate();
            var tick=clamp(control.controlValueToSlider(control.value)+direction,control.slider.minValue,control.slider.maxValue);
            var value=control.sliderValueToControl(tick);
            if ( value!=control.value ) { control.setValue(value);control.onValueUpdated(value); }
         };
         control.sizer.add(button);
         if ( direction<0 ) control.decreaseButton=button; else control.increaseButton=button;
      }

   this.previewSizeCombo = new ComboBox( this.advancedGroup );
   for ( var i = 0; i < PREVIEW_SIZES.length; ++i )
      this.previewSizeCombo.addItem( PREVIEW_SIZES[i] + " px" );
   this.previewSizeCombo.currentItem = P.previewSizeIndex;
   this.previewSizeCombo.onItemSelected = function( idx )
   {
      P.previewSizeIndex = idx;
      CACHE = null;
      self.previewDirty = true;
      self.timer.stop();
      self.statusLabel.text = tr( "<b><font color=\"#cc2020\">Qualité modifiée : préparer/rafraîchir le preview.</font></b>", "<b><font color=\"#cc2020\">Quality changed: prepare/refresh the preview.</font></b>" );
   };

   var os = new VerticalSizer;
   os.margin = 6;
   os.spacing = 5;
   var modeRow = new HorizontalSizer;
   modeRow.spacing = 5;
   var modeLab = new Label( this.optionsGroup ); modeLab.text = tr( "Données :", "Data:" );
   modeRow.add( modeLab ); modeRow.add( this.modeCombo ); modeRow.addStretch();
   var qRow = new HorizontalSizer;
   qRow.spacing = 5;
   var qLab = new Label( this.advancedGroup ); qLab.text = tr( "Preview :", "Preview:" );
   qRow.add( qLab ); qRow.add( this.previewSizeCombo ); qRow.addStretch();
   os.add( modeRow );
   os.add( this.backgroundCheck );
   os.add( this.floorTargetControl );
   os.add( displayRow );
   os.add( this.stfTargetControl );
   os.add( this.stfLinkControl );
   os.add( this.advancedCheck );
   var advancedSizer = new VerticalSizer;
   advancedSizer.margin = 6;
   advancedSizer.spacing = 5;
   for ( var c = 0; c < 3; ++c )
      advancedSizer.add(this.offsetControls[c]);
   advancedSizer.add( qRow );
   this.advancedGroup.sizer = advancedSizer;
   os.add( this.advancedGroup );
   this.optionsGroup.sizer = os;

   // Histogram ---------------------------------------------------------------
   this.histGroup = new GroupBox( this );
   this.histGroup.title = tr( "Histogramme DATA de sortie", "Output DATA histogram" );
   this.histGroup.toolTip = tr(
      "<p>Données après le mixage, la normalisation de sortie et, en non-linéaire, le gamma des tons moyens. La STF ne modifie que l’affichage.</p><p>Les courbes du preview sont une estimation issue des pixels moyennés. Après la création, l’histogramme compte tous les pixels de l’image finale.</p>",
      "<p>Data after mixing, output normalization and, in nonlinear mode, midtone gamma. STF only affects the display.</p><p>Preview curves are estimated from averaged pixels. After creation, the histogram counts every final-image pixel.</p>" );
   this.histControl = new HistogramControl( this.histGroup );
   this.histModeCombo = new ComboBox( this.histGroup );
   [ "RGB", "R", "G", "B", "L" ].forEach( function( x ) { self.histModeCombo.addItem( x ); } );
   this.histModeCombo.currentItem = P.histMode;
   this.histModeCombo.onItemSelected = function( idx )
   {
      P.histMode = idx;
      self.histControl.setMode( idx );
   };
   this.histScaleCombo = new ComboBox( this.histGroup );
   [ tr( "Linéaire", "Linear" ), tr( "Logarithmique", "Logarithmic" ), tr( "Racine carrée (√)", "Square root (√)" ), tr( "Carrée (x²)", "Square (x²)" ) ].forEach( function( label )
   {
      self.histScaleCombo.addItem( label );
   } );
   this.histScaleCombo.currentItem = P.histScale;
   this.histScaleCombo.toolTip =
      tr( "<p>Échelle verticale des effectifs : linéaire, logarithme, racine carrée ou carré.</p>", "<p>Vertical count scale: linear, logarithmic, square root or square.</p>" ) +
      tr( "<p>Modifie seulement la hauteur des courbes. Les données, l'axe horizontal, ", "<p>Only changes the height of the curves. The data, horizontal axis, " ) +
      tr( "le clipping et le STF ne sont pas modifiés.</p>", "clipping and STF are unchanged.</p>" );
   this.histScaleCombo.onItemSelected = function( idx )
   {
      P.histScale = idx;
      self.histControl.setScale( idx );
   };
   this.histZoomCombo = new ComboBox( this.histGroup );
   HIST_ZOOMS.forEach( function( zoom ) { self.histZoomCombo.addItem( "×" + zoom ); } );
   this.histZoomCombo.toolTip =
      tr( "<p>Zoom horizontal du DATA : ×10 affiche une largeur de 0,1.</p>", "<p>Horizontal DATA zoom: ×10 displays a width of 0.1.</p>" ) +
      tr( "<p>Utilisez Début pour déplacer la fenêtre. Indépendant de l'échelle verticale et du STF.</p>", "<p>Use Start to move the visible interval. Independent of the vertical scale and STF.</p>" );
   this.histStartControl = new NumericEdit( this.histGroup );
   this.histStartControl.label.text = tr( "Début :", "Start:" );
   this.histStartControl.setReal( true );
   this.histStartControl.setPrecision( 4 );
   this.histStartControl.enableFixedPrecision( true );
   this.histStartControl.toolTip = tr( "Borne gauche de la fenêtre du DATA. Par exemple : 0,0200 à ×10 affiche 0,0200 → 0,1200.", "Left edge of the DATA interval. Example: 0.0200 at ×10 displays 0.0200 → 0.1200." );
   this.histZoomCombo.onItemSelected = function( idx )
   {
      self.updateHistogramViewport( idx, P.histStart );
   };
   this.histStartControl.onValueUpdated = function( value )
   {
      self.updateHistogramViewport( P.histZoomIndex, value );
   };
   this.updateHistogramViewport( P.histZoomIndex, P.histStart );
   this.clipLabel = new Label( this.histGroup );
   this.clipLabel.wordWrapping = true;
   this.clipLabel.setMinHeight(this.logicalPixelsToPhysical(64));
   this.clipLabel.text = tr( "Sortie : aucun preview calculé.", "Output: no preview calculated." );
   var hs = new VerticalSizer;
   hs.margin = 6;
   hs.spacing = 4;
   var scaleRow = new HorizontalSizer;
   scaleRow.spacing = 5;
   var scaleLabel = new Label( this.histGroup );
   scaleLabel.text = tr( "Échelle verticale :", "Vertical scale:" );
   var channelLabel = new Label( this.histGroup );
   channelLabel.text = tr( "Canal :", "Channel:" );
   scaleRow.add( scaleLabel );
   scaleRow.add( this.histScaleCombo );
   scaleRow.addStretch();
   scaleRow.add( channelLabel );
   scaleRow.add( this.histModeCombo );
   hs.add( scaleRow );
   var zoomRow = new HorizontalSizer;
   zoomRow.spacing = 5;
   var zoomLabel = new Label( this.histGroup );
   zoomLabel.text = tr( "Zoom horizontal :", "Horizontal zoom:" );
   var labelWidth = Math.max(this.font.width(scaleLabel.text),this.font.width(zoomLabel.text));
   scaleLabel.minWidth = labelWidth;
   zoomLabel.minWidth = labelWidth;
   zoomRow.add( zoomLabel );
   zoomRow.add( this.histZoomCombo );
   zoomRow.addSpacing( 8 );
   zoomRow.add( this.histStartControl );
   zoomRow.addStretch();
   hs.add( zoomRow );
   hs.add( this.histControl, 100 );
   hs.add( this.clipLabel );
   this.histGroup.sizer = hs;

   // Matrix ------------------------------------------------------------------
   this.matrixGroup = new GroupBox( this );
   this.matrixGroup.title = tr( "Matrice 6 → 3", "6 → 3 matrix" );
   this.weightControls = [ [], [], [] ];
   this.sumLabels = [];
   var ms = new HorizontalSizer;
   ms.margin = 6;
   ms.spacing = 6;

   for ( let o = 0; o < 3; ++o )
   {
      let box = new GroupBox( this.matrixGroup );
      box.title = OUTPUT_NAMES[o] + tr( " final", " output" );
      let vs = new VerticalSizer;
      vs.margin = 5;
      vs.spacing = 2;
      for ( let s = 0; s < 6; ++s )
      {
         let nc = new NumericControl( box );
         nc.label.text = SOURCE_NAMES[s];
         nc.label.minWidth = this.font.width( "OIII" ) + 8;
         nc.setReal( true );
         nc.setRange( 0.0, 3.0 );
         nc.setPrecision( 2 );
         nc.enableFixedPrecision( true );
         nc.sliderValueToControl = function( tick )
         {
            return clamp( Math.round(tick), 0, 300 )/100;
         };
         nc.controlValueToSlider = function( value )
         {
            return clamp( Math.round(value*100), 0, 300 );
         };
         nc.slider.setRange( 0, 300 );
         nc.slider.stepSize = 1;
         nc.slider.pageSize = 1;
         nc.setValue( P.weights[o][s] );
         nc.onValueUpdated = function( value )
         {
            if ( self.updating ) return;
            value = coefficientValue(value);
            P.weights[o][s] = value;
            if ( nc.value != value ) nc.setValue(value);
            self.updateSums();
            self.updatePresetFromMatrix();
            self.schedulePreview();
         };
         // Integer hundredths keep every click exact, including after typing.
         nc.stepCoefficient = function( direction )
         {
            if ( self.updating || self.rendering || self.checkingPreviewRange ) return;
            this.evaluate();
            var tick = clamp( Math.round(this.value*100) + (direction < 0 ? -1 : 1), 0, 300 );
            var value = tick/100;
            if ( value != this.value )
            {
               this.setValue( value );
               if ( this.onValueUpdated ) this.onValueUpdated( value );
            }
         };
         for ( let direction of [ -1, 1 ] )
         {
            let button = new ToolButton( nc );
            button.text = direction < 0 ? "−" : "+";
            button.setScaledFixedSize( 22, 22 );
            button.toolTip = (direction < 0 ? tr("Diminuer","Decrease") : tr("Augmenter","Increase")) +
               " " + SOURCE_NAMES[s] + " → " + OUTPUT_NAMES[o] +
               tr(" de 0,01 par clic (0 à 3,00)."," by 0.01 per click (0 to 3.00).");
            button.onClick = function() { nc.stepCoefficient(direction); };
            nc.sizer.add(button);
            if ( direction < 0 ) nc.decreaseButton = button;
            else nc.increaseButton = button;
         }
         nc.slider.toolTip = tr(
            "Glisser pour un réglage rapide ; les boutons − et + donnent un pas exact de 0,01 par clic.",
            "Drag for a quick adjustment; the − and + buttons give one exact 0.01 step per click." );
         this.weightControls[o][s] = nc;
         vs.add( nc );
      }
      let sl = new Label( box );
      sl.textAlignment = TextAlignment.Right | TextAlignment.VertCenter;
      this.sumLabels[o] = sl;
      vs.add( sl );
      box.sizer = vs;
      ms.add( box, 100 );
   }
   this.matrixGroup.sizer = ms;

   // Presets -----------------------------------------------------------------
   this.presetCombo = new ComboBox( this );
   [ "SHO", "HOO", "RGB", "SHORGB 80/20", "HOORGB 80/20", tr("Zéro","Zero"),
     "HαRGB", "Hα–OIII–RGB", tr("HOO direct","Direct HOO"), "HSO", "HOS" ]
      .forEach(function(name) { self.presetCombo.addItem(name); });
   for ( var palette of DYNAMIC_PALETTES )
      this.presetCombo.addItem(tr(palette.french,palette.english));
   this.presetCombo.addItem(tr("Personnalisé / Matrice","Custom / Matrix"));
   this.presetButton = new PushButton( this );
   this.presetButton.text = tr( "Charger preset", "Load preset" );
   this.presetButton.onClick = function() { self.applyPreset( self.presetCombo.currentItem ); };
   this.presetCombo.toolTip = tr(
      "FORAXX SHO (SII, Ha, OIII) et FORAXX HOO (Ha, OIII) utilisent des couches déjà étirées en mode Non-linéaire. Charger preset prépare leur aperçu et applique leur finition réglable. Personnalisé / Matrice retrouve la matrice précédente.",
      "FORAXX SHO (SII, Ha, OIII) and FORAXX HOO (Ha, OIII) use already stretched channels in Nonlinear mode. Load preset prepares their preview and applies the adjustable finish. Custom / Matrix returns to the previous matrix." );
   this.presetCombo.onItemSelected = function( index )
   {
      self.updatePresetButton();
      if ( P.mode != 1 && index >= FIRST_DYNAMIC_PRESET && index < PRESET_CUSTOM )
         self.statusLabel.text = tr("Choisir Données → Non-linéaire pour charger cette palette.",
                                    "Select Data → Nonlinear to load this palette.");
   };


   this.autoSHOButton = new PushButton( this );
   this.autoSHOButton.text = "Auto SHO";
   this.autoSHOButton.setScaledFixedWidth( 78 );
   this.autoSHOButton.toolTip =
      tr( "<p>Crée une base SII→R, Ha→G, OIII→B en remplaçant la matrice actuelle.</p>", "<p>Creates an SII→R, Ha→G, OIII→B base, replacing the current matrix.</p>" ) +
      tr( "<p>Équilibre le signal entre le pied et le percentile 90, avec trois coefficients entre 0,2 et 2,5.</p>", "<p>Balances the signal between the histogram foot and the 90th percentile, with three coefficients between 0.2 and 2.5.</p>" ) +
      tr( "<p>Active le pied protégé à 0,0500, remet les offsets manuels à 0 ", "<p>Enables the protected foot at 0.0500, resets manual offsets to 0 " ) +
      tr( "et active la STF commune (liaison 100 %).</p>", "and enables a shared STF (100% link).</p>" );
   this.autoSHOButton.onClick = function()
   {
      self.timer.stop();
      self.syncIds();
      self.autoSHOButton.enabled = false;
      try
      {
         var sho = [ [1,0,0,0,0,0], [0,1,0,0,0,0], [0,0,1,0,0,0] ];
         var cache = buildPreviewCache( self, false, sho );
         var result = calculateAutoSHO( cache );
         // Apply only after all three sources have passed validation.
         P.dynamicPalette = "";
         P.backgroundNormalization = true;
         P.histFloorTarget = 0.05;
         P.offsetsCoarse = [ 0, 0, 0 ];
         P.offsetsFine = [ 0, 0, 0 ];
         P.linearDisplayMode = 0;
         P.stfLink = 100;
         self.setMatrix( result.weights, false );
         self.refreshControlsFromP();
         if ( P.previewAuto ) self.refreshPreview();
         else self.schedulePreview();
         self.statusLabel.text = format( tr( "Auto SHO : S %.2f · H %.2f · O %.2f — pied cible 0,0500", "Auto SHO: S %.2f · H %.2f · O %.2f — foot target 0.0500" ),
                                        result.coefficients[0], result.coefficients[1], result.coefficients[2] );
         if ( !P.previewAuto ) self.statusLabel.text += "<br/>" + self.manualPreviewMessage();
      }
      catch ( e )
      {
         self.statusLabel.text = tr( "<b><font color=\"#cc2020\">Auto SHO impossible : ", "<b><font color=\"#cc2020\">Auto SHO failed: " ) + errText( e ) + "</font></b>";
         showError( self, errText( e ) );
      }
      finally
      {
         self.autoSHOButton.enabled = true;
      }
   };

   // Preview -----------------------------------------------------------------
   this.previewBox = new PreviewBox( this );
   // The preview takes the remaining height after the palette and gamma panels.
   this.previewBox.setMinSize( this.logicalPixelsToPhysical( 700 ), this.logicalPixelsToPhysical( 160 ) );

   this.prepareButton = new PushButton( this );
   this.prepareButton.text = tr( "Préparer / Rafraîchir", "Prepare / Refresh" );
   this.prepareButton.toolTip = tr("Relit les couches sources et reconstruit les données de l’aperçu.",
                                  "Reads the source images again and rebuilds the preview data.");
   this.prepareButton.onClick = function() { self.preparePreview(true); };

   this.updatePreviewButton = new PushButton(this);
   this.updatePreviewButton.text = tr("Actualiser","Update");
   this.updatePreviewButton.toolTip = tr(
      "Applique les réglages actuels en réutilisant les sources préparées. Prépare les sources si nécessaire.",
      "Applies the current adjustments using cached source data. Prepares the sources if needed.");
   this.updatePreviewButton.onClick = function() { self.preparePreview(false); };

   this.previewUpdateCombo = new ComboBox(this);
   for ( var delay of PREVIEW_UPDATE_DELAYS )
   {
      var seconds = delay.toFixed(1);
      this.previewUpdateCombo.addItem(tr("Aperçu auto · " + seconds.replace(".",",") + " s",
                                         "Auto preview · " + seconds + " s"));
   }
   this.previewUpdateCombo.addItem(tr("Aperçu manuel","Manual preview"));
   this.previewUpdateCombo.currentItem = previewUpdateItem();
   this.previewUpdateCombo.toolTip = tr(
      "Le délai choisi démarre après le dernier réglage. En manuel, cliquer sur Actualiser.",
      "The selected delay starts after the last adjustment. In manual mode, click Update.");
   this.previewUpdateCombo.onItemSelected = function(index)
   {
      if ( self.updating || self.sourceIOBusy() || index < 0 || index > PREVIEW_UPDATE_DELAYS.length ) return;
      P.previewAuto = index < PREVIEW_UPDATE_DELAYS.length;
      if ( P.previewAuto ) P.previewDelay = PREVIEW_UPDATE_DELAYS[index];
      self.timer.stop();
      self.timer.interval = P.previewDelay;
      if ( self.previewDirty ) self.schedulePreview(P.previewAuto);
   };

   this.fitButton = new PushButton( this );
   this.fitButton.text = tr( "Ajuster", "Fit" );
   this.fitButton.onClick = function() { self.previewBox.zoomFit(); };

   this.oneButton = new PushButton( this );
   this.oneButton.text = tr( "100 % preview", "100% preview" );
   this.oneButton.toolTip = tr( "1 pixel du preview réduit = 1 pixel écran.", "1 reduced-preview pixel = 1 screen pixel." );
   this.oneButton.onClick = function() { self.previewBox.zoomOne(); };

   this.statusLabel = new Label( this );
   this.statusLabel.useRichText = true;
   this.statusLabel.wordWrapping = true;
   this.statusLabel.setFixedWidth(this.logicalPixelsToPhysical(252));
   this.statusLabel.textAlignment = TextAlignment.Right | TextAlignment.VertCenter;
   this.statusLabel.text = tr( "<b><font color=\"#cc2020\">Sélectionner les sources puis préparer le preview.</font></b>", "<b><font color=\"#cc2020\">Select the sources, then prepare the preview.</font></b>" );

   this.unlinkedWarningLabel = new Label( this );
   this.unlinkedWarningLabel.useRichText = true;
   this.unlinkedWarningLabel.wordWrapping = true;
   this.unlinkedWarningLabel.text = "";
   this.updateDisplayControls();

   this.foraxxFinishGroup = new GroupBox(this);
   this.foraxxFinishGroup.title = tr("Finition FORAXX","FORAXX finish");
   this.foraxxControls = {};
   var finishPanel = new HorizontalSizer;
   finishPanel.margin = 6;
   finishPanel.spacing = 8;
   var finishSliders = new VerticalSizer;
   finishSliders.spacing = 4;
   var finishRows = [new HorizontalSizer,new HorizontalSizer,new HorizontalSizer];
   for ( var row of finishRows )
   {
      row.spacing = 8;
      finishSliders.add(row);
   }
   finishPanel.add(finishSliders,100);
   var finishButtons = new VerticalSizer;
   finishButtons.spacing = 4;
   finishPanel.add(finishButtons);
   var finishLabelWidth = 0;
   for ( var setting of FORAXX_ADJUSTMENTS )
      finishLabelWidth = Math.max(finishLabelWidth,this.font.width(tr(setting.fr,setting.en))+4);
   var sliderIndex = 0;
   for ( let setting of FORAXX_ADJUSTMENTS )
   {
      let control = new NumericControl(this.foraxxFinishGroup);
      control.label.text = tr(setting.fr,setting.en);
      control.label.minWidth = finishLabelWidth;
      control.toolTip = tr(setting.helpFr,setting.helpEn);
      control.setReal(false);
      control.setRange(-setting.limit,setting.limit);
      control.sliderValueToControl = function(tick) { return foraxxAdjustmentValue(setting,tick-setting.limit,0); };
      control.controlValueToSlider = function(value) { return foraxxAdjustmentValue(setting,value,0)+setting.limit; };
      control.slider.setRange(0,2*setting.limit);
      control.slider.stepSize = 1;
      control.slider.pageSize = 5;
      control.slider.setScaledMinWidth(48);
      control.onValueUpdated = function(value)
      {
         if ( self.updating || self.sourceIOBusy() || P.dynamicPalette == "" ) return;
         var finish = P.foraxxFinishes[P.dynamicPalette];
         finish[setting.key] = foraxxAdjustmentValue(setting,value,0);
         if ( control.value != finish[setting.key] ) control.setValue(finish[setting.key]);
         self.schedulePreview();
      };
      this.foraxxControls[setting.key] = control;
      finishRows[Math.floor(sliderIndex/2)].add(control,100);
      ++sliderIndex;
   }
   this.foraxxAutoButton = new PushButton(this.foraxxFinishGroup);
   this.foraxxAutoButton.text = "Auto";
   this.foraxxAutoButton.toolTip = tr("Rétablir les réglages de départ de la palette.","Restore this palette’s starting adjustments.");
   this.foraxxAutoButton.onClick = function() { self.setForaxxFinish(DEFAULTS.foraxxFinishes[P.dynamicPalette]); };
   finishButtons.add(this.foraxxAutoButton);
   this.foraxxRawButton = new PushButton(this.foraxxFinishGroup);
   this.foraxxRawButton.text = tr("Brut","Raw");
   this.foraxxRawButton.toolTip = tr("Remettre la finition à zéro et le gamma à 1,00 pour retrouver FORAXX d’origine.",
                                   "Zero the finish and reset gamma to 1.00 to restore the original FORAXX mix.");
   this.foraxxRawButton.onClick = function()
   {
      self.resetMidtonesGamma();
      self.setForaxxFinish(FORAXX_RAW);
   };
   finishButtons.add(this.foraxxRawButton);
   this.foraxxFinishGroup.sizer = finishPanel;

   this.gammaGroup = new GroupBox(this);
   this.gammaGroup.title = tr("Gamma des tons moyens · non-linéaire","Midtone gamma · nonlinear");
   this.gammaGroup.toolTip = tr("Agit sur les pixels de sortie en non-linéaire, après le mixage et la normalisation.",
                               "Adjusts nonlinear output pixels after mixing and normalization.");
   var gammaRow = new HorizontalSizer;
   gammaRow.margin = 6;
   gammaRow.spacing = 8;
   this.gammaLinkCheck = new CheckBox(this.gammaGroup);
   this.gammaLinkCheck.text = tr("Lier R, V et B","Link R, G and B");
   this.gammaLinkCheck.toolTip = tr(
      "Au premier déliage, les canaux reprennent le gamma commun. Les valeurs communes et individuelles sont ensuite mémorisées séparément.",
      "The channels start at the common gamma the first time you unlink. Linked and individual settings are then remembered separately.");
   this.gammaLinkCheck.onCheck = function(checked)
   {
      if ( self.updating || self.sourceIOBusy() || P.mode != 1 ) return;
      self.commitMidtonesGamma();
      P.midtonesGamma.linked = checked;
      self.syncMidtonesGammaControls();
      self.schedulePreview();
   };
   gammaRow.add(this.gammaLinkCheck);
   this.gammaControls = [];
   var gammaLabels = [tr("Commun :","Common:"), "R", tr("V","G"), "B"];
   for ( let i = 0; i < gammaLabels.length; ++i )
   {
      let control = new NumericControl(this.gammaGroup);
      control.label.text = gammaLabels[i];
      control.setReal(true);
      control.setRange(MIDTONES_GAMMA_MIN_TICK/100,MIDTONES_GAMMA_MAX_TICK/100);
      control.setPrecision(2);
      control.enableFixedPrecision(true);
      control.sliderValueToControl = function(tick) { return midtonesGammaValue(tick/100,1); };
      control.controlValueToSlider = function(value) { return Math.round(midtonesGammaValue(value,1)*100); };
      control.slider.setRange(MIDTONES_GAMMA_MIN_TICK,MIDTONES_GAMMA_MAX_TICK);
      control.slider.stepSize = 1;
      control.slider.pageSize = 1;
      control.slider.setScaledMinWidth(64);
      control.toolTip = tr("Au-dessus de 1,00, les tons moyens s’éclaircissent. En dessous, ils s’assombrissent.",
                           "Above 1.00, midtones are brighter. Below 1.00, they are darker.");
      control.onValueUpdated = function(value)
      {
         if ( self.updating || self.sourceIOBusy() || P.mode != 1 ) return;
         var gamma = P.midtonesGamma;
         if ( gamma.linked != (i == 0) ) return;
         var adjusted = midtonesGammaValue(value,1);
         if ( i == 0 ) gamma.common = adjusted;
         else
         {
            gamma.channels = independentMidtonesGamma();
            gamma.channels[i-1] = adjusted;
         }
         if ( control.value != adjusted ) control.setValue(adjusted);
         self.schedulePreview();
      };
      this.gammaControls.push(control);
      gammaRow.add(control,100);
   }
   this.gammaResetButton = new PushButton(this.gammaGroup);
   this.gammaResetButton.text = tr("1,00","1.00");
   this.gammaResetButton.toolTip = tr("Remettre tous les gammas à 1,00.","Reset all gamma values to 1.00.");
   this.gammaResetButton.onClick = function() { self.resetMidtonesGamma(); };
   gammaRow.add(this.gammaResetButton);
   this.neutralProtectionControl = new NumericControl(this.gammaGroup);
   this.neutralProtectionControl.label.text = tr("Protection des neutres (%) :","Neutral protection (%):");
   this.neutralProtectionControl.setReal(false);
   this.neutralProtectionControl.setRange(0,100);
   this.neutralProtectionControl.slider.setRange(0,100);
   this.neutralProtectionControl.slider.stepSize = 1;
   this.neutralProtectionControl.slider.pageSize = 5;
   this.neutralProtectionControl.toolTip = tr(
      "Avec des gammas déliés, rapproche leurs effets sur les pixels peu saturés. À 100 %, un pixel gris reste gris.",
      "With unlinked gamma, brings the channel adjustments together on low-saturation pixels. At 100%, gray remains gray.");
   this.neutralProtectionControl.onValueUpdated = function(value)
   {
      if ( self.updating || self.sourceIOBusy() || P.mode != 1 || P.midtonesGamma.linked ) return;
      P.midtonesGamma.neutralProtection = neutralProtectionValue(value);
      self.neutralProtectionControl.setValue(P.midtonesGamma.neutralProtection);
      self.schedulePreview();
   };
   var gammaSizer = new VerticalSizer;
   gammaSizer.margin = 6;
   gammaSizer.spacing = 4;
   gammaRow.margin = 0;
   gammaSizer.add(gammaRow);
   gammaSizer.add(this.neutralProtectionControl);
   this.gammaGroup.sizer = gammaSizer;

   var pr = new HorizontalSizer;
   pr.spacing = 5;
   pr.add( this.prepareButton ); pr.add( this.updatePreviewButton );
   pr.add( this.previewUpdateCombo ); pr.add( this.fitButton ); pr.add( this.oneButton );
   pr.addStretch(); pr.add( this.statusLabel );

   var presetRow = new HorizontalSizer;
   presetRow.spacing = 5;
   var pLab = new Label( this ); pLab.text = tr( "Preset :", "Preset:" );
   presetRow.add( pLab ); presetRow.add( this.presetCombo ); presetRow.add( this.presetButton );
   presetRow.add( this.autoSHOButton ); presetRow.addStretch();

   var personalRow = new HorizontalSizer;
   personalRow.spacing = 5;
   var personalLabel = new Label(this);
   personalLabel.text = tr("Préréglages perso :","Personal presets:");
   this.personalPresetCombo = new ComboBox(this);
   this.personalPresetCombo.setScaledFixedWidth(140);
   this.personalPresetCombo.onItemSelected = function() { self.updatePersonalPresetButtons(); };
   this.loadPersonalPresetButton = new PushButton(this);
   this.loadPersonalPresetButton.text = tr("Charger","Load");
   this.loadPersonalPresetButton.onClick = function() { self.applyPersonalPreset(); };
   this.savePersonalPresetButton = new PushButton(this);
   this.savePersonalPresetButton.text = tr("Enregistrer…","Save…");
   this.savePersonalPresetButton.onClick = function() { self.savePersonalPreset(); };
   this.personalPresets = [];
   try { this.refreshPersonalPresets(""); }
   catch ( e ) { this.statusLabel.text = sourceHtml(errText(e)); }
   personalRow.add(personalLabel);
   personalRow.add(this.personalPresetCombo);
   personalRow.add(this.loadPersonalPresetButton);
   personalRow.add(this.savePersonalPresetButton);
   personalRow.addStretch();

   // Left / right columns ----------------------------------------------------
   this.leftColumn = new Control( this );
   var ls = new VerticalSizer;
   ls.spacing = 6;
   ls.add( this.sourcesGroup );
   ls.add( this.optionsGroup );
   ls.add( this.histGroup, 100 );
   ls.add( presetRow );
   ls.add( personalRow );
   this.leftColumn.sizer = ls;
   this.leftColumn.setMinWidth( this.logicalPixelsToPhysical( 430 ) );

   this.rightColumn = new Control( this );
   var rs = new VerticalSizer;
   rs.spacing = 6;
   rs.add( pr );
   rs.add( this.unlinkedWarningLabel );
   rs.add( this.foraxxFinishGroup );
   rs.add( this.gammaGroup );
   rs.add( this.previewBox, 100 );
   rs.add( this.matrixGroup );
   this.rightColumn.sizer = rs;

   var mainRow = new HorizontalSizer;
   mainRow.spacing = 8;
   mainRow.add( this.leftColumn );
   mainRow.add( this.rightColumn, 100 );

   // Bottom buttons ----------------------------------------------------------
   this.newInstanceButton = new ToolButton( this );
   this.newInstanceButton.icon = this.scaledResource( ":/process-interface/new-instance.png" );
   this.newInstanceButton.setScaledFixedSize( 24, 24 );
   this.newInstanceButton.toolTip =
      tr( "Nouvelle instance : glisser sur le bureau PixInsight pour mémoriser les sources et réglages.", "New instance: drag to the PixInsight workspace to save the sources and settings." );
   this.newInstanceButton.onMousePress = function()
   {
      self.commitBackgroundControls();
      self.commitForaxxFinish();
      self.commitMidtonesGamma();
      this.hasFocus = true;
      this.pushed = false;
      self.syncIds();
      exportInstanceParameters();
      self.host.newInstance();
   };

   this.resetButton = new PushButton( this );
   this.resetButton.text = tr( "Réinitialiser", "Reset" );
   this.resetButton.onClick = function()
   {
      if ( self.sourceIOBusy() ) return;
      var wasDynamic = P.dynamicPalette != "";
      var ids = P.ids.slice(0), language = P.language, previewAuto = P.previewAuto;
      var previewDelay = P.previewDelay;
      P = cloneDefaults();
      P.ids = ids;
      P.language = language;
      P.previewAuto = previewAuto;
      P.previewDelay = previewDelay;
      self.refreshControlsFromP();
      if ( wasDynamic ) self.refreshPalettePreview();
      else self.schedulePreview();
   };

   this.applyButton = new PushButton( this );
   this.applyButton.text = tr( "Créer l'image finale", "Create final image" );
   this.applyButton.toolTip = tr(
      "<p>Calcule l'image finale depuis les sources originales. Les valeurs déjà dans [0,1] sont conservées.</p>" +
      "<p>Si nécessaire, une translation et une remise à l'échelle communes R/G/B ramènent la sortie dans [0,1], sans écrêtage. Elles s'appliquent après le mixage, le pied cible et les offsets, uniquement à l'image finale.</p>" +
      "<p>En non-linéaire, le gamma des tons moyens s’applique ensuite aux pixels exportés.</p>" +
      "<p>En mode linéaire, la STF du preview accompagne l'affichage de l'image créée ; aucun étirement n'est appliqué à ses pixels.</p>" +
      "<p>Le facteur et le décalage sont indiqués dans la console après le calcul.</p>",
      "<p>Renders the final image from the original sources. Values already in [0,1] are preserved.</p>" +
      "<p>If needed, a common R/G/B shift and scale bring the output into [0,1] without clipping. They apply after mixing, the foot target and offsets, to the final image only.</p>" +
      "<p>In nonlinear mode, midtone gamma is then applied to the exported pixels.</p>" +
      "<p>In linear mode the preview STF accompanies the created-image display; no stretch is applied to its pixels.</p>" +
      "<p>The scale and shift are reported in the console after rendering.</p>" );
   this.applyButton.onClick = function()
   {
      if ( self.rendering || self.checkingPreviewRange ) return;
      self.commitBackgroundControls();
      self.commitForaxxFinish();
      self.commitMidtonesGamma();
      self.syncIds();
      self.timer.stop();
      self.rendering = true;
      self.enabled = false;
      try
      {
         fullRender(self);
         if ( !P.previewAuto && self.previewDirty )
            self.statusLabel.text += "<br/>" + self.manualPreviewMessage();
         saveSettings();
      }
      catch ( e )
      {
         showError(self,errText(e));
         self.statusLabel.text = tr("<b>Erreur de rendu.</b>","<b>Rendering error.</b>");
      }
      finally
      {
         self.enabled = true;
         self.rendering = false;
      }
   };

   this.closeButton = new PushButton( this );
   this.closeButton.text = tr( "Fermer", "Close" );
   this.closeButton.onClick = function()
   {
      if ( self.rendering || self.checkingPreviewRange ) return;
      self.commitBackgroundControls();
      self.commitForaxxFinish();
      self.commitMidtonesGamma();
      self.timer.stop();
      self.syncIds();
      saveSettings();
      self.host.ok();
   };

   var br = new HorizontalSizer;
   br.spacing = 6;
   br.add( this.newInstanceButton );
   br.add( this.resetButton );
   br.addStretch();
   br.add( this.applyButton );
   br.add( this.closeButton );

   this.sizer = new VerticalSizer;
   this.sizer.margin = 8;
   this.sizer.spacing = 6;
   this.sizer.add( headerRow );
   this.sizer.add( this.subtitleLabel );
   this.sizer.add( mainRow, 100 );
   this.sizer.add( br );

   // Deferred preview --------------------------------------------------------
   this.timer = new Timer;
   this.timer.periodic = false;
   this.timer.interval = P.previewDelay;
   this.timer.onTimeout = function()
   {
      if ( !P.previewAuto ) return;
      if ( self.sourceIOBusy() )
      {
         self.previewPending = true;
         return;
      }
      self.preparePreview(false);
   };

   this.updateSums();
   this.updatePresetFromMatrix();
   this.updatePaletteControls();
   this.advancedExpanded=!!P.showAdvanced;
   this.advancedGroup.visible=this.gammaGroup.visible=this.advancedExpanded;
   this.adjustToContents();
   this.compactSize={width:this.width,height:this.height};
}

captureEdits()
{
   this.syncIds();
   this.commitBackgroundControls();
   this.commitForaxxFinish();
   this.commitMidtonesGamma();
}

captureInterfaceState()
{
   return {
      sourceReportLines: this.sourceReportLines.slice(),
      sourceReportSummary: this.sourceReportSummary,
      bitmap: this.previewBox.bitmap,
      fit: this.previewBox.fit,
      zoom: this.previewBox.zoom,
      x: this.previewBox.horizontalScrollPosition,
      y: this.previewBox.verticalScrollPosition,
      lastMix: this.lastMix,
      previewDirty: this.previewDirty,
      presetItem: this.presetCombo.currentItem,
      personalPresetName: this.selectedPersonalPresetName(),
      windowWidth: this.width,
      windowHeight: this.height,
      compactWidth: this.advancedExpanded ? this.compactSize.width : this.width,
      compactHeight: this.advancedExpanded ? this.compactSize.height : this.height
   };
}

restoreInterfaceState( state )
{
   if ( state == null ) return;
   this.sourceReportLines = state.sourceReportLines || [];
   this.sourceReportSummary = state.sourceReportSummary || "";
   this.sourceDetailsButton.enabled = this.sourceReportLines.length > 0;
   this.compactSize = {
      width: safeNumber( state.compactWidth, this.compactSize.width ),
      height: safeNumber( state.compactHeight, this.compactSize.height )
   };
   this.presetCombo.currentItem = state.presetItem;
   this.updatePresetButton();
   var personalIndex = personalPresetIndex(this.personalPresets,state.personalPresetName);
   if ( personalIndex >= 0 ) this.personalPresetCombo.currentItem = personalIndex;
   this.updatePersonalPresetButtons();
   this.previewDirty = state.previewDirty !== false;
   if ( P.previewAuto && CACHE != null )
      this.preparePreview(false);
   else if ( state.bitmap != null )
   {
      this.lastMix = state.lastMix;
      this.previewBox.setBitmap( state.bitmap );
      if ( state.lastMix != null )
      {
         this.histControl.setData( state.lastMix.hist );
         this.setClipLabel( state.lastMix.low, state.lastMix.high, state.lastMix.n,
                           tr( "Ancienne sortie estimée", "Previous output estimate" ), state.lastMix.transform );
      }
      if ( P.previewAuto )
         this.statusLabel.text = tr("Préparer / Rafraîchir pour reprendre l’aperçu automatique.",
                                    "Prepare / Refresh to resume automatic preview.");
      else if ( this.previewDirty ) this.statusLabel.text = this.manualPreviewMessage();
      else this.statusLabel.text = tr("Aperçu manuel à jour.","Manual preview is up to date.");
   }
   this.previewBox.fit = state.fit;
   this.previewBox.zoom = state.zoom;
   if ( state.fit ) this.previewBox.zoomFit(); else this.previewBox.updateRange();
   if ( !state.fit )
   {
      this.previewBox.horizontalScrollPosition = state.x;
      this.previewBox.verticalScrollPosition = state.y;
   }
}

sourceIOBusy()
{
   return this.loadingSources || this.rendering || this.previewRefreshing || this.checkingPreviewRange;
}

invalidateSourcePreview()
{
   CACHE = null;
   if ( this.timer ) this.timer.stop();
   this.previewPending = false;
   this.previewDirty = true;
   this.lastMix = null;
   if ( this.previewBox ) this.previewBox.setBitmap(null);
   if ( this.histControl ) this.histControl.setData(zeroHist4());
   if ( this.clipLabel ) this.clipLabel.text = "";
   if ( this.statusLabel ) this.statusLabel.text = tr(
      "<b><font color=\"#cc2020\">Sources modifiées : préparer/rafraîchir le preview.</font></b>",
      "<b><font color=\"#cc2020\">Sources changed: prepare/refresh the preview.</font></b>");
}

updateSourceMetadata()
{
   var count = 0;
   for ( var s = 0; s < 6; ++s )
   {
      var view = findView(P.ids[s]);
      this.sourceClearButtons[s].enabled = view != null;
      if ( view == null )
      {
         this.sourceDimensions[s].text = "";
         this.sourceLists[s].toolTip = tr("Choisir une image ouverte ou utiliser le bouton dossier.","Select an open image or use the folder button.");
         this.sourceDimensions[s].toolTip = "";
         continue;
      }
      ++count;
      var image = view.image;
      this.sourceDimensions[s].text = image.width + " x " + image.height;
      var type = image.isColor ? tr("RGB - canal ","RGB - channel ") + SOURCE_NAMES[s] : tr("Monochrome","Monochrome");
      var tip = "<b>" + sourceHtml(view.id) + "</b><br/>" + type + " - " + image.width + " x " + image.height +
                "<br/>" + sourceHtml(view.window.filePath || tr("Image non enregistrée","Unsaved image"));
      this.sourceLists[s].toolTip = tip;
      this.sourceDimensions[s].toolTip = tip;
   }
   if ( this.sourceInfoLabel ) this.sourceInfoLabel.text = count + tr(" / 6 sources attribuées"," / 6 assigned sources");
}

refreshSourceLists()
{
   var previous = this.updating, changed = false;
   this.updating = true;
   try
   {
      for ( var s = 0; s < 6; ++s )
      {
         var view = findView(P.ids[s]);
         if ( view == null && P.ids[s] != "" ) { P.ids[s] = ""; changed = true; }
         this.sourceLists[s].getMainViews();
         this.sourceLists[s].currentView = view;
      }
   }
   finally { this.updating = previous; }
   this.updateSourceMetadata();
   if ( changed ) this.invalidateSourcePreview();
}

setSourceView( index, view )
{
   if ( this.sourceIOBusy() ) return false;
   if ( view != null && !view.isNull && !view.isMainView ) view = view.window.mainView;
   var id = view == null || view.isNull ? "" : view.id;
   var problem = sourceAssignmentProblem(id == "" ? null : view,index,P.ids);
   if ( problem ) throw new Error(problem);
   var changed = P.ids[index] != id;
   P.ids[index] = id;
   this.refreshSourceLists();
   if ( changed ) this.invalidateSourcePreview();
   return changed;
}

clearSourceAssignments()
{
   if ( this.sourceIOBusy() ) return;
   P.ids = ["","","","","",""];
   this.refreshSourceLists();
   this.invalidateSourcePreview();
}

recordSourceReport( lines, assigned )
{
   this.sourceReportLines = lines.slice();
   this.sourceReportSummary = format(tr("%d attribution(s) effectuée(s).","%d assignment(s) made."),assigned);
   this.sourceDetailsButton.enabled = lines.length > 0;
   var count = P.ids.filter(function(id) { return findView(id) != null; }).length;
   this.sourceInfoLabel.text = count + tr(" / 6 sources - "," / 6 sources - ") + assigned + tr(" nouvelle(s)"," new");
   this.sourceInfoLabel.toolTip = sourceHtml(this.sourceReportSummary) + "<br/>" + tr("Bilan : détails du dernier chargement.","Report: details of the last load.");
   console.writeln(TITLE + " " + VERSION + " - " + this.sourceReportSummary + "\n" + lines.join("\n"));
}

assignSourceCandidate( window, lines )
{
   if ( window == null || window.isNull ) return 0;
   var label = sourceWindowLabel(window);
   if ( sourceIsAuxiliary(window) )
   {
      lines.push(label + tr(" : carte auxiliaire ignorée."," : auxiliary map skipped."));
      return 0;
   }
   var image = window.mainView.image;
   if ( /^SHORGB_AIP_Mix\d*$/.test(window.mainView.id) )
   {
      lines.push(label + tr(" : résultat SHORGB-AIP ignoré ; sélection manuelle possible."," : SHORGB-AIP result skipped; manual selection is available."));
      return 0;
   }
   if ( !image.isColor && P.ids.indexOf(window.mainView.id) >= 0 ) return 0;
   var identity = image.isColor ? { index: 3, evidence: "RGB" } : sourceIdentity(window);
   if ( identity.index < 0 )
   {
      lines.push(label + (identity.index == -2 ? tr(" : filtre ambigu, attribution manuelle."," : ambiguous filter, assign manually.") : tr(" : filtre inconnu, attribution manuelle."," : unknown filter, assign manually.")));
      return 0;
   }
   var targets = image.isColor ? [3,4,5] : [identity.index];
   var assigned = [];
   for ( var index of targets )
   {
      var current = findView(P.ids[index]);
      if ( current != null )
      {
         if ( current.id != window.mainView.id )
            lines.push(label + " -> " + SOURCE_NAMES[index] + tr(" : emplacement occupé, conservé."," : occupied slot kept."));
         continue;
      }
      var problem = sourceAssignmentProblem(window.mainView,index,P.ids);
      if ( problem ) { lines.push(label + " : " + problem); continue; }
      P.ids[index] = window.mainView.id;
      assigned.push(SOURCE_NAMES[index]);
   }
   if ( assigned.length ) lines.push(label + " -> " + assigned.join(" / ") + " (" + identity.evidence + ")");
   return assigned.length;
}

runSourceImport( paths, targetIndex )
{
   if ( this.sourceIOBusy() ) return;
   var before = P.ids.join("\n"), lines = [], assigned = 0;
   this.timer.stop();
   this.loadingSources = true;
   this.enabled = false;
   try
   {
      if ( paths == null )
      {
         for ( var window of ImageWindow.windows ) assigned += this.assignSourceCandidate(window,lines);
      }
      else for ( var path of paths )
      {
         try
         {
            var opened = sourceWindowsForPath(path);
            SOURCE_IO.directory = File.extractDirectory(path) + "/";
            if ( opened.reused ) lines.push(path + tr(" : fichier déjà ouvert, réutilisé."," : already open, reused."));
            if ( targetIndex < 0 )
               for ( var window of opened.windows ) assigned += this.assignSourceCandidate(window,lines);
            else
            {
               var eligible = opened.windows.filter(function(w) { return w != null && !w.isNull && !sourceIsAuxiliary(w); });
               if ( eligible.length != 1 )
                  throw new Error(tr("Le fichier contient plusieurs images principales ou aucune : choisir une vue dans la liste.","The file contains several main images or none: choose a view from the list."));
               var view = eligible[0].mainView;
               var problem = sourceAssignmentProblem(view,targetIndex,P.ids);
               if ( problem ) throw new Error(problem);
               P.ids[targetIndex] = view.id;
               ++assigned;
               lines.push(sourceWindowLabel(eligible[0]) + " -> " + SOURCE_NAMES[targetIndex] + tr(" (choix manuel)"," (manual selection)"));
            }
         }
         catch ( e ) { lines.push(path + " : " + errText(e)); }
      }
   }
   finally
   {
      this.loadingSources = false;
      this.enabled = true;
      this.refreshSourceLists();
      if ( P.ids.join("\n") != before ) this.invalidateSourcePreview();
      else if ( P.previewAuto && this.previewDirty && CACHE != null ) this.schedulePreview();
   }
   if ( lines.length == 0 ) lines.push(tr("Aucune nouvelle attribution.","No new assignment."));
   this.recordSourceReport(lines,assigned);
}

chooseSourceFiles( targetIndex )
{
   if ( this.sourceIOBusy() ) return;
   var picker = new OpenFileDialog;
   picker.caption = TITLE + " - " + (targetIndex < 0 ? tr("Ouvrir des sources","Open sources") : SOURCE_NAMES[targetIndex]);
   picker.multipleSelections = targetIndex < 0;
   picker.loadImageFilters();
   if ( SOURCE_IO.directory ) picker.initialPath = SOURCE_IO.directory;
   if ( !picker.execute() ) return;
   var paths = targetIndex < 0 ? (picker.filePaths || picker.fileNames) : [picker.filePath || picker.fileName];
   this.runSourceImport(paths,targetIndex);
}

assignOpenSourceViews()
{
   this.runSourceImport(null,-1);
}

showSourceReport()
{
   var report = new Dialog;
   report.windowTitle = TITLE + tr(" - Bilan des sources"," - Source report");
   var summary = new Label(report);
   summary.text = this.sourceReportSummary;
   var content = new TextBox(report);
   content.readOnly = true;
   content.text = this.sourceReportLines.join("\n");
   content.setScaledMinSize(760,360);
   var close = new PushButton(report);
   close.text = tr("Fermer","Close");
   close.onClick = function() { report.ok(); };
   var buttons = new HorizontalSizer;
   buttons.addStretch();
   buttons.add(close);
   report.sizer = new VerticalSizer;
   report.sizer.margin = 8;
   report.sizer.spacing = 6;
   report.sizer.add(summary);
   report.sizer.add(content,100);
   report.sizer.add(buttons);
   report.adjustToContents();
   report.execute();
}


syncIds()
{
   for ( var s = 0; s < 6; ++s )
   {
      var v = this.sourceLists[s].currentView;
      P.ids[s] = ( v == null || v.isNull ) ? "" : v.id;
   }
}

updatePresetFromMatrix()
{
   var palette = dynamicPaletteById(P.dynamicPalette);
   var index = palette ? FIRST_DYNAMIC_PRESET + DYNAMIC_PALETTES.indexOf(palette) :
                         presetIndexForMatrix(P.weights);
   this.presetCombo.currentItem = index;
   this.updatePresetButton();
}

updatePresetButton()
{
   var index = this.presetCombo.currentItem;
   var dynamic = index >= FIRST_DYNAMIC_PRESET && index < PRESET_CUSTOM;
   this.presetButton.enabled = (index >= 0 && index < PRESET_CUSTOM && (!dynamic || P.mode == 1)) ||
                               (index == PRESET_CUSTOM && P.dynamicPalette != "");
   this.presetButton.toolTip = dynamic && P.mode != 1 ?
      tr("Choisir Données → Non-linéaire pour accéder à cette palette.",
         "Select Data → Nonlinear to use this palette.") : "";
}

selectedPersonalPresetName()
{
   var preset = this.personalPresets[this.personalPresetCombo.currentItem];
   return preset ? preset.name : "";
}

updatePersonalPresetButtons()
{
   var name = this.selectedPersonalPresetName();
   this.loadPersonalPresetButton.enabled = name != "";
   this.personalPresetCombo.toolTip = name;
}

refreshPersonalPresets( selectedName )
{
   this.personalPresets = readPersonalPresets();
   this.personalPresetCombo.clear();
   for ( var preset of this.personalPresets ) this.personalPresetCombo.addItem(preset.name);
   this.personalPresetCombo.enabled = this.personalPresets.length > 0;
   if ( this.personalPresets.length )
      this.personalPresetCombo.currentItem = Math.max(0,personalPresetIndex(this.personalPresets,selectedName));
   else
      this.personalPresetCombo.addItem(tr("Aucun préréglage","No presets"));
   this.updatePersonalPresetButtons();
}

savePersonalPreset()
{
   if ( this.sourceIOBusy() ) return;
   this.commitBackgroundControls();
   this.commitForaxxFinish();
   this.commitMidtonesGamma();
   var selected = this.selectedPersonalPresetName();
   try
   {
      var name = askPersonalPresetName(selected);
      if ( !name ) return;
      var presets = readPersonalPresets(), replace = personalPresetIndex(presets,name) >= 0;
      if ( replace )
      {
         var prompt = format(tr("Remplacer le préréglage « %s » ?","Replace the preset “%s”?"),sourceHtml(name));
         if ( new MessageBox(prompt,TITLE,StdIcon.Question,StdButton.Yes,StdButton.No).execute() != StdButton.Yes )
            return;
      }
      writePersonalPreset(name,replace);
      this.refreshPersonalPresets(name);
      this.statusLabel.text = tr("Préréglage enregistré : ","Preset saved: ") + sourceHtml(name);
   }
   catch ( e ) { showError(this,sourceHtml(errText(e))); }
}

applyPersonalPreset()
{
   if ( this.sourceIOBusy() ) return;
   var name = this.selectedPersonalPresetName();
   if ( !name ) return;
   try
   {
      this.refreshPersonalPresets(name);
      var index = personalPresetIndex(this.personalPresets,name);
      if ( index < 0 ) throw new Error(tr("Préréglage introuvable.","Preset not found."));
      restoreMixSettings(this.personalPresets[index].settings);
      this.refreshControlsFromP();
      if ( P.previewAuto ) this.preparePreview(false);
      else this.schedulePreview();
   }
   catch ( e ) { showError(this,sourceHtml(errText(e))); }
}

updatePaletteControls()
{
   var matrixActive = P.dynamicPalette == "";
   this.matrixGroup.enabled = matrixActive;
   this.backgroundCheck.enabled = matrixActive;
   this.floorTargetControl.enabled = matrixActive && P.backgroundNormalization;
   for ( var c = 0; c < 3; ++c ) this.offsetControls[c].enabled = matrixActive;
   this.foraxxFinishGroup.visible = !matrixActive;
   if ( !matrixActive ) this.syncForaxxFinishControls();
   this.syncMidtonesGammaControls();
   this.updateDisplayControls();
}

syncForaxxFinishControls()
{
   var finish = P.foraxxFinishes[P.dynamicPalette];
   var updating = this.updating;
   this.updating = true;
   try
   {
      for ( var setting of FORAXX_ADJUSTMENTS )
         this.foraxxControls[setting.key].setValue(finish[setting.key]);
   }
   finally { this.updating = updating; }
}

setForaxxFinish( finish )
{
   if ( P.dynamicPalette == "" || this.sourceIOBusy() ) return;
   P.foraxxFinishes[P.dynamicPalette] = Object.assign({},finish);
   this.syncForaxxFinishControls();
   this.schedulePreview();
}

commitBackgroundControls()
{
   if ( P.dynamicPalette != "" ) return;
   this.floorTargetControl.evaluate();
   for ( var control of this.offsetControls ) control.totalControl.evaluate();
}

commitForaxxFinish()
{
   if ( P.dynamicPalette != "" )
      for ( var setting of FORAXX_ADJUSTMENTS ) this.foraxxControls[setting.key].evaluate();
}

syncMidtonesGammaControls()
{
   var gamma = P.midtonesGamma, channels = independentMidtonesGamma();
   var updating = this.updating;
   this.updating = true;
   try
   {
      this.gammaGroup.enabled = P.mode == 1;
      this.gammaLinkCheck.checked = gamma.linked;
      this.gammaControls[0].visible = gamma.linked;
      this.gammaControls[0].setValue(gamma.common);
      this.neutralProtectionControl.visible = !gamma.linked;
      this.neutralProtectionControl.setValue(gamma.neutralProtection);
      for ( var channel = 0; channel < 3; ++channel )
      {
         this.gammaControls[channel+1].visible = !gamma.linked;
         this.gammaControls[channel+1].setValue(channels[channel]);
      }
   }
   finally { this.updating = updating; }
}

commitMidtonesGamma()
{
   if ( P.mode != 1 || !P.showAdvanced ) return;
   if ( P.midtonesGamma.linked ) this.gammaControls[0].evaluate();
   else
   {
      for ( var channel = 1; channel <= 3; ++channel ) this.gammaControls[channel].evaluate();
      this.neutralProtectionControl.evaluate();
   }
}

resetMidtonesGamma()
{
   if ( this.sourceIOBusy() ) return;
   P.midtonesGamma.common = 1;
   P.midtonesGamma.channels = null;
   this.syncMidtonesGammaControls();
   this.schedulePreview();
}

updateAdvancedVisibility()
{
   var expanded = !!P.showAdvanced;
   this.advancedCheck.checked = expanded;
   if ( expanded == this.advancedExpanded )
   {
      this.advancedGroup.visible = expanded;
      this.gammaGroup.visible = expanded;
      return;
   }
   var host=this.host;
   if(expanded)this.compactSize={width:host.width,height:host.height};
   this.advancedExpanded=expanded;
   this.advancedGroup.visible=this.gammaGroup.visible=expanded;
   if(host.active!==this || !host.visible)return;
   if(expanded) {
      host.adjustToContents();
      host.resize(Math.max(host.width,this.compactSize.width),Math.max(host.height,this.compactSize.height));
   } else host.resize(this.compactSize.width,this.compactSize.height);
}

updateDisplayControls()
{
   var palette=dynamicPaletteById(P.dynamicPalette);
   var usesSTF=P.mode==0 && P.linearDisplayMode!=2;
   this.linearDisplayCombo.enabled=P.mode==0;
   this.displayLabel.text=P.mode==0 ? tr("Affichage linéaire :","Linear display:") : tr("Affichage : Direct","Display: Direct");
   this.stfTargetControl.enabled=usesSTF;
   this.stfLinkControl.enabled=usesSTF;
   this.unlinkedWarningLabel.visible=usesSTF || palette != null;
   if ( palette )
   {
      var layers = palette.used[0] ? "SII, Ha, OIII" : "Ha, OIII";
      this.unlinkedWarningLabel.text = "<b>" + tr(palette.french,palette.english) + "</b> · " +
         tr("Couches déjà étirées : ","Already stretched channels: ") + layers +
         tr(". Matrice, pied et offsets suspendus.", ". Matrix, histogram foot and offsets suspended.");
      return;
   }
   this.unlinkedWarningLabel.text = usesSTF && P.stfLink<100 ?
      tr("<b><font color=\"#b35a08\">Liaison STF &lt; 100 % : équilibre apparent des couleurs modifié.</font></b> La même STF accompagne l'image créée ; ses pixels restent linéaires.",
         "<b><font color=\"#b35a08\">STF link &lt; 100%: apparent color balance is modified.</font></b> The same STF accompanies the created image; its pixels remain linear.") :
      tr("STF d'affichage uniquement, transmise à l'image créée. Les pixels et l'histogramme DATA restent linéaires.",
         "Display-only STF, transferred to the created image. Pixels and the DATA histogram remain linear.");
}

refreshControlsFromP()
{
   this.updating = true;
   try
   {
      for ( var o = 0; o < 3; ++o )
         for ( var s = 0; s < 6; ++s )
            this.weightControls[o][s].setValue( P.weights[o][s] );
      this.languageCombo.currentItem = P.language == "en" ? 1 : 0;
      this.modeCombo.currentItem = P.mode;
      this.backgroundCheck.checked = P.backgroundNormalization;
      this.floorTargetControl.setValue( P.histFloorTarget );
      this.floorTargetControl.enabled = P.backgroundNormalization;
      for ( var c = 0; c < 3; ++c )
         this.offsetControls[c].syncFromParameters(true);
      this.linearDisplayCombo.currentItem = P.linearDisplayMode == 2 ? 1 : 0;
      this.stfTargetControl.setValue(P.stfTargetMedian);
      this.stfLinkControl.setValue(P.stfLink);
      this.updateDisplayControls();
      this.previewUpdateCombo.currentItem = previewUpdateItem();
      this.timer.interval = P.previewDelay;
      this.previewSizeCombo.currentItem = P.previewSizeIndex;
      this.histModeCombo.currentItem = P.histMode;
      this.histControl.setMode( P.histMode );
      this.histScaleCombo.currentItem = P.histScale;
      this.histControl.setScale( P.histScale );
      this.updateHistogramViewport( P.histZoomIndex, P.histStart );
   }
   finally
   {
      this.updating = false;
   }
   this.updateSums();
   this.updatePresetFromMatrix();
   this.updatePaletteControls();
   this.updateAdvancedVisibility();
}

updateHistogramViewport( zoomIndex, start )
{
   P.histZoomIndex = clamp( Math.round( safeNumber( zoomIndex, 0 ) ), 0, HIST_ZOOMS.length - 1 );
   var maxStart = 1 - 1/HIST_ZOOMS[P.histZoomIndex];
   P.histStart = clamp( safeNumber( start, 0 ), 0, maxStart );
   this.histZoomCombo.currentItem = P.histZoomIndex;
   this.histStartControl.setRange( 0, maxStart );
   this.histStartControl.setValue( P.histStart );
   this.histStartControl.enabled = ( P.histZoomIndex != 0 );
   this.histControl.setViewport( HIST_ZOOMS[P.histZoomIndex], P.histStart );
}

updateSums()
{
   for ( var o = 0; o < 3; ++o )
   {
      var sum = 0;
      for ( var s = 0; s < 6; ++s )
         sum += P.weights[o][s];
      this.sumLabels[o].text = "Σ = " + sum.toFixed(2);
   }
}

setMatrix( m, schedule )
{
   this.updating = true;
   try
   {
      for ( var o = 0; o < 3; ++o )
         for ( var s = 0; s < 6; ++s )
         {
            P.weights[o][s] = coefficientValue(m[o][s]);
            this.weightControls[o][s].setValue(P.weights[o][s]);
         }
   }
   finally
   {
      this.updating = false;
   }
   this.updateSums();
   this.updatePresetFromMatrix();
   if ( schedule !== false )
      this.schedulePreview();
}

applyPreset( index )
{
   if ( this.sourceIOBusy() || index < 0 || index > PRESET_CUSTOM ) return;
   this.commitBackgroundControls();
   this.commitForaxxFinish();
   this.commitMidtonesGamma();
   if ( index == PRESET_CUSTOM )
   {
      this.returnToMatrix();
      return;
   }
   if ( index < FIRST_DYNAMIC_PRESET )
   {
      var wasDynamic = P.dynamicPalette != "";
      P.dynamicPalette = "";
      this.setMatrix(PRESET_MATRICES[index],!wasDynamic);
      if ( wasDynamic )
      {
         this.updatePaletteControls();
         this.refreshPalettePreview();
      }
      return;
   }
   if ( P.mode != 1 )
   {
      this.statusLabel.text = tr("Choisir Données → Non-linéaire pour charger cette palette.",
                                 "Select Data → Nonlinear to load this palette.");
      return;
   }
   P.dynamicPalette = DYNAMIC_PALETTES[index-FIRST_DYNAMIC_PRESET].id;
   this.updatePresetFromMatrix();
   this.updatePaletteControls();
   if ( P.previewAuto ) this.preparePreview(false);
   else this.schedulePreview();
}

returnToMatrix()
{
   if ( P.dynamicPalette == "" ) return;
   P.dynamicPalette = "";
   this.updatePresetFromMatrix();
   this.updatePaletteControls();
   this.refreshPalettePreview();
}

refreshPalettePreview()
{
   if ( P.previewAuto && CACHE != null ) this.preparePreview(false);
   else this.schedulePreview();
}

preparePreview( force )
{
   if ( this.sourceIOBusy() ) return;
   this.syncIds();
   this.timer.stop();
   this.checkingPreviewRange = true;
   var enabled = this.enabled, failure = null;
   this.enabled = false;
   try { buildPreviewCache(this,force); }
   catch ( e ) { failure = e; this.invalidateSourcePreview(); }
   finally
   {
      this.enabled = enabled;
      this.checkingPreviewRange = false;
   }
   if ( failure == null ) this.refreshPreview();
   else
   {
      this.statusLabel.text = "<b>" + sourceHtml(errText(failure)) + "</b>";
      if ( force ) showError(this,sourceHtml(errText(failure)));
   }
}

manualPreviewMessage()
{
   return tr("<b><font color=\"#92580d\">Aperçu en attente. Cliquer sur Actualiser.</font></b>",
             "<b><font color=\"#92580d\">Preview pending. Click Update.</font></b>");
}

schedulePreview( allowUnprepared )
{
   if ( this.updating )
      return;
   this.previewDirty = true;
   if ( !P.previewAuto )
   {
      this.timer.stop();
      this.previewPending = false;
      this.statusLabel.text = this.manualPreviewMessage();
      return;
   }
   if ( CACHE == null && !allowUnprepared )
   {
      this.timer.stop();
      this.statusLabel.text = tr("<b><font color=\"#cc2020\">Préparer l’aperçu pour activer le rafraîchissement automatique.</font></b>",
                                 "<b><font color=\"#cc2020\">Prepare the preview to enable automatic refresh.</font></b>");
      return;
   }
   if ( this.sourceIOBusy() )
   {
      this.previewPending = true;
      return;
   }
   // Reuse the prepared sources and wait for a pause in the edits.
   this.timer.stop();
   this.timer.start();
}

setClipLabel( low, high, n, prefix, transform )
{
   var a = [];
   for ( var c = 0; c < 3; ++c )
      a[c] = { lo: 100*low[c]/n, hi: 100*high[c]/n };
   this.clipLabel.text = prefix + tr(" — hors [0,1] : "," — outside [0,1]: ") +
      format( tr( "R bas %.4f %% / haut %.4f %%   |   G bas %.4f %% / haut %.4f %%   |   B bas %.4f %% / haut %.4f %%", "R low %.4f %% / high %.4f %%   |   G low %.4f %% / high %.4f %%   |   B low %.4f %% / high %.4f %%" ),
              a[0].lo, a[0].hi, a[1].lo, a[1].hi, a[2].lo, a[2].hi );
   if ( transform && transform.applied )
      this.clipLabel.text += format(tr(" — normalisation commune ×%.6f (ajout %.6f)"," — common normalization ×%.6f (addition %.6f)"),transform.scale,transform.addition);
}

refreshPreview()
{
   if ( CACHE == null ) return;
   if ( this.previewRefreshing || this.rendering || this.checkingPreviewRange )
   {
      this.previewPending = true;
      return;
   }
   this.previewRefreshing = true;
   this.previewPending = false;
   this.timer.stop();
   var t0 = Date.now();
   try
   {
      var dataKey=previewDataKey();
      var mix=this.lastMix;
      var dataChanged=mix==null || mix.cacheReference!==CACHE || mix.dataKey!==dataKey;
      if ( dataChanged )
      {
         mix=mixReduced(CACHE,this);
         mix.cacheReference=CACHE;
         mix.dataKey=dataKey;
      }
      var bmp = previewBitmap( CACHE, mix );
      this.lastMix = mix;
      this.previewBox.setBitmap( bmp );
      this.previewDirty = false;
      if ( dataChanged )
      {
         this.histControl.setData( mix.hist );
         this.setClipLabel( mix.low, mix.high, mix.n, tr( "Sortie estimée (preview réduit)", "Output estimate (reduced preview)" ), mix.transform );
      }
      this.statusLabel.text = format( tr( "Aperçu %dx%d à jour en %.2f s", "Preview %dx%d updated in %.2f s" ), CACHE.ww, CACHE.wh, (Date.now()-t0)/1000 );
   }
   catch ( e )
   {
      this.previewDirty = true;
      console.criticalln( TITLE + " preview : " + errText(e) );
      if ( e && e.stack ) console.writeln( e.stack );
      if ( P.dynamicPalette != "" ) this.invalidateSourcePreview();
      this.statusLabel.text = tr( "<b>Erreur preview :</b> ", "<b>Preview error:</b> " ) + sourceHtml(errText(e));
   }
   finally
   {
      this.previewRefreshing = false;
      if ( this.previewPending )
      {
         this.previewPending = false;
         this.schedulePreview();
      }
   }
}
};

return {load:loadSettings, save:saveSettings, state:function(){return P;}, key:INSTANCE_KEY,
         clear:function(){CACHE=null;}, panel:function(host){return new MixerDialog(host);}, render:fullRender};
})();
var suiteMono=(function(){
/*
 * SHORGB-AIP monochrome mixing and continuum subtraction — Philippe Bernhard
 * PixInsight >= 1.9.4 / PJSR V8.
 * Adapted from SHORGB-AIP 0.2.26: block-based image access, preview zoom,
 * histogram and median/MAD/MTF display. Independent settings and instance keys.
 * L = (wS*SII + wH*Ha + wO*OIII)/(wS+wH+wO) by default.
 * Mean: optional weight normalization; Lighten: max(gain*source).
 * Screen: 1-product(1-opacity*source), opacities in [0,1], sources in [0,1].
 * Power mean: (sum(w * source^p) / sum(w))^(1/p); p >= 1.
 * At p=1 this is the weighted mean; p>1 requires nonnegative corrected inputs.
 * Multiscale fusion: fineMix + lowPass(broadMix - fineMix).
 * Weights are stored independently for each combination.
 * Preview range normalization precedes direct display and STF statistics.
 * Final histogram uses the normalized preview samples before STF.
 * Source histograms show corrected inputs before weights on a shared data axis.
 * Source and optional final histogram overlays share data and count axes.
 * Optional source-foot alignment precedes gains/opacities and combination.
 * Common or independent source-foot targets; Screen uses one common range scale.
 * Separate-foot mode activates its corrections independently of common-foot mode.
 * STF is display-only. Originals are never modified. Output is one gray channel.
 * Inputs must already be registered, with the same dimensions and processing stage.
 * Weights express the user's chosen signal contributions, not measured SNR weights.
 * Continuum mode subtracts a scaled broadband reference per line. Its signed
 * diagnostics precede display STF and any required export range normalization.
 */

/*
 * Code reused and adapted from Badassium238 1.2.3 by Jacques Pouyaud:
 * PreviewBox, findView(), validId() and errText(). These components are
 * reused code, not merely architectural inspiration. Preview painting and
 * range handling have been adapted for SHORGB-AIP and SHOLuminance-AIP.
 * Upstream: https://github.com/jps-34/Badassium238
 * The following MIT notice applies to these reused portions:
 * 
 * MIT License
 * 
 * Copyright (c) 2026 Jacques Pouyaud
 * 
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 * 
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 * 
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */

CoreApplication.ensureMinimumVersion( 1, 9, 4 );
var TITLE = "SHORGB-AIP", VERSION = suiteVersion;
var sessionMeasurementIds=[];
var INSTANCE_KEY = "SHOLuminance_AIP_configuration_v01";
var SETTINGS_KEY = "SHOLuminance_AIP/settings_v01";
var LANGUAGE_KEY = "SHOLuminance_AIP/language";
var TEST_SUFFIX = "/continuum-test";
var CONTINUUM_STARS_MIN = 10;
var GAUSSIAN_FWHM = 2*Math.sqrt(2*Math.log(2));
var SOURCE_NAMES = [ "SII", "Ha", "OIII" ];
var CONTINUUM_REFS = [[0],[1],[2],[1,2]];
var CONTINUUM_MEDIAN = 1, CONTINUUM_FOOT = 2, CONTINUUM_PROTECT = 3;
var HIST_SOURCE_COLORS = [0xffff6b6b,0xff65e08a,0xff67b3ff], HIST_FINAL_COLOR = 0xffeeeeee;
var HIST_BINS = 16384, BLOCK_ROWS = 128;
var PREVIEW_SIZES = [ 1200, 1800, 2400 ];
var PREVIEW_UPDATE_DELAYS = [ 0.1, 0.3, 0.5 ];
var HIST_ZOOMS = [ 1, 2, 5, 10, 20 ];
var LEGACY_STF_TARGETS = [ 0.15, 0.25, 0.35 ];
var POWER_MEAN = 3, MAX_POWER_EXPONENT = 8;
var MULTISCALE = 4;
var FUSION_SCALES = [2,4,8,16,32,64];
var PRESETS = [ [1,1,1], [1,2,1], [1,3,1], [0,1,1], [1,0,0], [0,1,0], [0,0,1] ];
var SCREEN_PRESETS = [ [1,1,1], [0.5,1,0.5], [0.333,1,0.333], [0,1,1], [1,0,0], [0,1,0], [0,0,1] ];
var DEFAULTS = {
   language: "fr", ids: ["","",""], weights: [1,1,1], normalizeWeights: true,
   operation: 0, rgbIds: ["","",""], continuumView: 1,
   continuumFixedSTF: false, continuumOpenShadows: false, continuumMeasuredRange: false, continuumStarless: true,
   continuum: [
      {reference:0,percent:0,selected:true,background:0,preserve:50,matchStars:false},
      {reference:0,percent:0,selected:true,background:0,preserve:50,matchStars:false},
      {reference:3,percent:0,selected:true,background:0,preserve:50,matchStars:false}
   ],
   combination: 0, lightWeights: [1,1,1], screenWeights: [1,1,1], powerWeights: [1,1,1],
   powerExponent: 2, detailWeights: [1,1,1], broadWeights: [1,1,1],
   fusionScaleIndex: 3, fusionBand: 0, sourceMode: 0,
   alignHistogramFoot: false, histFloorTarget: 0.0050,
   showAdvanced: false, separateFootTargets: false, footTargets: [0.0050,0.0050,0.0050],
   useSTF: true, stfTargetMedian: 0.25, previewSizeIndex: 0, previewAuto:true, previewDelay:0.5,
   histView: 0, histScale: 1, histZoomIndex: 0, histStart: 0
};
var P = null, CACHE = null;

function tr( french, english ) { return P != null && P.language == "en" ? english : french; }
function cloneDefaults() { return JSON.parse( JSON.stringify( DEFAULTS ) ); }

function readMonoSetting(key)
{
   return suiteRead(key,key+TEST_SUFFIX,key);
}

function continuumTick(percent) { return Math.round(10*clamp(safeNumber(percent,0),0,100)); }
function previewUpdateItem()
{
   return P.previewAuto?PREVIEW_UPDATE_DELAYS.indexOf(P.previewDelay):PREVIEW_UPDATE_DELAYS.length;
}
function rgbLabel(channel) { return ["R",tr("V","G"),"B"][channel]; }
function sourceSlotLabel(index)
{
   if ( index<3 ) return SOURCE_NAMES[index];
   if ( index==6 ) return tr("Image RVB","RGB image");
   if ( index==7 ) return tr("Image SHO couleur","Color SHO image");
   return rgbLabel(index-3);
}
function supportedSourceImage(image)
{
   return !image.isComplex && (image.numberOfNominalChannels==1 || image.numberOfNominalChannels==3);
}
function sourcePlaneChannel(view,index) { return view.image.isColor?index%3:0; }

function loadSettings()
{
   P = cloneDefaults();
   try
   {
      var language = readMonoSetting(LANGUAGE_KEY);
      if ( language == "fr" || language == "en" ) P.language = language;
      var instance = (Parameters.isGlobalTarget || Parameters.isViewTarget) && Parameters.has(INSTANCE_KEY);
      var text = instance ? Parameters.getString(INSTANCE_KEY) : readMonoSetting(SETTINGS_KEY);
      if ( !text ) return;
      var o = JSON.parse(text);
      P.operation = o.operation === 1 ? 1 : 0;
      if ( [0,1,2].indexOf(o.continuumView) >= 0 ) P.continuumView=o.continuumView;
      P.continuumFixedSTF=o.continuumFixedSTF===true;
      P.continuumOpenShadows=!P.continuumFixedSTF && o.continuumOpenShadows===true;
      P.continuumMeasuredRange=o.continuumMeasuredRange===true;
      P.continuumStarless=o.continuumStarless!==false;
      for ( var c = 0; c < 3; ++c )
      {
         if ( Array.isArray(o.rgbIds) && typeof o.rgbIds[c]=="string" ) P.rgbIds[c]=o.rgbIds[c];
         var saved = Array.isArray(o.continuum) ? o.continuum[c] : null;
         if ( !saved ) continue;
         if ( Number.isInteger(saved.reference) && CONTINUUM_REFS[saved.reference] )
            P.continuum[c].reference=saved.reference;
         P.continuum[c].percent=continuumTick(saved.percent)/10;
         P.continuum[c].selected=saved.selected!==false;
         if ( [CONTINUUM_MEDIAN,CONTINUUM_FOOT,CONTINUUM_PROTECT].indexOf(saved.background)>=0 )
            P.continuum[c].background=saved.background;
         P.continuum[c].preserve=Math.round(clamp(safeNumber(saved.preserve,50),0,100));
         P.continuum[c].matchStars=saved.matchStars===true;
      }
      if ( o.language == "fr" || o.language == "en" ) P.language = o.language;
      if ( Array.isArray(o.ids) && o.ids.length == 3 )
         for ( var s = 0; s < 3; ++s ) if ( typeof o.ids[s] == "string" ) P.ids[s] = o.ids[s];
      if ( Array.isArray(o.weights) && o.weights.length == 3 )
         for ( var s = 0; s < 3; ++s ) P.weights[s] = clamp(safeNumber(o.weights[s],1),0,3);
      if ( typeof o.normalizeWeights == "boolean" ) P.normalizeWeights = o.normalizeWeights;
      if ( typeof o.useSTF == "boolean" ) P.useSTF = o.useSTF;
      if ( typeof o.alignHistogramFoot == "boolean" ) P.alignHistogramFoot = o.alignHistogramFoot;
      P.histFloorTarget = Math.round(clamp(safeNumber(o.histFloorTarget,P.histFloorTarget),0,0.5)*10000)/10000;
      if ( typeof o.showAdvanced == "boolean" ) P.showAdvanced = o.showAdvanced;
      if ( typeof o.separateFootTargets == "boolean" ) P.separateFootTargets = o.separateFootTargets;
      // Old icons retain common-foot mode and seed the new controls from it.
      for ( var s = 0; s < 3; ++s )
         P.footTargets[s] = Math.round(clamp(safeNumber(Array.isArray(o.footTargets) && o.footTargets.length==3 ? o.footTargets[s] : null,P.histFloorTarget),0,0.5)*10000)/10000;
      P.combination = clamp(Math.round(safeNumber(o.combination,0)),0,MULTISCALE);
      P.powerExponent = powerExponentValue(o.powerExponent);
      P.fusionScaleIndex = clamp(Math.round(safeNumber(o.fusionScaleIndex,DEFAULTS.fusionScaleIndex)),0,FUSION_SCALES.length-1);
      P.fusionBand = clamp(Math.round(safeNumber(o.fusionBand,0)),0,1);
      P.sourceMode = clamp(Math.round(safeNumber(o.sourceMode,0)),0,1);
      for ( var key of ["lightWeights","screenWeights","powerWeights","detailWeights","broadWeights"] )
         if ( Array.isArray(o[key]) && o[key].length == 3 )
            for ( var s = 0; s < 3; ++s ) P[key][s] = clamp(safeNumber(o[key][s],1),0,key=="screenWeights"?1:3);
      var legacyLevel=clamp(Math.round(safeNumber(o.stfLevel,1)),0,2);
      P.stfTargetMedian=stfTargetValue(safeNumber(o.stfTargetMedian,LEGACY_STF_TARGETS[legacyLevel]));
      if(P.sourceMode!=0)P.useSTF=false;
      P.previewSizeIndex = clamp(Math.round(safeNumber(o.previewSizeIndex,0)),0,2);
      P.previewAuto=o.previewAuto!==false;
      if ( PREVIEW_UPDATE_DELAYS.indexOf(o.previewDelay)>=0 ) P.previewDelay=o.previewDelay;
      P.histScale = clamp(Math.round(safeNumber(o.histScale,1)),0,3);
      P.histView = clamp(Math.round(safeNumber(o.histView,0)),0,5);
      P.histZoomIndex = clamp(Math.round(safeNumber(o.histZoomIndex,0)),0,HIST_ZOOMS.length-1);
      P.histStart = clamp(safeNumber(o.histStart,0),0,1-1/HIST_ZOOMS[P.histZoomIndex]);
   }
   catch ( e ) { console.warningln(TITLE + ": " + errText(e)); }
}

function saveSettings()
{
   Settings.write(suiteRoot+SETTINGS_KEY,DataType.String,JSON.stringify(P));
   Settings.write(suiteRoot+LANGUAGE_KEY,DataType.String,P.language);
}
function exportInstanceParameters() { suiteExport(P.operation+1); }

function clamp( x, a, b )
{
   return x < a ? a : ( x > b ? b : x );
}

function clamp01( x )
{
   return clamp( x, 0, 1 );
}

function safeNumber( x, d )
{
   return ( typeof x == "number" && isFinite( x ) ) ? x : d;
}

function powerExponentValue( value )
{
   return Math.round(clamp(safeNumber(value,DEFAULTS.powerExponent),1,MAX_POWER_EXPONENT)*10)/10;
}

function findView( id )
{
   if ( id == null || id.length == 0 )
      return null;
   var v = View.viewById( id );
   return ( v == null || v.isNull ) ? null : v;
}

function validId( base )
{
   var id = base.replace( /[^A-Za-z0-9_]/g, "_" );
   if ( /^[0-9]/.test( id ) )
      id = "_" + id;
   if ( findView( id ) == null )
      return id;
   var n = 1;
   while ( findView( id + n ) != null )
      ++n;
   return id + n;
}

function errText( e )
{
   return ( e && e.message ) ? e.message : String( e );
}

function showError( parent, msg )
{
   ( new MessageBox( "<p>" + msg + "</p>", TITLE, StdIcon.Error, StdButton.Ok ) ).execute();
}

function blockAverageView( view, channel, step, ww, wh, statistics, kernel )
{
   var image = view.image, W = image.width, H = image.height;
   var acc = new Float64Array( ww*wh );
   var minimum = Infinity, maximum = -Infinity;
   // Copy bounded blocks: no ArrayBuffer is borrowed from an image.
   for ( var y0 = 0; y0 < H; y0 += BLOCK_ROWS )
   {
      var y1 = Math.min( H, y0 + BLOCK_ROWS );
      var samples = new Float64Array( W*(y1-y0) );
      readContinuumSamples(image,channel,new Rect(0,y0,W,y1),samples,kernel);
      for ( var y = y0; y < y1; ++y )
      {
         var row = (y-y0)*W, base = Math.floor(y/step)*ww;
         for ( var x = 0; x < W; ++x )
         {
            var value = samples[row+x];
            if ( !isFinite(value) )
               throw new Error( tr( "Source contenant un pixel non valide : ", "Source contains a non-finite pixel: " ) + view.id );
            acc[base+Math.floor(x/step)] += value;
            if ( value < minimum ) minimum = value;
            if ( value > maximum ) maximum = value;
         }
      }
      if ( y0 > 0 && y0 % (BLOCK_ROWS*8) == 0 ) CoreApplication.processEvents();
   }
   var out = new Float32Array( ww*wh );
   for ( var by = 0; by < wh; ++by )
      for ( var bx = 0; bx < ww; ++bx )
      {
         var area = Math.min(step,H-by*step)*Math.min(step,W-bx*step);
         var i = by*ww+bx;
         out[i] = acc[i]/area;
         if ( !isFinite(out[i]) )
            throw new Error( tr( "Valeur hors format dans la source : ", "Out-of-format sample in source: " ) + view.id );
      }
   if ( statistics ) { statistics.minimum = minimum; statistics.maximum = maximum; }
   return out;
}

function percentileFromHistogram( h, p )
{
   var total = 0;
   for ( var i = 0; i < h.length; ++i )
      total += h[i];
   if ( total <= 0 )
      return 0;
   var target = p * 0.01 * ( total - 1 );
   var acc = 0;
   for ( var i = 0; i < h.length; ++i )
   {
      acc += h[i];
      if ( acc > target )
         return i / ( h.length - 1 );
   }
   return 1;
}

function sampledPercentiles( values, fractions )
{
   var count = Math.min( 65536, values.length );
   var samples = [];
   for ( var i = 0; i < count; ++i )
   {
      var value = values[Math.floor( ( i + 0.5 )*values.length/count )];
      if ( isFinite( value ) ) samples.push( value );
   }
   if ( samples.length == 0 )
      throw new Error( tr( "Impossible d'estimer le pied : aucun pixel valide.", "Cannot estimate the histogram foot: no valid pixels." ) );
   samples.sort( function( a, b ) { return a - b; } );
   var result = [];
   for ( var k = 0; k < fractions.length; ++k )
   {
      var position = clamp( fractions[k], 0, 1 )*( samples.length - 1 );
      var index = Math.floor( position );
      result[k] = samples[index] + ( position - index )*( samples[Math.min( index + 1, samples.length - 1 )] - samples[index] );
   }
   return result;
}

// Midtones transfer function used by PixInsight-style STF displays.
function mtf( m, x )
{
   x = clamp01( x );
   if ( x <= 0 ) return 0;
   if ( x >= 1 ) return 1;
   m = clamp( m, 1e-6, 1 - 1e-6 );
   var d = ( 2*m - 1 )*x - m;
   if ( Math.abs( d ) < 1e-12 )
      return x;
   return clamp01( ( ( m - 1 )*x ) / d );
}

// Finds the MTF midtones parameter m such that mtf(m,x) = target.
function mtfParameterForTarget( target, x )
{
   target = clamp( target, 1e-4, 1 - 1e-4 );
   x = clamp( x, 1e-8, 1 - 1e-8 );
   var d = x + target - 2*x*target;
   if ( Math.abs( d ) < 1e-12 )
      return 0.5;
   return clamp( x*( 1 - target )/d, 1e-5, 1 - 1e-5 );
}

function fineHistogramOfArray( arr, bins )
{
   var h = new Uint32Array( bins );
   for ( var i = 0; i < arr.length; ++i )
   {
      var v = arr[i];
      if ( !isFinite( v ) )
         continue;
      ++h[Math.round( clamp01( v )*( bins - 1 ) )];
   }
   return h;
}

function madFromArray( arr, median, bins )
{
   var h = new Uint32Array( bins );
   for ( var i = 0; i < arr.length; ++i )
   {
      var v = arr[i];
      if ( !isFinite( v ) )
         continue;
      var d = Math.abs( clamp01( v ) - median );
      ++h[Math.round( clamp01( d )*( bins - 1 ) )];
   }
   return percentileFromHistogram( h, 50 );
}

// One black point and MTF derived from median and MAD.
function stfFromStatistics( median, mad )
{
   var sigma = 1.4826*mad;
   var c0 = clamp( median - 2.8*sigma, 0, 1 );
   if ( c0 >= median - 1e-8 ) c0 = 0;
   // ScreenTransferFunction process parameters are Float32. Use the same
   // representable values in our bitmap so the transferred curve is identical.
   c0=Math.fround(Math.min(c0,1-1e-6));
   var x = clamp( (median-c0)/Math.max(1e-8,1-c0), 1e-8, 1-1e-8 );
   return { c0:c0, m:Math.fround(mtfParameterForTarget(stfTargetValue(P.stfTargetMedian),x)), median:median, mad:mad };
}

function applySTF( v, stf )
{
   return mtf(stf.m,clamp01((v-stf.c0)/Math.max(1e-8,1-stf.c0)));
}

function normalizationForExport( minimum, maximum )
{
   if ( !isFinite(minimum) || !isFinite(maximum) || minimum > maximum )
      throw new Error( tr( "La sortie contient des valeurs non valides.", "The output contains non-finite values." ) );
   var addition = 0, scale = 1;
   // One affine transform preserves all samples without hard clipping.
   // Samples already in [0,1] are left unchanged.
   if ( minimum < 0 ) addition = -minimum + 0.0001;
   var shiftedMaximum = maximum + addition;
   if ( shiftedMaximum > 1 ) scale = 1/shiftedMaximum;
   if ( !isFinite(addition) || !isFinite(scale) || !(scale > 0) )
      throw new Error( tr( "La plage de sortie ne peut pas être normalisée.", "The output range cannot be normalized." ) );
   return { addition: addition, scale: scale, applied: addition != 0 || scale != 1 };
}

// Vertical count scale only; DATA bins and horizontal values are unchanged.
function histogramCountForScale( count, scale )
{
   switch ( scale )
   {
   case 1: return Math.log( 1 + count );
   case 2: return Math.sqrt( count );
   case 3: return count*count;
   default: return count;
   }
}

// Aggregate only visible high-resolution DATA bins into screen columns.
// No source counts are changed; this is an independent display operation.
function histogramForDisplay( histogram, start, end, columns )
{
   columns = Math.max( 2, Math.round( columns ) );
   var result = new Float64Array( columns );
   var scale = histogram.length - 1;
   var first = Math.max( 0, Math.ceil( start*scale - 1e-9 ) );
   var last = Math.min( scale, Math.floor( end*scale + 1e-9 ) );
   var span = Math.max( 1e-12, end - start );
   for ( var i = first; i <= last; ++i )
   {
      var column = clamp( Math.round( ( i/scale - start )/span*( columns - 1 ) ), 0, columns - 1 );
      result[column] += histogram[i];
   }
   return result;
}

var HistogramControl = class extends Control {
constructor( parent )
{
   super( parent );
   this.hist = [ new Uint32Array( HIST_BINS ) ];
   this.domainMinimum = 0; this.domainMaximum = 1;
   this.seriesColors = [HIST_FINAL_COLOR]; this.seriesLabels = [];
   this.showZero = false;
   
   this.scale = P.histScale;
   this.zoom = HIST_ZOOMS[P.histZoomIndex];
   this.start = P.histStart;
   this.setMinSize( this.logicalPixelsToPhysical( 390 ), this.logicalPixelsToPhysical( 88 ) );
   var self = this;

   // PJSR painting callbacks must be assigned explicitly. Defining a class
   // method named onPaint is not sufficient to register the event handler.
   this.onPaint = function( x0, y0, x1, y1 )
   {
      var g = new Graphics( this );
      try
      {
         g.fillRect( x0, y0, x1, y1, new Brush( 0xff151515 ) );
         var lm = 30, rm = 8, tm = self.seriesLabels.length ? 27 : 8, bm = 24;
         var w = Math.max( 1, this.width - lm - rm );
         var h = Math.max( 1, this.height - tm - bm );
         g.pen = new Pen( 0xff6b6b6b, 1 );
         g.drawLine( lm, tm, lm, tm + h );
         g.drawLine( lm, tm + h, lm + w, tm + h );

         var channels = self.hist.map(function(h,index){return index;});
         var colors = self.seriesColors;
         var start = self.start, end = start + 1/self.zoom;
         if ( self.showZero )
         {
            var zero = -self.domainMinimum/(self.domainMaximum-self.domainMinimum);
            if ( zero >= start && zero <= end )
            {
               var zeroX = lm+Math.round((zero-start)*w/(end-start));
               g.pen = new Pen(0xffcc995a,1);
               g.drawLine(zeroX,tm,zeroX,tm+h);
            }
         }
         var columns = Math.max( 2, Math.round( w ) );
         var display = [];
         var maxY = 0;
         for ( var k = 0; k < channels.length; ++k )
         {
            var hh = histogramForDisplay( self.hist[channels[k]], start, end, columns );
            display[k] = hh;
            for ( var i = 0; i < columns; ++i )
               maxY = Math.max( maxY, histogramCountForScale( hh[i], self.scale ) );
         }
         if ( maxY <= 0 ) maxY = 1;

         for ( var k = 0; k < channels.length; ++k )
         {
            var c = channels[k], hh = display[k];
            g.pen = new Pen( colors[c] === undefined ? HIST_FINAL_COLOR : colors[c], 1 );
            var px = lm, py = tm + h;
            for ( var i = 0; i < columns; ++i )
            {
               var xx = lm + Math.round( i*( w - 1 )/( columns - 1 ) );
               var yy = tm + h - Math.round( histogramCountForScale( hh[i], self.scale )*h/maxY );
               if ( i > 0 ) g.drawLine( px, py, xx, yy );
               px = xx; py = yy;
            }
         }

         var legendX = lm;
         for ( var c = 0; c < self.seriesLabels.length; ++c )
         {
            g.pen = new Pen(self.seriesColors[c],1);
            g.drawLine(legendX,13,legendX+12,13);
            g.drawText(legendX+17,17,self.seriesLabels[c]);
            legendX += 17+self.font.width(self.seriesLabels[c])+14;
         }

         var leftLabel = histogramAxisLabel(self.domainMinimum+start*(self.domainMaximum-self.domainMinimum));
         var middleLabel = histogramAxisLabel(self.domainMinimum+(start+0.5/self.zoom)*(self.domainMaximum-self.domainMinimum));
         var rightLabel = histogramAxisLabel(self.domainMinimum+end*(self.domainMaximum-self.domainMinimum));
         g.pen = new Pen( 0xffaaaaaa, 1 );
         g.drawText( lm, tm + h + 17, leftLabel );
         g.drawText( lm + Math.round( ( w - self.font.width( middleLabel ) )/2 ), tm + h + 17, middleLabel );
         g.drawText( lm + w - self.font.width( rightLabel ), tm + h + 17, rightLabel );
      }
      finally
      {
         g.end();
      }
   };
}

setData( h, colors, labels )
{
   this.hist = h;
   this.seriesColors = colors || [HIST_FINAL_COLOR];
   this.seriesLabels = labels || [];
   this.update();
}

setMode( mode )
{
   this.mode = mode;
   this.update();
}

setScale( scale )
{
   this.scale = clamp( Math.round( safeNumber( scale, 1 ) ), 0, 3 );
   this.update();
}

setDomain( minimum, maximum )
{
   this.domainMinimum = minimum; this.domainMaximum = maximum; this.update();
}

setViewport( zoom, start )
{
   this.zoom = clamp( safeNumber( zoom, 1 ), 1, HIST_ZOOMS[HIST_ZOOMS.length - 1] );
   this.start = clamp( safeNumber( start, 0 ), 0, 1 - 1/this.zoom );
   this.update();
}
};

var PreviewBox = class extends ScrollBox {
constructor( parent )
{
   super( parent );
   this.bitmap = null;
   this.zoom = 1;
   this.fit = true;
   this.dragging = false;
   this.dx0 = 0; this.dy0 = 0; this.sx0 = 0; this.sy0 = 0;
   this.autoScroll = true;
   this.tracking = true;
   var self = this;

   this.onHorizontalScrollPosUpdated = function() { this.viewport.update(); };
   this.onVerticalScrollPosUpdated = function() { this.viewport.update(); };
   this.viewport.onResize = function()
   {
      if ( self.fit ) self.zoomFit(); else self.updateRange();
   };
   this.viewport.onMousePress = function( x, y )
   {
      self.dragging = true;
      self.dx0 = x; self.dy0 = y;
      self.sx0 = self.horizontalScrollPosition;
      self.sy0 = self.verticalScrollPosition;
   };
   this.viewport.onMouseRelease = function() { self.dragging = false; };
   this.viewport.onMouseMove = function( x, y )
   {
      if ( self.dragging )
      {
         self.horizontalScrollPosition = self.sx0 + ( self.dx0 - x );
         self.verticalScrollPosition = self.sy0 + ( self.dy0 - y );
      }
   };
   this.viewport.onMouseWheel = function( x, y, delta )
   {
      var z = delta > 0 ? Math.min( self.zoom * 1.25, 8 ) : Math.max( self.zoom * 0.8, 0.05 );
      self.fit = false;
      self.zoomAt( z, x, y );
   };
   this.viewport.onPaint = function( x0, y0, x1, y1 )
   {
      var g = new Graphics( this );
      try
      {
         g.fillRect( x0, y0, x1, y1, new Brush( 0xff181818 ) );
         var bmp = self.bitmap;
         if ( bmp != null )
         {
            var bw = Math.round( bmp.width * self.zoom );
            var bh = Math.round( bmp.height * self.zoom );
            var ox = ( self.maxHorizontalScrollPosition > 0 ) ? -self.horizontalScrollPosition : Math.floor( ( this.width - bw ) / 2 );
            var oy = ( self.maxVerticalScrollPosition > 0 ) ? -self.verticalScrollPosition : Math.floor( ( this.height - bh ) / 2 );
            g.drawScaledBitmap( new Rect( ox, oy, ox + bw, oy + bh ), bmp );
         }
      }
      finally
      {
         g.end();
      }
   };
}

updateRange()
{
   var bmp = this.bitmap;
   if ( bmp == null )
   {
      this.setHorizontalScrollRange( 0, 0 );
      this.setVerticalScrollRange( 0, 0 );
   }
   else
   {
      var bw = Math.round( bmp.width * this.zoom );
      var bh = Math.round( bmp.height * this.zoom );
      this.setHorizontalScrollRange( 0, Math.max( 0, bw - this.viewport.width ) );
      this.setVerticalScrollRange( 0, Math.max( 0, bh - this.viewport.height ) );
   }
   this.viewport.update();
}

zoomAt( z, vx, vy )
{
   var ratio = z / this.zoom;
   this.zoom = z;
   this.updateRange();
   this.horizontalScrollPosition = Math.max( 0, ( this.horizontalScrollPosition + vx ) * ratio - vx );
   this.verticalScrollPosition = Math.max( 0, ( this.verticalScrollPosition + vy ) * ratio - vy );
}

zoomFit()
{
   this.fit = true;
   var bmp = this.bitmap;
   if ( bmp == null )
      return this.updateRange();
   this.zoom = Math.max( 0.05, Math.min( this.viewport.width / bmp.width, this.viewport.height / bmp.height ) );
   this.horizontalScrollPosition = 0;
   this.verticalScrollPosition = 0;
   this.updateRange();
}

zoomOne()
{
   this.fit = false;
   this.zoom = 1;
   this.updateRange();
}

setBitmap( bmp )
{
   this.bitmap = bmp;
   if ( this.fit ) this.zoomFit(); else this.updateRange();
}


};


function activeWeights()
{
   if ( P.combination == MULTISCALE ) return P.fusionBand == 0 ? P.detailWeights : P.broadWeights;
   if ( P.combination == POWER_MEAN ) return P.powerWeights;
   return P.combination == 2 ? P.screenWeights : (P.combination == 1 ? P.lightWeights : P.weights);
}

function activePresets() { return P.combination == 2 ? SCREEN_PRESETS : PRESETS; }

function combinationLabels()
{
   return [tr("Moyenne / Somme","Mean / Sum"),"Lighten / Maximum",tr("Screen / Écran","Screen"),
      tr("Moyenne puissance","Power mean"),tr("Fusion multiscale","Multiscale fusion")];
}

function fusionBandLabels()
{
   return [tr("Détails fins","Fine detail"),tr("Grandes structures","Large structures")];
}

function isNonlinearPowerMean()
{
   return P.combination == POWER_MEAN && P.powerExponent > 1;
}

function checkedWeightSum( values, limit, band )
{
   var sum = 0;
   for ( var s = 0; s < 3; ++s )
   {
      if ( !isFinite(values[s]) || values[s] < 0 || values[s] > limit )
         throw new Error(tr("Poids invalide : ","Invalid weight: ") + SOURCE_NAMES[s]);
      sum += values[s];
   }
   if ( !(sum > 0) )
   {
      var message = tr("Au moins un poids doit être supérieur à zéro.","At least one weight must be greater than zero.");
      throw new Error(band ? band + " — " + message : message);
   }
   return sum;
}

function fusionWeights()
{
   var labels = fusionBandLabels();
   var fineSum = checkedWeightSum(P.detailWeights,3,labels[0]);
   var broadSum = checkedWeightSum(P.broadWeights,3,labels[1]);
   var fine = P.detailWeights.map(function(w){return w/fineSum;});
   var broad = P.broadWeights.map(function(w){return w/broadSum;});
   return {fine:fine, broad:broad};
}

function weightsForCalculation()
{
   if ( P.combination == MULTISCALE )
   {
      var bands = fusionWeights();
      return bands.fine.map(function(w,s){return Math.max(w,bands.broad[s]);});
   }
   var values = activeWeights(), sum = checkedWeightSum(values,P.combination == 2 ? 1 : 3), w = [];
   var normalize = P.combination == POWER_MEAN || (P.combination == 0 && P.normalizeWeights);
   for ( var s = 0; s < 3; ++s ) w[s] = values[s]/(normalize ? sum : 1);
   return w;
}

function collectSources( weights )
{
   var views = [null,null,null], width = -1, height = -1;
   for ( var s = 0; s < 3; ++s )
      if ( weights[s] > 0 )
      {
         var v = findView(P.ids[s]);
         if ( v == null ) throw new Error(tr("Source manquante : ","Missing source: ")+SOURCE_NAMES[s]);
         if ( !supportedSourceImage(v.image) )
            throw new Error(SOURCE_NAMES[s]+tr(" nécessite une couche mono ou une image SHO couleur."," requires a mono layer or a color SHO image."));
         if ( width < 0 ) { width = v.image.width; height = v.image.height; }
         if ( width != v.image.width || height != v.image.height )
            throw new Error(tr("Les sources doivent être alignées et de mêmes dimensions : ","Sources must be registered and have matching dimensions: ")+SOURCE_NAMES[s]);
         views[s] = v;
      }
   // Cache compatible inactive sources too, so a zero weight can be increased live.
   for ( var s = 0; s < 3; ++s )
      if ( views[s] == null )
      {
         var v = findView(P.ids[s]);
         if ( v != null && supportedSourceImage(v.image) &&
              v.image.width == width && v.image.height == height ) views[s] = v;
      }
   return { views:views, width:width, height:height };
}

function buildPreviewCache( dialog, force )
{
   var weights = weightsForCalculation(), src = collectSources(weights);
   var maxDim = PREVIEW_SIZES[P.previewSizeIndex];
   var key = JSON.stringify([src.width,src.height,maxDim,src.views.map(function(v){return v == null ? "" : v.id;})]);
   if ( !force && CACHE != null && CACHE.key == key ) return CACHE;
   var step = Math.max(1,Math.ceil(Math.max(src.width,src.height)/maxDim));
   var ww = Math.ceil(src.width/step), wh = Math.ceil(src.height/step), data = [], present = [], minima = [], maxima = [], lowTails = [];
   for ( var s = 0; s < 3; ++s )
   {
      present[s] = src.views[s] != null;
      if ( dialog ) dialog.statusLabel.text = tr("Préparation : ","Preparing: ")+SOURCE_NAMES[s];
      CoreApplication.processEvents();
      data[s] = null;
      if ( present[s] )
      {
         try
         {
            var statistics = {};
            data[s] = blockAverageView(src.views[s],sourcePlaneChannel(src.views[s],s),step,ww,wh,statistics);
            minima[s] = statistics.minimum; maxima[s] = statistics.maximum;
            lowTails[s] = sampledPercentiles(data[s],[0.001])[0];
         }
         catch ( e )
         {
            if ( weights[s] > 0 ) throw e;
            // An invalid inactive source must not prevent a valid single-filter mix.
            present[s] = false;
         }
      }
   }
   CACHE = { key:key, width:src.width, height:src.height, ww:ww, wh:wh, step:step, data:data, present:present, minima:minima, maxima:maxima, lowTails:lowTails };
   return CACHE;
}

function screenRangeError( source )
{
   return new Error(tr("Screen : la source ","Screen: source ")+SOURCE_NAMES[source]+
      tr(" contient des valeurs hors [0,1]. Préparer une source dans cette plage ou choisir Moyenne / Lighten.",
         " contains values outside [0,1]. Prepare a source in that range or choose Mean / Lighten."));
}

function powerMeanRangeError( source )
{
   return new Error(tr("Moyenne puissance : ","Power mean: ")+SOURCE_NAMES[source]+
      tr(" contient des valeurs négatives. Activez l’alignement du pied de l’histogramme ou réglez p à 1.",
         " contains negative values. Enable histogram foot alignment or set p to 1."));
}

// The same operation is used on reduced sources and full-resolution blocks.
// No hard clipping or automatic input normalization is hidden inside a blend.
function combineInto( out, input, weight, mode, shift, scale, exponent )
{
   shift = shift === undefined ? 0 : shift;
   scale = scale === undefined ? 1 : scale;
   if ( mode == POWER_MEAN && exponent > 1 )
   {
      if ( exponent == 2 )
         for ( var i = 0; i < out.length; ++i )
         {
            var sample = (input[i]+shift)*scale;
            out[i] += weight*(sample*sample);
         }
      else
         for ( var i = 0; i < out.length; ++i )
            out[i] += weight*Math.pow((input[i]+shift)*scale,exponent);
      return;
   }
   for ( var i = 0; i < out.length; ++i )
   {
      var term = weight*((input[i]+shift)*scale);
      if ( mode == 0 || mode == POWER_MEAN ) out[i] += term;
      else if ( mode == 1 ) out[i] = Math.max(out[i],term);
      else out[i] *= 1-term;
   }
}

function initializeMix( count )
{
   var result = new Float64Array(count);
   if ( P.combination == 1 ) result.fill(-Infinity);
   else if ( P.combination == 2 ) result.fill(1);
   return result;
}

function finishMix( values )
{
   if ( P.combination == 2 )
      for ( var i = 0; i < values.length; ++i ) values[i] = 1-values[i];
   else if ( isNonlinearPowerMean() )
   {
      if ( P.powerExponent == 2 )
         for ( var i = 0; i < values.length; ++i ) values[i] = Math.sqrt(values[i]);
      else
      {
         var inverseExponent = 1/P.powerExponent;
         for ( var i = 0; i < values.length; ++i ) values[i] = Math.pow(values[i],inverseExponent);
      }
   }
   return values;
}

function footCorrectionEnabled()
{
   return P.separateFootTargets || P.alignHistogramFoot;
}

function sourceFootCorrection( cache, weights )
{
   var correction = { shifts:[0,0,0], lowTails:[null,null,null], scale:1,
      target:P.histFloorTarget, commonTarget:P.histFloorTarget, effectiveTarget:P.histFloorTarget, guarded:false,
      requestedTargets:P.separateFootTargets?P.footTargets.slice(0):[P.histFloorTarget,P.histFloorTarget,P.histFloorTarget],
      targets:[null,null,null], effectiveTargets:[null,null,null], guardedSources:[false,false,false] };
   if ( !footCorrectionEnabled() ) return correction;
   // Common mode raises one shared target. Independent mode protects each
   // requested source target separately, before weights and combination.
   for ( var s = 0; s < 3; ++s )
      if ( weights[s] > 0 )
      {
         if ( !cache.minima || !cache.maxima || !isFinite(cache.minima[s]) || !isFinite(cache.maxima[s]) )
            throw new Error(tr("Préparer l'aperçu pour mesurer les extrema des sources.","Prepare the preview to measure source extrema."));
         var tail = cache.lowTails && isFinite(cache.lowTails[s]) ? cache.lowTails[s] : sampledPercentiles(cache.data[s],[0.001])[0];
         correction.lowTails[s] = tail;
         var target = correction.requestedTargets[s];
         if ( !isFinite(target) || target<0 || target>0.5 )
            throw new Error(tr("Pied cible non valide : ","Invalid foot target: ")+SOURCE_NAMES[s]);
         correction.targets[s] = Math.max(target,0.0001+tail-cache.minima[s]);
         correction.commonTarget = Math.max(correction.commonTarget,correction.targets[s]);
      }
   var maximum = -Infinity;
   for ( var s = 0; s < 3; ++s )
      if ( weights[s] > 0 )
      {
         if ( !P.separateFootTargets ) correction.targets[s] = correction.commonTarget;
         correction.guardedSources[s] = correction.targets[s]>correction.requestedTargets[s];
         correction.guarded = correction.guarded || correction.guardedSources[s];
         correction.shifts[s] = correction.targets[s]-correction.lowTails[s];
         maximum = Math.max(maximum,cache.maxima[s]+correction.shifts[s]);
      }
   // Screen needs bounded inputs. One scale for ALL corrected sources preserves
   // common feet or the ratios between separate feet, without clipping.
   if ( P.combination == 2 && maximum>1 ) correction.scale = (1-4*Number.EPSILON)/maximum;
   correction.effectiveTarget = correction.commonTarget*correction.scale;
   for ( var s = 0; s < 3; ++s )
      if ( weights[s]>0 ) correction.effectiveTargets[s] = correction.targets[s]*correction.scale;
   if ( !isFinite(maximum) || !isFinite(correction.commonTarget) || !(correction.scale>0) )
      throw new Error(tr("Alignement des sources non valide.","Invalid source alignment."));
   return correction;
}

// Three box filters approximate a Gaussian with standard deviation sigma.
// Use a mix of neighboring integer radii to approximate the target variance.
function fusionFilter( bands, step )
{
   var sigma = FUSION_SCALES[P.fusionScaleIndex]/step;
   var delta = bands.broad.map(function(w,s){return w-bands.fine[s];});
   var radii = [];
   if ( delta.some(function(w){return w!=0;}) )
   {
      var radius = Math.floor((Math.sqrt(1+4*sigma*sigma)-1)/2);
      var wider = clamp(Math.round(3*(sigma*sigma-radius*(radius+1))/(2*(radius+1))),0,3);
      for ( var pass = 0; pass < 3; ++pass )
      {
         var r = radius + (pass<wider ? 1 : 0);
         if ( r > 0 ) radii.push(r);
      }
   }
   return {fine:radii.length ? bands.fine : bands.broad,delta:delta,radii:radii,
      halo:radii.reduce(function(sum,r){return sum+r;},0)};
}

// Sliding sums with replicated edge samples. Vertical passes also walk rows
// contiguously to keep the working set small on wide images.
function blurFusionPass( samples, output, width, height, radius, horizontal )
{
   var inverseWidth = 1/(2*radius+1);
   if ( horizontal )
   {
      for ( var y = 0; y < height; ++y )
      {
         var row = y*width, last = width-1;
         var sum = (radius+1)*samples[row];
         for ( var k = 1; k <= radius; ++k ) sum += samples[row+Math.min(k,last)];
         for ( var x = 0; x < width; ++x )
         {
            output[row+x] = sum*inverseWidth;
            sum += samples[row+Math.min(x+radius+1,last)]-samples[row+Math.max(x-radius,0)];
         }
      }
      return;
   }
   var sums = new Float64Array(width);
   for ( var x = 0; x < width; ++x ) sums[x] = (radius+1)*samples[x];
   for ( var k = 1; k <= radius; ++k )
   {
      var row = Math.min(k,height-1)*width;
      for ( var x = 0; x < width; ++x ) sums[x] += samples[row+x];
   }
   for ( var y = 0; y < height; ++y )
   {
      var row = y*width;
      var enter = Math.min(y+radius+1,height-1)*width, leave = Math.max(y-radius,0)*width;
      for ( var x = 0; x < width; ++x )
      {
         output[row+x] = sums[x]*inverseWidth;
         sums[x] += samples[enter+x]-samples[leave+x];
      }
   }
}

// L = fineMix + lowPass(broadMix - fineMix). By linearity only one field
// needs filtering. first/count specify the output samples inside the halo.
function fuseMultiscale( width, height, first, count, filter, correction, readSource )
{
   var fine = new Float64Array(count);
   var difference = filter.halo ? new Float64Array(width*height) : null;
   for ( var s = 0; s < 3; ++s )
   {
      var w = filter.fine[s], delta = difference ? filter.delta[s] : 0;
      if ( w == 0 && delta == 0 ) continue;
      var samples = readSource(s);
      var shift = correction.shifts[s], scale = correction.scale;
      if ( w != 0 )
         for ( var i = 0; i < count; ++i )
            fine[i] += w*((samples[first+i]+shift)*scale);
      if ( delta != 0 )
         for ( var i = 0; i < difference.length; ++i )
            difference[i] += delta*((samples[i]+shift)*scale);
   }
   if ( difference )
   {
      var buffer = new Float64Array(difference.length);
      for ( var radius of filter.radii )
      {
         blurFusionPass(difference,buffer,width,height,radius,true);
         blurFusionPass(buffer,difference,width,height,radius,false);
      }
      for ( var i = 0; i < count; ++i ) fine[i] += difference[first+i];
   }
   return fine;
}

function mixReduced( cache )
{
   var weights = weightsForCalculation();
   for ( var s = 0; s < 3; ++s )
      if ( weights[s] > 0 && !cache.present[s] )
         throw new Error(tr("Sélectionner la source et préparer l'aperçu : ","Select the source and prepare the preview: ")+SOURCE_NAMES[s]);
   var correction = sourceFootCorrection(cache,weights);
   if ( P.combination == 2 )
      for ( var s = 0; s < 3; ++s )
         if ( weights[s] > 0 && ((cache.minima[s]+correction.shifts[s])*correction.scale < 0 ||
                                (cache.maxima[s]+correction.shifts[s])*correction.scale > 1) ) throw screenRangeError(s);
   if ( isNonlinearPowerMean() )
      for ( var s = 0; s < 3; ++s )
         if ( weights[s] > 0 && cache.minima[s]+correction.shifts[s] < 0 ) throw powerMeanRangeError(s);
   var n = cache.ww*cache.wh, out = new Float32Array(n), hist = new Uint32Array(HIST_BINS);
   var combined;
   if ( P.combination == MULTISCALE )
      combined = fuseMultiscale(cache.ww,cache.wh,0,n,fusionFilter(fusionWeights(),cache.step),correction,
         function(s){return cache.data[s];});
   else
   {
      combined = initializeMix(n);
      for ( var s = 0; s < 3; ++s )
         if ( weights[s] > 0 ) combineInto(combined,cache.data[s],weights[s],P.combination,correction.shifts[s],correction.scale,P.powerExponent);
      finishMix(combined);
   }
   var low = 0, high = 0, minimum = Infinity, maximum = -Infinity;
   for ( var i = 0; i < n; ++i )
   {
      var value = combined[i];
      if ( !isFinite(value) ) throw new Error(tr("Valeur non valide dans le mélange.","Non-finite sample in the mix."));
      out[i] = value;
      minimum = Math.min(minimum,value); maximum = Math.max(maximum,value);
      if ( value < 0 ) ++low;
      if ( value > 1 ) ++high;
      ++hist[Math.round(clamp01(value)*(HIST_BINS-1))];
   }
   return { out:out, hist:[hist], low:low, high:high, minimum:minimum, maximum:maximum, n:n, floorCorrection:correction, weights:weights };
}

function stfTargetValue(value)
{
   return Math.round(clamp(safeNumber(value,0.25),0.05,0.5)*100)/100;
}

function displaySTFEnabled()
{
   return P.operation==1 || (P.sourceMode==0 && P.useSTF);
}

function monoDisplaySTF(values, holder, openShadows)
{
   if(!displaySTFEnabled())return null;
   if(!holder.stfStatistics)
   {
      var median=percentileFromHistogram(fineHistogramOfArray(values,65536),50);
      holder.stfStatistics={median:median,mad:madFromArray(values,median,65536)};
   }
   if ( openShadows )
   {
      var median=clamp(holder.stfStatistics.median,1e-8,1-1e-8);
      return {c0:0,m:Math.fround(mtfParameterForTarget(stfTargetValue(P.stfTargetMedian),median))};
   }
   return stfFromStatistics(holder.stfStatistics.median,holder.stfStatistics.mad);
}

// Standard PixInsight display process: its execution never changes pixels.
function transferMonoSTF(view, stf)
{
   var process=new ScreenTransferFunction;
   var row=stf==null ? [0,1,0.5,0,1] : [stf.c0,1,stf.m,0,1];
   process.STF=[row,[0,1,0.5,0,1],[0,1,0.5,0,1],[0,1,0.5,0,1]];
   if(!process.executeOn(view,false))throw new Error(tr("Transmission de la STF impossible.","Cannot transfer the STF."));
}

function luminanceDataKey()
{
   var mix = P.combination == MULTISCALE ? [P.detailWeights,P.broadWeights,P.fusionScaleIndex] : activeWeights();
   return JSON.stringify([P.combination,mix,P.normalizeWeights,P.powerExponent,
      P.alignHistogramFoot,P.histFloorTarget,P.separateFootTargets,P.footTargets]);
}

function luminanceRangeKey(weights,correction)
{
   var mix = P.combination == MULTISCALE ? [P.detailWeights,P.broadWeights,P.fusionScaleIndex] : weights;
   return JSON.stringify([P.combination,mix,correction.shifts,correction.scale,P.powerExponent]);
}

function rememberLuminanceRange(cache,weights,correction,range)
{
   var key=luminanceRangeKey(weights,correction);
   if(!cache.rangeCache)cache.rangeCache=[];
   cache.rangeCache=cache.rangeCache.filter(function(entry){return entry.key!=key;});
   cache.rangeCache.unshift({key:key,range:range});
   if(cache.rangeCache.length>8)cache.rangeCache.pop();
   return range;
}

// Use exact ranges whenever a shift or rescale can be necessary. The common
// bounded cases have an identity transform and require no full-image rescan.
function luminancePreviewRange(cache,mix)
{
   var weights=mix.weights,correction=mix.floorCorrection;
   var key=luminanceRangeKey(weights,correction);
   if ( P.combination == MULTISCALE )
   {
      // A reduced image can lose detail or gain extrema at the transition.
      // Use its measured range for interactive display, enlarged to include
      // the native range if it is available from a previous full render.
      for ( var entry of cache.rangeCache || [] )
         if ( entry.key == key )
            return {minimum:Math.min(mix.minimum,entry.range.minimum),maximum:Math.max(mix.maximum,entry.range.maximum)};
      return {minimum:mix.minimum,maximum:mix.maximum};
   }
   for(var entry of cache.rangeCache || [])if(entry.key==key)return entry.range;
   var nonlinearPower = isNonlinearPowerMean();
   var lower=P.combination==1?-Infinity:0,upper=P.combination==1?-Infinity:0;
   for(var s=0;s<3;++s)
      if(weights[s]>0)
      {
         var a=weights[s]*(cache.minima[s]+correction.shifts[s])*correction.scale;
         var b=weights[s]*(cache.maxima[s]+correction.shifts[s])*correction.scale;
         if(P.combination==1){lower=Math.max(lower,a);upper=Math.max(upper,b);}
         // A normalized power mean is bounded by its unweighted input extrema.
         // If a source exceeds 1, scan the actual mix to get the export range.
         else if(nonlinearPower)upper=Math.max(upper,(cache.maxima[s]+correction.shifts[s])*correction.scale);
         else {lower+=a;upper+=b;}
      }
   if(P.combination==2 || (lower>=0 && upper<=1))
      return rememberLuminanceRange(cache,weights,correction,{minimum:0,maximum:1});
   if(P.combination==1 && lower>=0)
      return rememberLuminanceRange(cache,weights,correction,{minimum:0,maximum:upper});
   var sources=collectSources(weights),minimum=Infinity,maximum=-Infinity;
   for(var y=0;y<sources.height;y+=BLOCK_ROWS)
   {
      var bottom=Math.min(sources.height,y+BLOCK_ROWS);
      var raw=readMixedBlock(sources,weights,new Rect(0,y,sources.width,bottom),sources.width*(bottom-y),correction);
      for(var i=0;i<raw.length;++i)
      {
         if(!isFinite(raw[i]))throw new Error(tr("Mélange non valide.","Invalid mix."));
         minimum=Math.min(minimum,raw[i]);maximum=Math.max(maximum,raw[i]);
      }
      CoreApplication.processEvents();
   }
   return rememberLuminanceRange(cache,weights,correction,{minimum:minimum,maximum:maximum});
}

function preparePreviewDisplay( cache, mix )
{
   if(mix.displayData)
   {
      var previous=mix.displayData;
      return {values:previous.values,hist:previous.hist,transform:previous.transform,
         stf:monoDisplaySTF(previous.values,previous)};
   }
   var range=luminancePreviewRange(cache,mix);
   var transform=normalizationForExport(range.minimum,range.maximum);
   var values = new Float32Array(mix.n), histogram = new Uint32Array(HIST_BINS);
   for ( var i = 0; i < mix.n; ++i )
   {
      var value = Math.fround((mix.out[i]+transform.addition)*transform.scale);
      // Average-buffer rounding can cross a normalized endpoint by a few ulps.
      if(isFinite(value)&&value>=-1e-6&&value<=1+1e-6)value=clamp01(value);
      if ( !isFinite(value) || value < 0 || value > 1 )
         throw new Error(tr("Valeur d'affichage non valide.","Invalid display sample."));
      values[i] = value;
      // Histogram and preview share this exact pre-STF range. Do not bin raw
      // values with clamp01: that piles every raw value >1 into the last bin.
      ++histogram[Math.round(value*(HIST_BINS-1))];
   }
   mix.displayData={values:values,hist:[histogram],transform:transform};
   return {values:values,hist:mix.displayData.hist,transform:transform,
      stf:monoDisplaySTF(values,mix.displayData)};
}

function histogramAxisLabel( value )
{
   if ( value==0 ) return "0";
   if ( Math.abs(value)>=10000 || Math.abs(value)<0.0001 ) return value.toExponential(2);
   return value.toFixed(4).replace(/\.?0+$/,"");
}

function selectedHistogram( cache, mix, selection )
{
   if ( selection==4 || selection==5 ) return overlayHistogram(cache,mix,selection==5);
   var source=[-1,1,2,0][selection]; // Final, Ha, OIII, SII.
   var empty={hist:[new Uint32Array(HIST_BINS)],minimum:0,maximum:1,source:source,available:false};
   if ( cache==null || mix==null ) return empty;
   if ( selection==0 && !mix.displayHistogram ) return empty;
   if ( selection==0 ) return {hist:mix.displayHistogram,minimum:0,maximum:1,source:-1,
      available:true,n:mix.n,low:mix.low,high:mix.high,inactive:false,colors:[HIST_FINAL_COLOR],labels:[tr("Finale","Final")]};
   if ( source==null || !cache.present[source] ) return empty;
   if ( !mix.sourceHistograms ) mix.sourceHistograms=[];
   if ( mix.sourceHistograms[source] ) return mix.sourceHistograms[source];
   var weights=mix.weights || weightsForCalculation(),correction=mix.floorCorrection;
   var shifts=[0,0,0],scales=[1,1,1],minimum=0,maximum=1;
   // Same data axis for all available sources. Expand it rather than clipping
   // negative samples or >1 samples; do not rescale individual histograms.
   for ( var s=0;s<3;++s )
      if ( cache.present[s] )
      {
         if ( weights[s]>0 && correction ) {shifts[s]=correction.shifts[s];scales[s]=correction.scale;}
         minimum=Math.min(minimum,(cache.minima[s]+shifts[s])*scales[s]);
         maximum=Math.max(maximum,(cache.maxima[s]+shifts[s])*scales[s]);
      }
   if ( !isFinite(minimum) || !isFinite(maximum) || !(maximum>minimum) )
      throw new Error(tr("Plage d'histogramme source non valide.","Invalid source histogram range."));
   var data=cache.data[source],histogram=new Uint32Array(HIST_BINS),low=0,high=0,span=maximum-minimum;
   for ( var i=0;i<data.length;++i )
   {
      var value=(data[i]+shifts[source])*scales[source];
      if ( !isFinite(value) ) throw new Error(tr("Pixel non valide dans l'histogramme source.","Invalid pixel in source histogram."));
      if ( value<0 ) ++low;if ( value>1 ) ++high;
      // The common full-resolution range contains all reduced source samples.
      // Clamp only the integer bin index against floating-point endpoint drift.
      var bin=clamp(Math.round((value-minimum)/span*(HIST_BINS-1)),0,HIST_BINS-1);
      ++histogram[bin];
   }
   var result={hist:[histogram],minimum:minimum,maximum:maximum,source:source,
      available:true,n:data.length,low:low,high:high,inactive:weights[source]==0,
      colors:[HIST_SOURCE_COLORS[source]],labels:[SOURCE_NAMES[source]]};
   mix.sourceHistograms[source]=result;
   return result;
}

function overlayHistogram( cache, mix, includeFinal )
{
   var result={hist:[],colors:[],labels:[],minimum:0,maximum:1,available:false,
      overlay:true,includeFinal:includeFinal,missing:[],inactiveSources:[]};
   if ( cache==null || mix==null ) {result.hist=[new Uint32Array(HIST_BINS)];return result;}
   if ( !mix.overlayHistograms ) mix.overlayHistograms={};
   var key=includeFinal?"sourcesFinal":"sources";
   if ( mix.overlayHistograms[key] ) return mix.overlayHistograms[key];
   for ( var s=0;s<3;++s )
   {
      var sourceHistogram=selectedHistogram(cache,mix,[3,1,2][s]);
      if ( !sourceHistogram.available ) {result.missing.push(SOURCE_NAMES[s]);continue;}
      result.hist.push(sourceHistogram.hist[0]);result.colors.push(HIST_SOURCE_COLORS[s]);result.labels.push(SOURCE_NAMES[s]);
      result.minimum=sourceHistogram.minimum;result.maximum=sourceHistogram.maximum;
      if ( sourceHistogram.inactive ) result.inactiveSources.push(SOURCE_NAMES[s]);
   }
   if ( includeFinal && mix.displayHistogram )
   {
      var histogram=mix.displayHistogram[0];
      if ( result.minimum!=0 || result.maximum!=1 )
      {
         // Rebin actual normalized pre-STF samples, not rounded histogram bin
         // centers, onto the SAME real-value axis as the corrected sources.
         histogram=new Uint32Array(HIST_BINS);
         var transform=mix.displayTransform,span=result.maximum-result.minimum;
         if ( !transform ) transform=preparePreviewDisplay(cache,mix).transform;
         for ( var i=0;i<mix.n;++i )
         {
            var value=Math.fround((mix.out[i]+transform.addition)*transform.scale);
            var bin=clamp(Math.round((value-result.minimum)/span*(HIST_BINS-1)),0,HIST_BINS-1);
            ++histogram[bin];
         }
      }
      result.hist.push(histogram);result.colors.push(HIST_FINAL_COLOR);result.labels.push(tr("Finale","Final"));
   }
   result.available=result.hist.length>0;
   if ( !result.available ) result.hist=[new Uint32Array(HIST_BINS)];
   mix.overlayHistograms[key]=result;
   return result;
}

function previewBitmap( cache, mix )
{
   var display = preparePreviewDisplay(cache,mix);
   mix.displayTransform = display.transform;
   mix.displayHistogram = display.hist;
   return renderMonoBitmap(cache.ww,cache.wh,display.values,display.stf);
}

function renderMonoBitmap( width, height, values, stf, transform )
{
   var image = new Image(width,height,1,ColorSpace.Gray,32,PixelSampleType.Float);
   try
   {
      var samples = new Float32Array(values.length);
      for ( var i = 0; i < values.length; ++i )
      {
         var value = transform ? clamp01((values[i]+transform.addition)*transform.scale) : values[i];
         samples[i] = stf == null ? value : applySTF(value,stf);
      }
      image.setSamples(samples,new Rect(0,0,width,height),0);
      return image.render();
   }
   finally { image.free(); }
}

function continuumMedian( values )
{
   values.sort(function(a,b) { return a-b; });
   var middle = Math.floor(values.length/2);
   return values.length % 2 ? values[middle] : (values[middle-1]+values[middle])/2;
}

// Measure an aperture flux after subtracting the median sky in a local annulus.
function continuumStarMeasurement( plane, x, y, radius, measureWidth )
{
   var outer = radius+7, innerSky = radius+3;
   var x0 = Math.floor(x)-outer, y0 = Math.floor(y)-outer, side = 2*outer+1;
   var samples = new Float64Array(side*side), sky = [];
   plane.image.getSamples(samples,new Rect(x0,y0,x0+side,y0+side),plane.channel);
   var sum=0,count=0,dx=0,dy=0,mx=0,my=0,peak=-Infinity;
   for ( var j = 0; j < side; ++j )
      for ( var i = 0; i < side; ++i )
      {
         var u = x0+i+0.5-x, v = y0+j+0.5-y, distance2 = u*u+v*v;
         var sample = samples[j*side+i];
         if ( distance2 <= radius*radius )
         {
            if ( !isFinite(sample) || sample >= 0.98 ) return null;
            peak=Math.max(peak,sample);
            sum += sample;
            mx += u*sample;
            my += v*sample;
            dx += u;
            dy += v;
            ++count;
         }
         else if ( distance2 >= innerSky*innerSky && distance2 <= outer*outer && isFinite(sample) )
            sky.push(sample);
      }
   if ( sky.length < 20 ) return null;
   var background = continuumMedian(sky);
   var noise = 1.4826*continuumMedian(sky.map(function(sample) { return Math.abs(sample-background); }));
   var flux = sum-count*background;
   if ( flux <= Math.max(1e-8,8*noise*Math.sqrt(count)) ) return null;
   var cx=(mx-dx*background)/flux,cy=(my-dy*background)/flux;
   if ( Math.hypot(cx,cy) > Math.max(2,radius/3) ) return null;
   if ( !measureWidth ) return {flux:flux};

   // Fit the near-core log profile around the measured centroid. The annulus
   // sky estimate and the lower signal cutoff keep the fit above the noise.
   var maxSignal=peak-background;
   var threshold=Math.max(0.18*maxSignal,5*noise);
   var sx=0,sy=0,sxx=0,syy=0,sxy=0,n=0;
   for ( var j=0; j<side; ++j )
      for ( var i=0; i<side; ++i )
      {
         var u=x0+i+0.5-x-cx,v=y0+j+0.5-y-cy,d2=u*u+v*v;
         var signal=samples[j*side+i]-background;
         if ( d2>radius*radius || !(signal>threshold) ) continue;
         var l=Math.log(signal/maxSignal);
         sx+=d2;sy+=l;sxx+=d2*d2;syy+=l*l;sxy+=d2*l;++n;
      }
   var vx=n*sxx-sx*sx,vy=n*syy-sy*sy,cov=n*sxy-sx*sy;
   if ( n<7 || !(vx>0&&vy>0&&cov<0) || cov*cov<0.82*vx*vy ) return null;
   var fwhm=GAUSSIAN_FWHM*Math.sqrt(-0.5*vx/cov);
   if ( !isFinite(fwhm) || fwhm<1 || fwhm>radius*1.6 ) return null;
   return {flux:flux,fwhm:fwhm};
}

// Aperture measurements use original pixels. Bounded detection tiles keep
// memory usage independent of the full dimensions of a large integration.
function estimateContinuum( views, indices, matchSizes )
{
   var planes = views.map(function(view,i)
   {
      if ( view == null || view.isNull )
         throw new Error(tr("Sélectionner toutes les couches linéaires avec étoiles.",
                            "Select all linear layers with stars."));
      var image = view.image, index = indices[i];
      if ( !supportedSourceImage(image) )
         throw new Error(tr("Choisir une image mono ou couleur réelle.","Select a real mono or color image."));
      return {id:view.id,image:image,channel:sourcePlaneChannel(view,index)};
   });
   var reference = planes[1], width = reference.image.width, height = reference.image.height;
   if ( planes.some(function(plane) { return plane.image.width != width || plane.image.height != height; }) )
      throw new Error(tr("Les couches de mesure doivent être alignées et de mêmes dimensions.",
                         "The measurement images must be aligned and have the same dimensions."));
   if ( planes.slice(1).some(function(plane) { return plane.id == planes[0].id; }) )
      throw new Error(tr("Choisir une référence large bande distincte de la couche étroite.",
                         "Choose a broadband reference distinct from the narrowband image."));
   if ( planes.length == 3 && planes[1].id == planes[2].id && planes[1].channel == planes[2].channel )
      throw new Error(tr("Pour la moyenne V+B, choisir deux couches mono distinctes ou une image RVB.",
                         "For the G+B mean, choose two distinct mono images or one RGB image."));
   // When matching sizes, measure total flux with apertures sized to the
   // widest profile. A small reference-derived aperture biases the ratio.
   var minimumRadius=matchSizes?Math.ceil(1.7*continuumStarWidths(planes).target):0;
   var stars=measureContinuumStars(planes,false,minimumRadius);
   var ratios=stars.map(function(samples)
   {
      var broadband=samples.length==3 ? 0.5*samples[1].flux+0.5*samples[2].flux : samples[1].flux;
      return samples[0].flux/broadband;
   }).filter(isFinite);
   if ( ratios.length < CONTINUUM_STARS_MIN )
      throw new Error(format(tr("Seulement %d étoiles utilisables. Choisir les couches avec étoiles, bien alignées.",
                                "Only %d usable stars. Select the aligned images with stars."),ratios.length));
   var median = continuumMedian(ratios);
   var spread = 1.4826*continuumMedian(ratios.map(function(ratio) { return Math.abs(ratio-median); }));
   var limit = Math.max(3.5*spread,0.02*median);
   var kept = ratios.filter(function(ratio) { return Math.abs(ratio-median) <= limit; });
   if ( kept.length < CONTINUUM_STARS_MIN || spread > 0.25*median )
      throw new Error(tr("Les rapports entre étoiles sont trop dispersés pour proposer un dosage fiable.",
                         "Stellar flux ratios are too scattered to suggest a reliable amount."));
   var percent = 100*continuumMedian(kept);
   if ( percent > 100 || continuumTick(percent) == 0 )
      throw new Error(format(tr("Dosage mesuré %.3f %% hors de la plage utilisable (0,1 à 100 %%). Vérifier l’échelle des couches.",
                                "Measured amount %.3f%% is outside the usable range (0.1 to 100%%). Check the image scales."),percent));
   return {percent:continuumTick(percent)/10,
           stars:kept.length,spread:100*spread};
}

function measureContinuumStars(planes,measureWidth,minimumRadius)
{
   var reference=planes[1],width=reference.image.width,height=reference.image.height;
   if ( Math.min(width,height) < 64 )
      throw new Error(tr("Image trop petite pour mesurer les étoiles et leur fond local.",
                         "Image is too small to measure stars and their local background."));
   var detector = new StarDetector;
   detector.allowClusteredSources = false;
   detector.upperLimit = 0.98;
   detector.minSNR = 8;
   var measurements=[], columns=Math.min(3,Math.ceil(width/896)), rows=Math.min(3,Math.ceil(height/896));
   var tileWidth = Math.min(896,Math.floor(width/columns)), tileHeight = Math.min(896,Math.floor(height/rows));
   for ( var row = 0; row < rows; ++row )
      for ( var col = 0; col < columns; ++col )
      {
         var left = Math.floor((col+0.5)*width/columns - tileWidth/2);
         var top = Math.floor((row+0.5)*height/rows - tileHeight/2);
         var tile = new Image, stars;
         try
         {
            tile.assign(reference.image,new Rect(left,top,left+tileWidth,top+tileHeight),
                        reference.channel,reference.channel);
            stars = detector.stars(tile);
         }
         finally { tile.free(); }
         var accepted = 0;
         for ( var s = 0; s < Math.min(stars.length,240) && accepted < 45; ++s )
         {
            var star = stars[s];
            var radius=Math.max(measureWidth?9:6,minimumRadius||0,
                                Math.ceil(0.8*Math.max(star.rect.width,star.rect.height)));
            if ( radius>Math.max(21,minimumRadius||0) ) continue;
            var x = star.pos.x, y = star.pos.y, margin = radius+8;
            if ( x < margin || x >= tileWidth-margin || y < margin || y >= tileHeight-margin ) continue;
            var separation = 2*radius+7;
            if ( stars.some(function(other)
            {
               if ( other == star ) return false;
               var dx = other.pos.x-x, dy = other.pos.y-y;
               return dx*dx+dy*dy < separation*separation;
            }) ) continue;
            var measured=planes.map(function(plane){return continuumStarMeasurement(plane,left+x,top+y,radius,measureWidth);});
            if ( measured.some(function(sample){return sample==null || !isFinite(sample.flux);}) ) continue;
            measurements.push(measured);
            ++accepted;
         }
      }
   return measurements;
}

function continuumEstimateDialog( line, reference, measurementIds )
{
   var starless=P.continuumStarless;
   var assigned=P.ids.concat(P.rgbIds);
   var dialog = new Dialog;
   dialog.windowTitle = tr("Estimer le continuum · ","Estimate continuum · ") + SOURCE_NAMES[line];
   var instructions = new Label(dialog);
   instructions.wordWrapping = true;
   instructions.setScaledMinWidth(460);
   instructions.text=starless ?
      tr("Sélectionne les masters linéaires avec étoiles correspondant aux images starless. Ils doivent être alignés et à la même échelle de signal que les couches à corriger.",
         "Select the linear masters with stars corresponding to the starless images. They must be registered and on the same intensity scale as the layers to be corrected.") :
      tr("Mesure sur les sources avec étoiles attribuées au traitement.",
         "Measuring the images with stars already assigned to the operation.");
   var sources = [line].concat(CONTINUUM_REFS[reference].map(function(channel){return channel+3;})), lists = [];
   var sharedRGB=null;
   var status = new Label(dialog);
   status.wordWrapping = true;
   status.setScaledMinHeight(42);
   var calculate = new PushButton(dialog), apply = new PushButton(dialog), cancel = new PushButton(dialog);
   calculate.text = tr("Calculer","Calculate");
   apply.text = tr("Appliquer","Apply");
   apply.enabled = false;
   cancel.text = tr("Annuler","Cancel");
   var measurement = null, busy = false;
   dialog.sizer = new VerticalSizer;
   dialog.sizer.margin = 10;
   dialog.sizer.spacing = 7;
   dialog.sizer.add(instructions);
   for ( let index of sources )
   {
      var row = new HorizontalSizer, label = new Label(dialog);
      row.spacing = 5;
      label.text=index<3?SOURCE_NAMES[index]+" / "+tr("SHO couleur","color SHO"):
                         rgbLabel(index-3)+" / "+tr("RVB couleur","color RGB");
      label.setScaledFixedWidth(126);
      var list = new ViewList(dialog);
      list.getMainViews();
      var previous=findView(starless?measurementIds[index]:assigned[index]);
      if ( starless && previous==null )
      {
         var start=index<3?0:3;
         for ( var c=start; c<start+3; ++c )
         {
            var candidate=findView(measurementIds[c]);
            if ( candidate!=null && candidate.image.isColor ) { previous=candidate;break; }
         }
      }
      list.currentView=previous;
      list.enabled=starless;
      list.onViewSelected = function()
      {
         measurement = null;
         apply.enabled = false;
         status.text = "";
         if ( index>=3 && sharedRGB!=null )
         {
            var g=lists[1].currentView,b=lists[2].currentView;
            sharedRGB.currentView=g!=null && !g.isNull && g.image.isColor &&
               b!=null && !b.isNull && g.id==b.id ? g : null;
         }
      };
      lists.push(list);
      row.add(label);
      row.add(list,100);
      dialog.sizer.add(row);
   }
   if ( starless && sources.length==3 )
   {
      sharedRGB=new ViewList(dialog);sharedRGB.getMainViews();
      var current=lists[1].currentView,blue=lists[2].currentView;
      if ( current!=null && !current.isNull && current.image.isColor &&
           blue!=null && !blue.isNull && blue.id==current.id ) sharedRGB.currentView=current;
      sharedRGB.onViewSelected=function(view)
      {
         if ( busy || view==null || view.isNull ) return;
         if ( !supportedSourceImage(view.image) || !view.image.isColor )
         {
            status.text=tr("Choisir une image RVB pour attribuer V et B.","Choose an RGB image to assign G and B.");
            measurement=null;apply.enabled=false;
            return;
         }
         lists[1].currentView=view;lists[2].currentView=view;
         measurement=null;apply.enabled=false;status.text="";
      };
      var sharedRow=new HorizontalSizer;sharedRow.spacing=5;
      var sharedLabel=makeLabel(dialog,tr("RVB → V et B","RGB → G and B"));
      sharedLabel.setScaledFixedWidth(126);
      sharedRow.add(sharedLabel);sharedRow.add(sharedRGB,100);
      dialog.sizer.add(sharedRow);
   }
   dialog.sizer.add(status);
   var buttons = new HorizontalSizer;
   buttons.spacing = 5;
   buttons.addStretch();
   buttons.add(calculate);
   buttons.add(apply);
   buttons.add(cancel);
   dialog.sizer.add(buttons);
   var autoMeasure=null;
   calculate.onClick = function()
   {
      if ( busy ) return;
      if ( autoMeasure!=null ) autoMeasure.stop();
      busy = true;
      dialog.enabled = false;
      measurement = null;
      apply.enabled = false;
      status.text = tr("Mesure des étoiles…","Measuring stars…");
      try
      {
         CoreApplication.processEvents();
         var views=sources.map(function(index,i)
         {
            return starless?lists[i].currentView:findView(assigned[index]);
         });
         if ( starless && views.some(function(view){return view!=null && !view.isNull && assigned.indexOf(view.id)>=0;}) )
            throw new Error(tr("Sélectionne les versions avec étoiles, distinctes des couches starless attribuées au traitement.",
                               "Select the versions with stars, distinct from the starless layers assigned to the operation."));
         for ( var i=0; i<views.length; ++i )
         {
            if ( views[i]!=null && !views[i].isNull ) continue;
            throw new Error(sourceSlotLabel(sources[i])+ (starless ?
               tr(" — sélectionner le master avec étoiles."," — select the master with stars.") :
               tr(" — attribuer la source dans la fenêtre principale."," — assign the source in the main window.")));
         }
         measurement=estimateContinuum(views,sources,!starless && P.continuum[line].matchStars);
         status.text = format(tr("%.1f %% · %d étoiles retenues · dispersion %.2f point(s)",
                                 "%.1f%% · %d stars retained · spread %.2f percentage points"),
                              measurement.percent,measurement.stars,measurement.spread);
         apply.enabled = true;
      }
      catch ( e ) { status.text = errText(e); }
      finally
      {
         busy = false;
         dialog.enabled = true;
      }
   };
   apply.onClick = function() { if ( !busy && measurement ) dialog.ok(); };
   cancel.onClick = function() { if ( !busy ) dialog.cancel(); };
   dialog.onClose = function() { return !busy; };
   calculate.visible=starless;
   dialog.adjustToContents();
   if ( !starless )
   {
      autoMeasure=new Timer;
      autoMeasure.periodic=false;
      autoMeasure.interval=0.1;
      autoMeasure.onTimeout=calculate.onClick;
      autoMeasure.start();
   }
   var accepted;
   try { accepted=dialog.execute(); }
   finally
   {
      if ( autoMeasure!=null ) { autoMeasure.stop();autoMeasure.onTimeout=null; }
   }
   if ( !accepted || measurement==null ) return null;
   if ( starless )
      for ( var i=0; i<sources.length; ++i ) measurementIds[sources[i]]=lists[i].currentView.id;
   return measurement;
}

function continuumPair(line)
{
   var narrow=findView(P.ids[line]), name=SOURCE_NAMES[line], setting=P.continuum[line];
   if ( narrow==null )
      throw new Error(tr("Attribuer la couche ","Assign the layer ")+name+".");
   if ( !supportedSourceImage(narrow.image) )
      throw new Error(name+tr(" nécessite une couche mono ou une image SHO couleur réelle.",
                             " requires a real mono layer or color SHO image."));
   var width=narrow.image.width,height=narrow.image.height;
   var percent=setting.selected?setting.percent:0;
   var channels=percent>0?CONTINUUM_REFS[setting.reference]:[];
   var references=channels.map(function(channel)
   {
      var view=findView(P.rgbIds[channel]), label=rgbLabel(channel);
      if ( view==null )
         throw new Error(name+tr(" — attribuer la référence "," — assign reference ")+label+".");
      var image=view.image;
      if ( !supportedSourceImage(image) )
         throw new Error(label+tr(" nécessite une image mono ou RVB réelle."," requires a real mono or RGB image."));
      if ( view.id==narrow.id )
         throw new Error(name+tr(" — choisir une référence distincte."," — choose a distinct reference."));
      if ( image.width!=width || image.height!=height )
         throw new Error(name+tr(" — aligner et recadrer la référence "," — register and crop reference ")+label+
                         tr(" aux mêmes dimensions."," to the same dimensions."));
      return {view:view,channel:sourcePlaneChannel(view,channel)};
   });
   return {line:line,width:width,height:height,percent:percent,enabled:setting.selected,
           matchStars:percent>0 && !P.continuumStarless && setting.matchStars,
           background:percent>0?setting.background:0,preserve:setting.preserve,
           planes:[{view:narrow,channel:sourcePlaneChannel(narrow,line)}].concat(references)};
}

function continuumStarWidths(planes)
{
   var stars=measureContinuumStars(planes,true);
   if ( stars.length<CONTINUUM_STARS_MIN )
      throw new Error(format(tr("Seulement %d étoiles utilisables pour harmoniser les tailles. Vérifier les sources avec étoiles et leur alignement.",
                                "Only %d usable stars for size matching. Check that the sources contain stars and are registered."),stars.length));
   var widths=planes.map(function(plane,index)
   {
      return continuumMedian(stars.map(function(row){return row[index].fwhm;}));
   });
   return {widths:widths,target:Math.max.apply(null,widths),stars:stars.length};
}

function measureContinuumPSF(pair,dialog)
{
   if ( !pair.matchStars ) return null;
   var key=JSON.stringify(pair.planes.map(function(plane){return [plane.view.id,plane.channel];}));
   if ( dialog && dialog.continuumPSFCache[key] ) return dialog.continuumPSFCache[key];
   if ( dialog ) dialog.statusLabel.text=tr("Mesure de la taille des étoiles…","Measuring star sizes…");
   var planes=pair.planes.map(function(plane){return {image:plane.view.image,channel:plane.channel};});
   var match=continuumStarWidths(planes),target=match.target;
   match.kernels=match.widths.map(function(width)
   {
      if ( target-width<0.08 ) return null;
      var sigma=Math.sqrt(target*target-width*width)/GAUSSIAN_FWHM;
      var radius=Math.ceil(4*sigma);
      var weights=[],sum=0;
      for ( var i=-radius; i<=radius; ++i )
      {
         var weight=Math.exp(-0.5*(i/sigma)*(i/sigma));
         weights.push(weight);sum+=weight;
      }
      return {sigma:sigma,radius:radius,weights:new Vector(weights.map(function(value){return value/sum;}))};
   });
   if ( dialog ) dialog.continuumPSFCache[key]=match;
   return match;
}

function continuumPSFLabel(pair,match)
{
   var names=[SOURCE_NAMES[pair.line]].concat(CONTINUUM_REFS[P.continuum[pair.line].reference].map(rgbLabel));
   var measured=match.widths.map(function(value,i){return names[i]+" "+value.toFixed(2);}).join(" · ");
   if ( !match.kernels.some(function(kernel){return kernel!=null;}) )
      return format(tr("FWHM %.2f px · tailles proches sur %d étoiles","FWHM %.2f px · sizes close on %d stars"),match.target,match.stars);
   return format(tr("FWHM %s → %.2f px (%d étoiles)","FWHM %s → %.2f px (%d stars)"),measured,match.target,match.stars);
}

// Convolve with a halo at every block boundary, then copy only the central
// rectangle. Both the reduced preview and export use full-resolution kernels.
function readContinuumSamples(image,channel,rect,values,kernel)
{
   if ( !kernel )
   {
      image.getSamples(values,rect,channel);
      return;
   }
   var r=kernel.radius;
   var padded=new Rect(Math.max(0,rect.x0-r),Math.max(0,rect.y0-r),
                       Math.min(image.width,rect.x1+r),Math.min(image.height,rect.y1+r));
   var temporary=new Image;
   try
   {
      temporary.assign(image,padded,channel,channel);
      temporary.convolveSeparable(kernel.weights,kernel.weights);
      temporary.getSamples(values,new Rect(rect.x0-padded.x0,rect.y0-padded.y0,
                                          rect.x1-padded.x0,rect.y1-padded.y0),0);
   }
   finally { temporary.free(); }
}

function subtractContinuum(planes, percent)
{
   var original=planes[0], reference=planes[1], second=planes[2];
   var amount=percent/100, values=new Float64Array(original.length);
   for ( var i=0; i<values.length; ++i )
   {
      var broadband=second?(reference[i]+second[i])/2:reference?reference[i]:0;
      values[i]=original[i]-amount*broadband;
      if ( !isFinite(values[i]) )
         throw new Error(tr("Les sources contiennent un pixel non valide.","The sources contain a non-finite pixel."));
   }
   return values;
}

// Sample the same grid of original pixels at every preview resolution.
function continuumSamplePlane(plane,kernel)
{
   var image=plane.view.image,width=image.width,height=image.height;
   var stepX=Math.max(1,Math.ceil(width/256)),stepY=Math.max(1,Math.ceil(height/256));
   var values=new Float64Array(Math.ceil(width/stepX)*Math.ceil(height/stepY));
   var rows=kernel?BLOCK_ROWS:1;
   var block=new Float64Array(width*rows),index=0;
   for ( var y=0; y<height; y+=kernel?rows:stepY )
   {
      var bottom=Math.min(height,y+rows);
      readContinuumSamples(image,plane.channel,new Rect(0,y,width,bottom),block.subarray(0,width*(bottom-y)),kernel);
      for ( var yy=Math.ceil(y/stepY)*stepY; yy<bottom; yy+=stepY )
         for ( var x=0; x<width; x+=stepX ) values[index++]=block[(yy-y)*width+x];
   }
   return values;
}

function continuumBackground(pair,sampled,originalMin,correctedMin)
{
   var background={mode:pair.background,addition:0,replacement:null,anchor:0};
   if ( !pair.background ) return background;
   if ( pair.background==CONTINUUM_PROTECT )
   {
      background.anchor=sampledPercentiles(sampled[0],[0.10])[0];
      var reference=sampled[2]?sampled[1].map(function(value,i){return (value+sampled[2][i])/2;}):sampled[1];
      // Permit a shared background offset. Limit only the extra removal
      // above the broadband background so a uniform pedestal stays uniform.
      background.baseline=sampledPercentiles(reference,[0.10])[0]*pair.percent/100;
      background.preserve=pair.preserve/100;
      return background;
   }
   var corrected=subtractContinuum(sampled,pair.percent);
   if ( pair.background==CONTINUUM_MEDIAN && correctedMin<0 )
   {
      var nonnegative=corrected.filter(function(value){return value>=0;});
      if ( !nonnegative.length )
         throw new Error(tr("Aucun pixel corrigé non négatif dans l’échantillon. Réduis le dosage pour calculer la médiane.",
                            "No nonnegative corrected pixels in the sample. Reduce the amount to calculate the median."));
      background.replacement=sampledPercentiles(nonnegative,[0.5])[0];
   }
   if ( pair.background==CONTINUUM_FOOT )
   {
      var originalFoot=sampledPercentiles(sampled[0],[0.001])[0];
      var correctedFoot=sampledPercentiles(corrected,[0.001])[0];
      background.addition=Math.max(0,originalFoot-correctedFoot,originalMin-correctedMin);
      background.anchor=originalFoot;
   }
   return background;
}

function adjustedContinuumValue(value,background,original)
{
   if ( background.mode==CONTINUUM_PROTECT )
   {
      var base=original-background.baseline;
      var requested=base-value;
      if ( requested<=0 ) return value;
      var available=(1-background.preserve)*Math.max(0,original-background.anchor);
      if ( available<=0 ) return base;
      // Start easing off at 80% of the removable signal. The correction
      // approaches the per-pixel limit smoothly as the requested removal grows.
      var knee=0.8*available;
      if ( requested<=knee ) return value;
      var width=available-knee;
      return base-available+width*(width/(width+requested-knee));
   }
   return background.replacement!==null && value<0 ? background.replacement : value+background.addition;
}

function continuumExportTransform(minimum,maximum,background)
{
   var transform=normalizationForExport(minimum,maximum);
   var anchor=background.anchor;
   if ( background.mode!=CONTINUUM_FOOT || anchor<=0 || anchor>=1 ) return transform;
   var addition=minimum<0?-minimum+0.0001:0,peak=maximum+addition;
   if ( peak<=1 ) return transform;
   // Keep the original foot as a pivot if bright pixels need compression.
   var scale=(1-anchor)/(peak-anchor);
   addition+=anchor*(1/scale-1);
   return isFinite(addition)&&isFinite(scale)&&scale>0 ?
      {addition:addition,scale:scale,applied:true} : transform;
}

function continuumBackgroundLabel(background)
{
   if ( background.mode==CONTINUUM_FOOT )
      return format(tr("Pied aligné · décalage +%.6f","Aligned foot · shift +%.6f"),background.addition);
   if ( background.mode==CONTINUUM_MEDIAN )
      return background.replacement===null ? tr("Aucun négatif à remplacer","No negatives to replace") :
         format(tr("Négatifs remplacés par %.6f","Negatives replaced with %.6f"),background.replacement);
   if ( background.mode==CONTINUUM_PROTECT )
      return format(tr("Soustraction limitée sur %.2f %% des pixels","Subtraction limited on %.2f%% of pixels"),background.limitedPercent);
   return "";
}

function continuumDisplayData(values,minimum,maximum)
{
   // Fit the viewing range independently of export. Keeping a good spread on
   // [0,1] lets the display STF resolve weak structure in low-contrast data.
   var span=maximum-minimum;
   var transform=span>1e-12?{addition:-minimum,scale:1/span}:normalizationForExport(minimum,maximum);
   return {transform:transform,values:Float32Array.from(values,function(value)
   {
      return clamp01((value+transform.addition)*transform.scale);
   })};
}

function continuumHistogram(preview)
{
   var measured=P.continuumMeasuredRange;
   if ( preview.histogram && preview.histogram.measured==measured ) return preview.histogram;
   var minimum=preview.minimum,maximum=measured?preview.maximum:Math.max(1,preview.maximum);
   if ( minimum==maximum ) maximum=minimum+1;
   var hist=[new Uint32Array(HIST_BINS)];
   if ( preview.enabled ) hist.push(new Uint32Array(HIST_BINS));
   var original=preview.source.data,corrected=preview.corrected;
   for ( var i=0; i<original.length; ++i )
   {
      ++hist[0][Math.round((original[i]-minimum)/(maximum-minimum)*(HIST_BINS-1))];
      if ( preview.enabled ) ++hist[1][Math.round((corrected[i]-minimum)/(maximum-minimum)*(HIST_BINS-1))];
   }
   preview.histogram={measured:measured,minimum:minimum,maximum:maximum,hist:hist};
   return preview.histogram;
}

function continuumPreview(dialog,pair)
{
   var step=Math.max(1,Math.ceil(Math.max(pair.width,pair.height)/PREVIEW_SIZES[P.previewSizeIndex]));
   var ww=Math.ceil(pair.width/step),wh=Math.ceil(pair.height/step);
   var match=measureContinuumPSF(pair,dialog);
   var key=JSON.stringify([pair.planes.map(function(plane){return [plane.view.id,plane.channel];}),step,
                           pair.percent,pair.enabled,pair.background,pair.preserve,match?match.widths:null]);
   if ( dialog.lastContinuum && dialog.lastContinuum.key==key ) return dialog.lastContinuum;
   function preparedPlane(plane,kernel)
   {
      var k=JSON.stringify([plane.view.id,plane.channel,step,kernel?kernel.sigma:0]);
      var entry=dialog.continuumCache[k];
      if ( !entry )
      {
         entry={};
         dialog.statusLabel.text=tr("Préparation : ","Preparing: ")+plane.view.id;
         entry.data=blockAverageView(plane.view,plane.channel,step,ww,wh,entry,kernel);
         dialog.continuumCache[k]=entry;
      }
      return entry;
   }
   var source=preparedPlane(pair.planes[0],null),original=source.data;
   var reduced=pair.planes.map(function(plane,index)
   {
      return preparedPlane(plane,match?match.kernels[index]:null);
   });
   var corrected=pair.percent>0?subtractContinuum(reduced.map(function(entry){return entry.data;}),pair.percent):original;
   var originalMin=Infinity,originalMax=-Infinity,correctedMin=Infinity,correctedMax=-Infinity,negative=0;
   for ( var i=0; i<corrected.length; ++i )
   {
      originalMin=Math.min(originalMin,original[i]);originalMax=Math.max(originalMax,original[i]);
      correctedMin=Math.min(correctedMin,corrected[i]);correctedMax=Math.max(correctedMax,corrected[i]);
      if ( corrected[i]<0 ) ++negative;
   }
   var sampled=pair.background?pair.planes.map(function(plane,index)
   {
      var entry=reduced[index];
      if ( !entry.sample ) entry.sample=continuumSamplePlane(plane,match?match.kernels[index]:null);
      return entry.sample;
   }):null;
   var background=continuumBackground(pair,sampled,reduced[0].minimum,correctedMin);
   var rawNegative=negative;
   if ( background.addition>0 || background.replacement!==null || pair.background==CONTINUUM_PROTECT )
   {
      correctedMin=Infinity;correctedMax=-Infinity;negative=0;
      var limited=0;
      for ( var i=0; i<corrected.length; ++i )
      {
         var value=adjustedContinuumValue(corrected[i],background,reduced[0].data[i]);
         if ( value!==corrected[i] ) ++limited;
         corrected[i]=value;
         correctedMin=Math.min(correctedMin,value);correctedMax=Math.max(correctedMax,value);
         if ( value<0 ) ++negative;
      }
      background.limitedPercent=100*limited/corrected.length;
   }
   if ( !source.display ) source.display=continuumDisplayData(original,originalMin,originalMax);
   dialog.lastContinuum={key:key,line:pair.line,ww:ww,wh:wh,step:step,source:source,corrected:corrected,enabled:pair.enabled,
                         minimum:Math.min(0,originalMin,correctedMin),maximum:Math.max(0,originalMax,correctedMax),
                         correctedMin:correctedMin,correctedMax:correctedMax,negative:negative,
                         rawNegative:rawNegative,background:background,match:match};
   return dialog.lastContinuum;
}

function continuumBlock(pair,rect,count,match)
{
   var planes=pair.planes.map(function(plane,index)
   {
      var values=new Float64Array(count);
      readContinuumSamples(plane.view.image,plane.channel,rect,values,match?match.kernels[index]:null);
      return values;
   });
   return {original:planes[0],corrected:subtractContinuum(planes,pair.percent)};
}

function renderContinuumLayers(dialog,lines)
{
   if ( lines.length==0 )
      throw new Error(tr("Cocher une couche attribuée à créer.","Check an assigned layer to create."));
   if ( lines.some(function(line){return !P.continuum[line].selected;}) )
      throw new Error(tr("Activer la soustraction sur les couches à créer.","Enable subtraction for the layers to create."));
   var pairs=lines.map(continuumPair), results=[], windows=[];
   try
   {
      for ( var pair of pairs )
      {
         var name=SOURCE_NAMES[pair.line], width=pair.width, height=pair.height;
         var match=measureContinuumPSF(pair,dialog);
         function samplePlane(plane,index){return continuumSamplePlane(plane,match?match.kernels[index]:null);}
         var minimum=Infinity,maximum=-Infinity,originalMinimum=Infinity,nonnegativeMinimum=Infinity;
         var negative=0,limited=0,samples=[];
         var protect=pair.background==CONTINUUM_PROTECT;
         var background=protect?continuumBackground(pair,pair.planes.map(samplePlane)):null;
         var sampleStep=Math.max(1,Math.ceil(width*height/65536));
         for ( var y=0; y<height; y+=BLOCK_ROWS )
         {
            var bottom=Math.min(height,y+BLOCK_ROWS);
            var block=continuumBlock(pair,new Rect(0,y,width,bottom),width*(bottom-y),match);
            var values=block.corrected;
            for ( var i=0; i<values.length; ++i )
            {
               var value=values[i];
               if ( value<0 ) ++negative;
               if ( protect )
               {
                  value=adjustedContinuumValue(value,background,block.original[i]);
                  if ( value!==values[i] ) ++limited;
                  values[i]=value;
               }
               minimum=Math.min(minimum,value);
               maximum=Math.max(maximum,value);
               if ( pair.background==CONTINUUM_MEDIAN && value>=0 ) nonnegativeMinimum=Math.min(nonnegativeMinimum,value);
               if ( pair.background==CONTINUUM_FOOT ) originalMinimum=Math.min(originalMinimum,block.original[i]);
            }
            for ( var i=(sampleStep-(width*y)%sampleStep)%sampleStep; i<values.length; i+=sampleStep )
               samples.push(values[i]);
            if ( dialog && y%(BLOCK_ROWS*8)==0 )
            {
               dialog.statusLabel.text=name+format(tr(" — vérification %.0f %%"," — checking %.0f%%"),100*bottom/height);
               CoreApplication.processEvents();
            }
         }
         if ( protect ) background.limitedPercent=100*limited/(width*height);
         else
         {
            var sampled=pair.background?pair.planes.map(samplePlane):null;
            background=continuumBackground(pair,sampled,originalMinimum,minimum);
         }
         if ( background.replacement!==null )
         {
            minimum=Math.min(nonnegativeMinimum,background.replacement);
            maximum=Math.max(maximum,background.replacement);
         }
         minimum+=background.addition;maximum+=background.addition;
         var transform=continuumExportTransform(minimum,maximum,background);
         var id=validId(name+"_Continuum"), window=new ImageWindow(width,height,1,32,true,false,id);
         if ( window==null || window.isNull )
            throw new Error(tr("Création de l’image impossible.","Cannot create the image.")+" "+id);
         windows.push(window);
         var view=window.mainView;
         view.beginProcess(UndoFlag.NoSwapFile);
         try
         {
            for ( var y=0; y<height; y+=BLOCK_ROWS )
            {
               var bottom=Math.min(height,y+BLOCK_ROWS),rect=new Rect(0,y,width,bottom);
               var block=continuumBlock(pair,rect,width*(bottom-y),match);
               var values=block.corrected,output=new Float32Array(values.length);
               for ( var i=0; i<values.length; ++i )
               {
                  var value=Math.fround((adjustedContinuumValue(values[i],background,block.original[i])+transform.addition)*transform.scale);
                  if ( !isFinite(value) || value<0 || value>1 )
                     throw new Error(tr("Valeur de sortie non valide.","Invalid output sample."));
                  output[i]=value;
               }
               view.image.setSamples(output,rect,0);
               if ( dialog && y%(BLOCK_ROWS*8)==0 )
               {
                  dialog.statusLabel.text=name+format(tr(" — création %.0f %%"," — creating %.0f%%"),100*bottom/height);
                  CoreApplication.processEvents();
               }
            }
         }
         finally { view.endProcess(); }
         var display=Float32Array.from(samples,function(value)
         {
            var adjusted=protect?value:adjustedContinuumValue(value,background);
            return (adjusted+transform.addition)*transform.scale;
         });
         transferMonoSTF(view,monoDisplaySTF(display,{},P.continuumOpenShadows));
         var detail=id+format(tr(" — dosage %.1f %% | brut sous 0 : %.2f %% | normalisation : ajout %.8f, facteur %.8f",
                                  " — amount %.1f%% | raw below zero: %.2f%% | normalization: addition %.8f, scale %.8f"),
                              pair.percent,100*negative/(width*height),transform.addition,transform.scale);
         var backgroundLabel=continuumBackgroundLabel(background);
         if ( backgroundLabel ) detail+=" | "+backgroundLabel;
         if ( match ) detail+=" | "+continuumPSFLabel(pair,match);
         results.push(detail);
      }
      for ( var window of windows ) { window.show(); window.zoomToFit(); }
   }
   catch ( e )
   {
      for ( var window of windows ) if ( !window.isNull ) window.forceClose();
      throw e;
   }
   for ( var detail of results ) console.writeln(detail);
   if ( dialog ) dialog.statusLabel.text=results.join("\n");
   return windows;
}

function readMixedBlock( sources, weights, rect, count, correction, fusion )
{
   if ( correction == null ) correction = {shifts:[0,0,0],scale:1};
   if ( fusion )
   {
      // Include the full support of every pass. Internal block boundaries
      // never act as image edges for pixels kept in the result.
      var top = Math.max(0,rect.y0-fusion.halo), bottom = Math.min(sources.height,rect.y1+fusion.halo);
      var width = sources.width, height = bottom-top;
      var padded = new Rect(0,top,width,bottom);
      var buffer = new Float64Array(width*height);
      return fuseMultiscale(width,height,(rect.y0-top)*width,count,fusion,correction,function(s){
         sources.views[s].image.getSamples(buffer,padded,sourcePlaneChannel(sources.views[s],s));
         for ( var i = 0; i < buffer.length; ++i )
            if ( !isFinite(buffer[i]) ) throw new Error(tr("Pixel source non valide : ","Non-finite source pixel: ")+SOURCE_NAMES[s]);
         return buffer;
      });
   }
   var out = initializeMix(count);
   var nonlinearPower = isNonlinearPowerMean();
   for ( var s = 0; s < 3; ++s )
      if ( weights[s] > 0 )
      {
         var input = new Float64Array(count);
         sources.views[s].image.getSamples(input,rect,sourcePlaneChannel(sources.views[s],s));
         for ( var i = 0; i < count; ++i )
         {
            if ( !isFinite(input[i]) ) throw new Error(tr("Pixel source non valide : ","Non-finite source pixel: ")+SOURCE_NAMES[s]);
            var adjusted = (input[i]+correction.shifts[s])*correction.scale;
            if ( P.combination == 2 && (adjusted < 0 || adjusted > 1) ) throw screenRangeError(s);
            if ( nonlinearPower && adjusted < 0 ) throw powerMeanRangeError(s);
         }
         combineInto(out,input,weights[s],P.combination,correction.shifts[s],correction.scale,P.powerExponent);
      }
   return finishMix(out);
}

function fullRender( dialog )
{
   var weights = weightsForCalculation(), sources = collectSources(weights);
   var bands = P.combination == MULTISCALE ? fusionWeights() : null;
   var fusion = bands ? fusionFilter(bands,1) : null;
   var correction = {shifts:[0,0,0],scale:1,guarded:false};
   // Re-read originals for export so the guard and percentile cannot be based
   // on stale minima. Cache preparation never calls mixReduced or fullRender.
   if ( footCorrectionEnabled() ) correction = sourceFootCorrection(buildPreviewCache(dialog,true),weights);
   var W = sources.width, H = sources.height, minimum = Infinity, maximum = -Infinity;
   // Validate and measure the actual full-resolution mix, never the reduced preview.
   for ( var y = 0; y < H; y += BLOCK_ROWS )
   {
      var bottom = Math.min(H,y+BLOCK_ROWS), rect = new Rect(0,y,W,bottom);
      var samples = readMixedBlock(sources,weights,rect,W*(bottom-y),correction,fusion);
      for ( var i = 0; i < samples.length; ++i )
      {
         var value = samples[i];
         if ( !isFinite(value) ) throw new Error(tr("Mélange non valide.","Invalid mix."));
         minimum = Math.min(minimum,value); maximum = Math.max(maximum,value);
      }
      if ( dialog ) dialog.statusLabel.text = format(tr("Vérification : %.0f %%","Checking: %.0f %%"),100*bottom/H);
      CoreApplication.processEvents();
   }
   var transform = normalizationForExport(minimum,maximum);
   var id = validId("SHO_Luminance_"+["Mean","Lighten","Screen","PowerMean","Multiscale"][P.combination]);
   var window = new ImageWindow(W,H,1,32,true,false,id);
   if ( window == null || window.isNull ) throw new Error(tr("Création de l'image impossible.","Cannot create the image."));
   var view = window.mainView, completed = false;
   view.beginProcess(UndoFlag.NoSwapFile);
   try
   {
      for ( var y = 0; y < H; y += BLOCK_ROWS )
      {
         var bottom = Math.min(H,y+BLOCK_ROWS), rect = new Rect(0,y,W,bottom);
         var raw = readMixedBlock(sources,weights,rect,W*(bottom-y),correction,fusion), out = new Float32Array(raw.length);
         for ( var i = 0; i < raw.length; ++i )
         {
            var value = Math.fround((raw[i]+transform.addition)*transform.scale);
            if ( !isFinite(value) || value < 0 || value > 1 ) throw new Error(tr("Valeur de sortie invalide.","Invalid output sample."));
            out[i] = value;
         }
         view.image.setSamples(out,rect,0);
         if ( dialog ) dialog.statusLabel.text = format(tr("Création : %.0f %%","Rendering: %.0f %%"),100*bottom/H);
         CoreApplication.processEvents();
      }
      view.image.resetSelections();
      completed = true;
   }
   finally { view.endProcess(); if ( !completed ) window.forceClose(); }
   console.writeln(TITLE+" "+VERSION+" — "+id);
   console.writeln("SII="+P.ids[0]+" | Ha="+P.ids[1]+" | OIII="+P.ids[2]);
   var combination = combinationLabels()[P.combination];
   if ( P.combination == POWER_MEAN ) combination += format(" (p = %.1f)",P.powerExponent);
   if ( bands ) combination += format(" (σ = %d px)",FUSION_SCALES[P.fusionScaleIndex]);
   console.writeln(combination+" | "+
      ["Linear sources", "Nonlinear sources"][P.sourceMode]);
   var weightFormat = "SII %.8f | Ha %.8f | OIII %.8f";
   if ( bands )
   {
      var labels = fusionBandLabels();
      console.writeln(labels[0]+" | "+format(weightFormat,bands.fine[0],bands.fine[1],bands.fine[2]));
      console.writeln(labels[1]+" | "+format(weightFormat,bands.broad[0],bands.broad[1],bands.broad[2]));
   }
   else console.writeln(format(weightFormat,weights[0],weights[1],weights[2]));
   if ( footCorrectionEnabled() )
   {
      console.writeln(P.separateFootTargets?tr("Pieds séparés AVANT combinaison","Separate feet BEFORE combination"):tr("Pied commun AVANT combinaison","Common foot BEFORE combination"));
      for ( var s=0;s<3;++s ) if ( weights[s]>0 )
         console.writeln(SOURCE_NAMES[s]+format(tr(" : cible %.4f | pied effectif %.8f | décalage %.8f | protection minima : "," : target %.4f | effective foot %.8f | shift %.8f | minimum guard: "),correction.requestedTargets[s],correction.effectiveTargets[s],correction.shifts[s])+correction.guardedSources[s]);
      console.writeln(format(tr("Facteur commun sources %.8f","Common source scale %.8f"),correction.scale));
      console.writeln(format(tr("Décalages AVANT combinaison : SII %.8f | Ha %.8f | OIII %.8f","Shifts BEFORE combination: SII %.8f | Ha %.8f | OIII %.8f"),correction.shifts[0],correction.shifts[1],correction.shifts[2]));
   }
   console.writeln(format("min %.8f | max %.8f | addition %.8f | scale %.8f",minimum,maximum,transform.addition,transform.scale));
   // Attach only display metadata. The output samples above are untouched.
   var outputSTF=null;
   if(displaySTFEnabled())
   {
      var displayCache=buildPreviewCache(dialog,false);
      rememberLuminanceRange(displayCache,weights,correction,{minimum:minimum,maximum:maximum});
      var displayMix=mixReduced(displayCache);
      var display=preparePreviewDisplay(displayCache,displayMix);
      outputSTF=display.stf;
      displayMix.displayTransform=display.transform;displayMix.displayHistogram=display.hist;
      displayMix.cacheReference=displayCache;displayMix.dataKey=luminanceDataKey();
      if(dialog&&P.previewAuto)dialog.lastMix=displayMix;
   }
   transferMonoSTF(view,outputSTF);
   window.show(); window.zoomToFit();
   if ( dialog ) dialog.statusLabel.text = id + (transform.applied ? format(tr(" — remise à l'échelle ×%.6f"," — rescaled ×%.6f"),transform.scale) : tr(" — créée"," — created"));
   if(dialog&&outputSTF)dialog.statusLabel.text+=tr(" — STF d'affichage transmise (pixels conservés)"," — display STF transferred (pixels preserved)");
   return window;
}

function makeLabel( parent, text )
{
   var label = new Label(parent); label.text = text; return label;
}

function makeCombo( parent, items, index, callback )
{
   var combo = new ComboBox(parent);
   items.forEach(function(item){combo.addItem(item);});
   combo.currentItem = index; combo.onItemSelected = callback; return combo;
}

function makeButton( parent, text, callback )
{
   var button = new PushButton(parent); button.text = text; button.onClick = callback; return button;
}

function makeFootControl( parent, text, value, callback )
{
   var control=new NumericControl(parent);
   control.label.text=text;control.label.minWidth=parent.font.width(tr("Pied commun :","Common foot:"))+8;
   control.setReal(true);control.setRange(0,0.5);control.setPrecision(4);control.enableFixedPrecision(true);
   control.sliderValueToControl=function(tick){return clamp(Math.round(tick),0,5000)/10000;};
   control.controlValueToSlider=function(value){return clamp(Math.round(value*10000),0,5000);};
   control.slider.setRange(0,5000);control.slider.stepSize=1;control.slider.pageSize=1;
   control.setValue(value);control.onValueUpdated=callback;
   for(let direction of [-1,1])
   {
      let button=new ToolButton(control);button.text=direction<0?"−":"+";button.setScaledFixedSize(22,22);
      button.toolTip=tr("Modifier le pied cible de 0,0001.","Adjust the foot target by 0.0001.");
      button.onClick=function(){
         control.evaluate();var value=clamp(Math.round(control.value*10000)+direction,0,5000)/10000;
         control.setValue(value);control.onValueUpdated(value);
      };
      control.sizer.add(button);
      if(direction<0)control.decreaseButton=button;else control.increaseButton=button;
   }
   return control;
}

// Source-management workflow inspired by CommonCrop (Jacques Pouyaud).
// Independently implemented for the three SHOLuminance-AIP inputs; no CommonCrop code
// is incorporated. Existing image-processing and third-party notices are kept.
var SOURCE_IO = { directory: "" };

function sourceHtml( value )
{
   return String(value).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
}

// Return -1 for an unknown label, -2 for conflicting channel names.
function sourceIndexFromLabel( value )
{
   var label = String(value || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");
   var compact = label.replace(/[^a-z0-9]/g,"");
   var patterns = [
      /(?:^|[^a-z0-9])(?:sii|s2|s|sulfur|sulphur|soufre)(?=$|[^a-z0-9])/,
      /(?:^|[^a-z0-9])(?:ha|h|halpha)(?=$|[^a-z0-9])/,
      /(?:^|[^a-z0-9])(?:oiii|o3|o|oxygen|oxygene)(?=$|[^a-z0-9])/,
      /(?:^|[^a-z0-9])(?:r|red|rouge)(?=$|[^a-z0-9])/,
      /(?:^|[^a-z0-9])(?:g|green|vert)(?=$|[^a-z0-9])/,
      /(?:^|[^a-z0-9])(?:b|blue|bleu)(?=$|[^a-z0-9])/
   ];
   var matches = [];
   for ( var s = 0; s < patterns.length; ++s )
   {
      var match = patterns[s].test(label);
      if ( s == 0 ) match = match || /(?:sulfur|sulphur)(?:ii|2)/.test(compact);
      if ( s == 1 ) match = match || /hydrogenalpha|halpha/.test(compact);
      if ( s == 2 ) match = match || /oxygen(?:iii|3)/.test(compact);
      if ( match ) matches.push(s);
   }
   return matches.length == 1 ? matches[0] : (matches.length > 1 ? -2 : -1);
}

function sourceFilterText( window )
{
   var keywords = window.keywords;
   for ( var keyword of keywords )
      if ( String(keyword.name).trim().toUpperCase() == "FILTER" )
         return String(keyword.value).trim().replace(/^['"]|['"]$/g,"").trim();
   return "";
}

function sourceWindowLabel( window )
{
   return window.mainView.id + (window.filePath ? "  [" + File.extractNameAndExtension(window.filePath) + "]" : "");
}

function sourceIsAuxiliary( window )
{
   var text = window.mainView.id + " " + (window.filePath ? File.extractName(window.filePath) : "");
   return /rejection|slope[_ -]?map|(?:^|[_ -])(?:weight|coverage)[_ -]?map/i.test(text);
}

function sourceIdentity( window )
{
   var labels = [sourceFilterText(window), window.filePath ? File.extractName(window.filePath) : "", window.mainView.id];
   var names = ["FILTER", tr("fichier","file"), tr("identifiant","identifier")];
   for ( var i = 0; i < labels.length; ++i )
   {
      var index = sourceIndexFromLabel(labels[i]);
      if ( index != -1 ) return { index: index, evidence: names[i] + " = " + labels[i] };
   }
   return { index: -1, evidence: tr("filtre non reconnu","unrecognized filter") };
}

function sourceAssignmentProblem( view, index, ids )
{
   if ( view == null || view.isNull ) return "";
   var image = view.image;
   if ( image.isComplex ) return tr("Les images complexes ne sont pas prises en charge.","Complex images are not supported.");
   if ( !supportedSourceImage(image) )
      return SOURCE_NAMES[index]+tr(" nécessite une couche mono ou une image SHO couleur."," requires a mono layer or a color SHO image.");
   if ( P.operation==1 ) return "";
   for ( var s = 0; s < 3; ++s )
   {
      if ( s == index ) continue;
      var other = findView(ids[s]);
      if ( other != null && (other.image.width != image.width || other.image.height != image.height) )
         return format(tr("Dimensions %d x %d incompatibles avec %s (%d x %d).","Dimensions %d x %d do not match %s (%d x %d)."),
                       image.width,image.height,SOURCE_NAMES[s],other.image.width,other.image.height);
   }
   return "";
}

function sourcePathKey( path )
{
   return File.fullPath(path).replace(/\\/g,"/");
}

// Reuse all windows of an already open file, including multi-image XISF files.
function sourceWindowsForPath( path )
{
   var key = sourcePathKey(path), matches = [];
   for ( var window of ImageWindow.windows )
      if ( window != null && !window.isNull && window.filePath && sourcePathKey(window.filePath) == key )
         matches.push(window);
   if ( matches.length ) return { windows: matches, reused: true };
   var opened = ImageWindow.open(path);
   if ( opened == null || opened.length == 0 )
      throw new Error(tr("Impossible d'ouvrir : ","Cannot open: ") + path);
   for ( var window of opened ) window.show();
   return { windows: opened, reused: false };
}


// OSC dual-band extraction, SHORGB-AIP 1.5.2 (2026-12-13).
// Method A adapts the sensor profiles and green/blue OIII weighting from
// DBXtract 1.7 by Raúl Hussein (GPLv3). Each row stores the sensor name
// followed by approximate RGB responses in percent for H-alpha, SII and OIII.
// oscQE() expresses the red-channel correction and OIII weights as coefficients.
// Method B follows the Gaia XP stellar calibration workflow described in
// Lighthouse Suite's NBExtractPI 1.3.0 (GPLv3). NBExtractPI credits the
// extraction method to Franklin Marek / Seti Astro (NBExtract).
// SHORGB-AIP adds per-layer method selection, starless output using the
// original's calibration, and optional blending with the green or blue channel.
// See THIRD-PARTY-NOTICES.txt for upstream notices and COPYING for the GPLv3.
var oscSensors=[
   ["571",80,11,4,74,13,5,4,93,50], ["533",80,12,4,71,13,6,4,92,50],
   ["585",98,14,5,93,17,6,7,80,40], ["294",90,12,4,78,13,6,5,92,48],
   ["183",77,11,4,66,13,6,5,92,47], ["071",75,9,3,68,13,4,4,65,50],
   ["410",80,11,4,72,13,5,4,92,45], ["178",78,11,5,66,13,5,5,92,47],
   ["455",66,6,2,57,8,3,3,68,40], ["094",79,9,2,77,11,3,4,66,45],
   ["462",81,20,9,76,23,12,5,78,45], ["662",87,36,6,82,34,7,5,92,40],
   ["678",93,28,9,85,32,12,7,85,45], ["676",93,28,10,85,40,13,5,85,45],
   ["366",80,13,4,67,14,5,8,88,47], ["193",15,2,1,5,1,1,7,60,50]
];
var oscKey="SHORGB_AIP_dualBand", oscNames=["Ha","OIII_filtreOH","SII","OIII_filtreOS"];
var oscP;
function oscFilter(slot){return slot ? "SII + OIII" : "Ha + OIII";}
function oscLineName(line){
   if(line==0)return "Hα";
   if(line==2)return "SII";
   return tr("OIII du filtre ","OIII from filter ")+oscFilter(line>>1);
}
function readOscPreviewSTF(saved){
   function target(value){
      if(typeof value!="number"||!isFinite(value))return 0.25;
      return clamp(Math.round(value*100),5,50)/100;
   }
   return [0,1,2].map(mode=>{
      var prefs=saved&&saved[mode]||{};
      return {shared:prefs.shared===true,commonTarget:target(prefs.commonTarget),
         targets:[0,1].map(side=>target(prefs.targets&&prefs.targets[side]))};
   });
}
function oscLoad(){
   var raw={};
   try{
      var icon=(Parameters.isGlobalTarget||Parameters.isViewTarget)&&Parameters.has(oscKey);
      raw=JSON.parse((icon?Parameters.getString(oscKey):suiteRead("osc"))||"{}")||{};
   }catch(e){}
   function index(x,n){return Number.isInteger(x)&&x>=0&&x<n?x:0;}
   oscP={ids:[0,1].map(i=>typeof (raw.ids||[])[i]=="string"?raw.ids[i]:""),
      sensor:index(raw.sensor,oscSensors.length),fusion:index(raw.fusion,5),line:index(raw.line,4),
      starlessIds:[0,1].map(i=>typeof (raw.starlessIds||[])[i]=="string"?raw.starlessIds[i]:""),
      starRemoval:oscStarSettings(raw.starRemoval),
      exportStarless:raw.exportStarless===true,
      previewSTF:readOscPreviewSTF(raw.previewSTF),
      inspectStarless:raw.inspectStarless===true,comparison:index(raw.comparison,3),
      // Earlier instances stored the OIII percentage under "green".
      mixPercent:[0,1].map(i=>index((raw.mixPercent||raw.green||[])[i],101)),
      mixChannel:[0,1].map(i=>index((raw.mixChannel||[])[i],2)),
      useMix:[0,1].map(i=>(raw.useMix||[])[i]!==false),
      choice:[0,1,2,3].map(i=>index((raw.choice||[])[i],2)),
      widths:[7,6.5,7,6.5].map((w,i)=>clamp(safeNumber((raw.widths||[])[i],w),1,50))};
}
function oscSave(){Settings.write(suiteRoot+"osc",DataType.String,JSON.stringify(oscP));}
function oscDot(a,b){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2];}
function oscTotal(a){return a[0]+a[1]+a[2];}
function oscQE(sensor,slot){
   var p=oscSensors[sensor],i=1+3*slot;
   var r=p[i]/100,g=p[i+1]/100,b=p[i+2]/100,or=p[7]/100,og=p[8]/100,ob=p[9]/100;
   // Solve oxygen from each non-red channel then combine both estimates.
   var wg=2*og/(2*og+ob),kg=.9*Math.min(.12,g/r),kb=.9*Math.min(1,b/r);
   var gv=wg*clamp(1.5*og/.93,.5,2),bv=(1-wg)*clamp(ob,.25,1);
   var green=gv/(og-or*g/r),blue=bv/(ob-or*kb);
   function pair(o){return [[(1-or*o[0])/r,-or*o[1]/r,-or*o[2]/r],o];}
   return {normal:pair([-kg*green-kb*blue,green,blue]),bright:pair([0,gv/og,bv/ob])};
}
// Gaia XP passbands: integrate the linearly interpolated flux density.
// A partial bin at either passband edge contributes its actual width.
function oscBand(f,start,step,center,width){
   var a=(center-width/2-start)/step,b=a+width/step;
   if(!(step>0&&a>=0&&b<=f.length-1))return NaN;
   var sum=0;
   for(var k=Math.floor(a);k<b;k++){
      var l=Math.max(a,k)-k,h=Math.min(k+1,b)-k;
      sum+=(h-l)*(Number(f[k])+(h+l)*.5*(f[k+1]-f[k]));
   }
   return step*sum;
}
function oscCatalog(win){
   if(!win.hasAstrometricSolution)throw Error(tr("Résoudre l’image couleur avec ImageSolver pour la méthode B.","Plate solve the color image with ImageSolver for method B."));
   var unavailable=tr("Configurer Gaia DR4/SP ou DR3/SP (spectres BP/RP, fichiers XPSD) dans le processus Gaia.",
                      "Configure Gaia DR4/SP or DR3/SP (BP/RP spectra, XPSD files) in the Gaia process.");
   if(typeof Gaia=="undefined")throw Error(unavailable);
   // BestAvailable_SP resolves to the newest installed spectral database.
   // Earlier Gaia modules only expose the explicit DR3/SP selection.
   var spectralRelease=Gaia.DataRelease_BestAvailable_SP;
   if(spectralRelease===undefined)spectralRelease=Gaia.DataRelease_3_SP;
   if(spectralRelease===undefined)throw Error(unavailable);
   var im=win.mainView.image,rad=Math.PI/180,c=win.imageToCelestial(im.width/2,im.height/2),radius=0;
   for(var x of [0,im.width])for(var y of [0,im.height]){
      var p=win.imageToCelestial(x,y);
      var v=Math.sin((p.y-c.y)*rad/2)**2+Math.cos(c.y*rad)*Math.cos(p.y*rad)*Math.sin((p.x-c.x)*rad/2)**2;
      radius=Math.max(radius,2*Math.asin(Math.sqrt(clamp(v,0,1)))/rad);
   }
   var g=new Gaia;
   g.dataRelease=spectralRelease;g.command="search";
   g.centerRA=c.x;g.centerDec=c.y;g.radius=radius*1.03+.003;
   g.sourceLimit=12000;g.magnitudeLow=-1.5;g.magnitudeHigh=16.5;
   g.normalizeSpectrum=false;g.photonFluxUnits=false;g.sortBy=Gaia.SortBy_G;
   g.generateTextOutput=false;g.verbosity=0;
   try{
      var ok=g.executeGlobal();
   }catch(error){
      if(console.abortRequested)throw error;
      throw Error(unavailable+" "+errText(error));
   }
   if(!ok||!g.databaseHasMeanSpectrumData||!(g.databaseSpectrumStep>0))throw Error(unavailable);
   var actual=g.outputDataRelease===undefined?spectralRelease:g.outputDataRelease;
   var dr3=actual===Gaia.DataRelease_3_SP;
   var release=dr3?"Gaia DR3/SP":actual===Gaia.DataRelease_4_SP?"Gaia DR4/SP":"Gaia/SP";
   // Legacy DR3 modules have no databaseEpoch. DR3 coordinates are at J2016.0.
   var epoch=g.databaseEpoch>0?g.databaseEpoch:dr3?2457389:null;
   return {rows:g.sources,start:g.databaseSpectrumStart,step:g.databaseSpectrumStep,
           count:g.databaseSpectrumCount,epoch:epoch,release:release};
}
function oscPhotometry(view,slot,catalog){
   var im=view.image,win=view.window,rows=[],used=[],years=0;
   for(var key of win.keywords)if(key.name=="DATE-OBS"||key.name=="DATE-BEG"){
      var date=String(key.value).replace(/['"]/g,"").trim();
      if(/^\d{4}-\d{2}-\d{2}T[\d:.]+$/i.test(date))date+="Z";
      var time=Date.parse(date);
      if(isFinite(time)&&catalog.epoch!=null){years=(2440587.5+time/86400000-catalog.epoch)/365.25;break;}
   }
   var examined=0;
   for(var star of catalog.rows){
      if(++examined%100==0){CoreApplication.processEvents();if(console.abortRequested)throw Error(tr("Interrompu.","Aborted."));}
      if(rows.length>=350)break;
      var cos=Math.cos(star[1]*Math.PI/180),ra=star[0],dec=star[1];
      if(cos>1e-5&&isFinite(star[3])&&isFinite(star[4])){ra+=years*star[3]/(3600000*cos);dec+=years*star[4]/3600000;}
      var pt;
      try{pt=win.celestialToImage(ra,dec);}catch(e){continue;}
      if(!pt||!(pt.x>17&&pt.x<im.width-17&&pt.y>17&&pt.y<im.height-17))continue;
      if(used.some(u=>Math.hypot(u.x-pt.x,u.y-pt.y)<22))continue;
      var fluxColumn=Gaia.sources_flux===undefined?9:Gaia.sources_flux;
      var f=star[fluxColumn];
      if(typeof f=="number"&&catalog.count>0&&star.length===fluxColumn+catalog.count)
         f=star.slice(fluxColumn);
      if(!f||!f.length)continue;
      var a=oscBand(f,catalog.start,catalog.step,slot?671.64:656.28,oscP.widths[2*slot]);
      var b=oscBand(f,catalog.start,catalog.step,500.70,oscP.widths[2*slot+1]);
      if(!(a>0&&b>0&&isFinite(a+b)))continue;
      // Aperture centred on the astrometric prediction. Reject saturated,
      // weak, or off-centre detections and ambiguous/blended profiles.
      var rgb=[];
      for(var c=0;c<3;c++){
         var m=continuumStarMeasurement({image:im,channel:c},pt.x,pt.y,8,c==0);
         if(!m)break;
         rgb.push(m.flux);
      }
      if(rgb.length!=3)continue;
      used.push(pt);
      var total=oscTotal(rgb);
      rows.push({ratio:a/b,rgb:rgb.map(v=>v/total)});
   }
   return rows;
}
// Fit RGB chromaticities, eliminating the unknown brightness of each star.
// For each possible ratio of column sums, the remaining fit is three
// regressions on the same mixing fraction. Refine the best ratio in log space.
function oscFit(rows){
   var bad=tr("Calibration Gaia incertaine. Vérifier les étoiles, les bandes et la solution astrométrique.",
              "Unreliable Gaia fit. Check stars, passbands and astrometry.");
   function fitAt(logGain){
      var gain=Math.exp(logGain),n=rows.length,x=0,xx=0,y=[0,0,0],xy=[0,0,0];
      for(var s of rows){
         var t=1/(1+1/(gain*s.ratio));x+=t;xx+=t*t;
         for(var c=0;c<3;c++){y[c]+=s.rgb[c];xy[c]+=s.rgb[c]*t;}
      }
      var den=n*xx-x*x;
      if(den<n*n*1e-5)return null;
      var red=[],oxy=[];
      for(var c=0;c<3;c++){
         var slope=(n*xy[c]-x*y[c])/den,base=(y[c]-slope*x)/n;
         red.push(Math.max(0,base+slope));oxy.push(Math.max(0,base));
      }
      var sr=oscTotal(red),so=oscTotal(oxy);
      red=red.map(v=>v/sr);oxy=oxy.map(v=>v/so);
      var err=rows.map(s=>{
         var t=1/(1+1/(gain*s.ratio)),e=0;
         for(var c=0;c<3;c++)e+=(s.rgb[c]-t*red[c]-(1-t)*oxy[c])**2;
         return Math.sqrt(e);
      });
      return {logGain:logGain,red:red,oxy:oxy,err:err,score:err.reduce((v,e)=>v+e*e,0)/n};
   }
   var best;
   for(var pass=0;pass<4;pass++){
      if(rows.length<12)throw Error(tr("Au moins 12 étoiles valides sont nécessaires. Mesurées : ","Need 12 usable stars. Measured: ")+rows.length);
      var ratios=sampledPercentiles(rows.map(s=>s.ratio),[.1,.9]);
      if(ratios[1]<ratios[0]*1.12)throw Error(bad);
      best=null;
      for(var span of [3,.15,.0075]){
         var center=best?best.logGain:0;
         for(var i=-20;i<=20;i++){
            var fit=fitAt(center+i*span/20);
            if(fit&&(!best||fit.score<best.score))best=fit;
         }
         if(!best)throw Error(bad);
      }
      var med=continuumMedian(best.err.slice()),lim=med+Math.max(.001,4.5*continuumMedian(best.err.map(e=>Math.abs(e-med))));
      var clean=rows.filter((s,i)=>best.err[i]<=lim);
      if(pass==3||clean.length==rows.length)break;
      rows=clean;
   }
   var u=best.red,v=best.oxy;
   if(best.score>.0064||u[0]<=Math.max(u[1],u[2])||v[0]>=Math.max(v[1],v[2]))throw Error(bad);
   // Normalize each recovered line to the response of its strongest channel.
   // Preserve the signed signal. An affine range correction is done at export.
   var strongest=v[1]>=v[2]?1:2;
   u=u.map(x=>x/u[0]);v=v.map(x=>x/v[strongest]);
   var aa=oscDot(u,u),ab=oscDot(u,v),bb=oscDot(v,v),det=aa*bb-ab*ab;
   if(!(det>.04*aa*bb))throw Error(bad);
   var cond=(aa+bb+Math.hypot(aa-bb,2*ab))/(2*Math.sqrt(det));
   var strength=clamp(1/(1+.1*cond),.2,.9);
   var matrix=[u.map((x,c)=>(bb*x-ab*v[c])/det),v.map((x,c)=>(aa*x-ab*u[c])/det)];
   for(var j=0;j<2;j++){
      var q=j?Math.max(.2,strength/cond):strength;
      matrix[j]=matrix[j].map((x,c)=>q*x+(1-q)*(c==(j?strongest:0)?1:0));
   }
   return {normal:matrix,bright:matrix,stars:rows.length,rms:Math.sqrt(best.score),condition:cond};
}

function oscPixels(rgb,sky,model,line){
   var co=model.normal[line],hi=model.bright[line],out=new Float64Array(rgb[0].length);
   for(var k=0;k<out.length;k++){
      var r=rgb[0][k]-sky[0],w=r>.60?hi:co;
      out[k]=sky[line]+r*w[0]+(rgb[1][k]-sky[1])*w[1]+(rgb[2][k]-sky[2])*w[2];
   }
   return out;
}
function oscSummary(v){
   var q=sampledPercentiles(v,[.005,.50,.995]),diff=[],bad=0;
   var stride=Math.max(2,Math.floor(v.length/30000));
   for(var i=1;i<v.length;i+=stride)diff.push(Math.abs(v[i]-v[i-1]));
   for(var n of v){if(!isFinite(n))throw Error("Non-finite OSC sample");if(n<0)bad++;}
   return {mid:q[1],low:q[0],high:q[2],noise:diff.length?continuumMedian(diff)/.9539:0,negative:100*bad/v.length};
}
function oscSTF(stats,target=0.25){
   var med=stats.reduce((v,s)=>v+s.mid,0)/stats.length;
   var foot=Math.max(0,Math.min(...stats.map(s=>s.low-1.5*s.noise)));
   if(med<=foot+1e-8)foot=0;
   var pivot=med>1e-8?med:Math.max(1e-6,Math.max(...stats.map(s=>s.high))*.08);
   return {c0:foot,m:mtfParameterForTarget(target,(pivot-foot)/(1-foot))};
}
// NoSwapFile processing can change pixels without moving the undo index.
// Supplement history with a small sample grid, including all four corners.
function oscSignature(view){
   var im=view.image,sig=[view.historyIndex,view.window.hasAstrometricSolution,im.numberOfNominalChannels];
   for(var iy=0;iy<=8;iy++)for(var ix=0;ix<=8;ix++)
      for(var c=0;c<3;c++)sig.push(im.sample(Math.floor(ix*(im.width-1)/8),Math.floor(iy*(im.height-1)/8),c));
   return sig.join(",");
}
function oscVerifyPrepared(item,expectedId){
   if(!item||item.view.isNull||item.view.id!=expectedId||!item.view.image.isColor||
      item.view.image.width!=item.W||item.view.image.height!=item.H||oscSignature(item.view)!=item.signature)
      throw Error(tr("Source modifiée. Refaire la préparation.","Input changed. Prepare again.")+" "+expectedId);
}
function oscPrepare(view,slot,notify,calibration){
   if(!view||view.isNull||!view.image.isColor||view.image.isComplex||view.image.numberOfNominalChannels!=3)
      throw Error(tr("Sélectionner une image RVB linéaire dématricée.","Select a debayered linear RGB image."));
   var W=view.image.width,H=view.image.height,step=Math.max(1,Math.ceil(Math.max(W,H)/1400));
   var w=Math.ceil(W/step),h=Math.ceil(H/step);
   notify(view.id+tr(" · Lecture des canaux…"," · Reading channels…"));
   var rgb=[0,1,2].map(c=>blockAverageView(view,c,step,w,h)),sky=rgb.map(v=>sampledPercentiles(v,[.5])[0]);
   var item={view:view,signature:oscSignature(view),W:W,H:H,w:w,h:h,sky:sky,slot:slot,models:[oscQE(oscP.sensor,slot)],results:[],error:""};
   item.channels=[rgb[1],rgb[2]].map(data=>({data:data,stats:oscSummary(data)}));
   if(calibration){
      item.calibrationView=calibration.view;
      item.models=calibration.models;
      item.error=calibration.error;
   }else{
   notify(view.id+tr(" · Photométrie Gaia/SP…"," · Gaia/SP photometry…"));
   try{
      var catalog=oscCatalog(view.window);
      var model=oscFit(oscPhotometry(view,slot,catalog));
      model.release=catalog.release;
      item.models.push(model);
   }catch(e){if(console.abortRequested)throw e;item.error=errText(e);console.warningln(view.id+" · Gaia · "+item.error);}
   }
   for(var j=0;j<2;j++){
      var line=item.results[j]=[];
      for(var model of item.models){
         var data=oscPixels(rgb,sky,model,j);
         line.push({model:model,data:data,stats:oscSummary(data),item:item,line:j});
      }
   }
   return item;
}
function oscCheckGeometry(a,b,message){
   if(a.image.width!=b.image.width||a.image.height!=b.image.height)throw Error(message);
   var wa=a.window,wb=b.window;
   if(wa.hasAstrometricSolution&&wb.hasAstrometricSolution){
      for(var xy of [[.5,.5],[.15,.15],[.85,.85],[.85,.15],[.15,.85]]){
         var x=a.image.width*xy[0],y=a.image.height*xy[1];
         var q=wa.imageToCelestial(x,y),u=q&&wb.celestialToImage(q.x,q.y);
         if(!u||!(Math.hypot(u.x-x,u.y-y)<3))throw Error(message);
      }
   }
}
function oscChannelMix(extracted,channel,percent){
   if(percent==0)return extracted;
   var fraction=percent/100;
   for(var k=0;k<extracted.length;k++)
      extracted[k]=percent==100?channel[k]:extracted[k]+fraction*(channel[k]-extracted[k]);
   return extracted;
}
function oscDosed(source){
   var slot=source.item.slot,channel=oscP.mixChannel[slot];
   var percent=source.line==1?oscP.mixPercent[slot]:0;
   if(!percent)return source;
   if(source.mixture&&source.mixture.percent==percent&&source.mixture.channel==channel)return source.mixture;
   var data=oscChannelMix(source.data.slice(),source.item.channels[channel].data,percent);
   return source.mixture={item:source.item,line:source.line,model:source.model,
      percent:percent,channel:channel,data:data,stats:oscSummary(data)};
}
// A registered starless copy may have lost its WCS during star removal.
function oscAstrometricView(item){
   if(item.view.window.hasAstrometricSolution||!item.calibrationView)return item.view;
   return item.calibrationView;
}
function oscCombine(a,b,mode){
   oscCheckGeometry(oscAstrometricView(a.item),oscAstrometricView(b.item),tr("Aligner les images pour combiner les OIII ou choisir deux sorties séparées.","Register the images to combine OIII or choose separate outputs."));
   var ratio=1,shift=0;
   if(mode==0){
      var x=a.stats.high-a.stats.mid,y=b.stats.high-b.stats.mid;
      if(!(x>1e-9&&y>1e-9&&x/y<20&&y/x<20))throw Error(tr("Échelles OIII incompatibles. Choisir la moyenne simple ou les deux OIII.","Incompatible OIII scales. Choose simple average or separate outputs."));
      ratio=x/y;shift=a.stats.mid-ratio*b.stats.mid;
   }
   return [1/2,ratio/2,shift/2];
}
function oscPlans(items,choices){
   var plans=[];
   function pick(j){
      var d=items[j>>1].results[j%2][choices[j]];
      if(!d)throw Error(oscLineName(j)+tr(" · Gaia indisponible. Choisir A ou corriger la calibration."," · Gaia unavailable. Select A or fix the calibration."));
      return oscP.useMix[d.item.slot]?oscDosed(d):d;
   }
   function add(j){
      plans.push({source:pick(j),id:oscNames[j]+(choices[j]?"_Gaia":"_QE")});
   }
   if(items[0])add(0);
   if(items[1])add(2);
   if(!items[0]||!items[1])add(items[0]?1:3);
   else if(oscP.fusion==4){add(1);add(3);}
   else if(oscP.fusion>=2)add(oscP.fusion==2?1:3);
   else{
      var a=pick(1),b=pick(3),coeff=oscCombine(a,b,oscP.fusion);
      plans.push({source:a,other:b,coeff:coeff,id:"OIII_combine_"+(choices[1]==choices[3]?(choices[1]?"Gaia":"QE"):"Mix")});
   }
   return plans;
}
function oscBlock(source,rect,n){
   var rgb=[];
   for(var c=0;c<3;c++){
      var a=new Float64Array(n);
      source.item.view.image.getSamples(a,rect,c);rgb.push(a);
   }
   var extracted=oscPixels(rgb,source.item.sky,source.model,source.line);
   return source.percent?oscChannelMix(extracted,rgb[1+source.channel],source.percent):extracted;
}
function oscMerge(a,b,coeff){
   for(var k=0;k<a.length;k++)a[k]=a[k]*coeff[0]+b[k]*coeff[1]+coeff[2];
   return a;
}
function oscRender(plans,notify){
   var created=[];
   try{
      for(var plan of plans){
         var src=plan.source,item=src.item,W=item.W,H=item.H,lo=Infinity,hi=-Infinity;
         var id=validId("OSC_"+plan.id+(item.calibrationView?"_starless":""));
         var out=new ImageWindow(W,H,1,32,true,false,id);
         if(!out||out.isNull)throw Error("ImageWindow: "+id);
         created.push(out);
         var v=out.mainView;
         v.beginProcess(UndoFlag.NoSwapFile);
         try{
            for(var y=0;y<H;y+=64){
               var last=Math.min(H,y+64),rect=new Rect(0,y,W,last),n=W*(last-y);
               var buf=oscBlock(src,rect,n);
               if(plan.other)oscMerge(buf,oscBlock(plan.other,rect,n),plan.coeff);
               for(var k=0;k<n;k++){var x=Math.fround(buf[k]);if(!isFinite(x))throw Error(tr("Pixel OSC non valide.","Non-finite OSC sample."));lo=Math.min(x,lo);hi=Math.max(x,hi);}
               if(lo>=0&&hi<=1)v.image.setSamples(buf,rect,0);
               if(y%512==0)notify(id+" · "+Math.round(100*last/H)+" %");
            }
            var t=normalizationForExport(lo,hi);
            if(t.applied)for(var y=0;y<H;y+=64){
               // Re-evaluate the signed signal, independent of temporary image range handling.
               var last=Math.min(H,y+64),rect=new Rect(0,y,W,last),n=W*(last-y);
               var buf=oscBlock(src,rect,n);
               if(plan.other)oscMerge(buf,oscBlock(plan.other,rect,n),plan.coeff);
               if(y%512==0)notify(id+tr(" · Mise à l’échelle "," · Rescaling ")+Math.round(100*last/H)+" %");
               for(var k=0;k<buf.length;k++)buf[k]=(Math.fround(buf[k])+t.addition)*t.scale;
               v.image.setSamples(buf,rect,0);
            }
            v.image.resetSelections();
         }finally{v.endProcess();}
         var geometry=oscAstrometricView(item).window;
         if(geometry.hasAstrometricSolution)out.copyAstrometricSolution(geometry);
         var reduced=plan.other?oscMerge(src.data.slice(),plan.other.data,plan.coeff):src.data;
         var stats=oscSummary(t.applied?reduced.map(x=>(x+t.addition)*t.scale):reduced);
         transferMonoSTF(v,oscSTF([stats]));
         console.writeln(id+" · "+item.view.id+(plan.other?" + "+plan.other.item.view.id:"")+" · ["+lo+", "+hi+"] · offset "+t.addition+" × "+t.scale);
      }
      for(var w of created){w.show();w.zoomToFit();}
      return created;
   }catch(e){for(var w of created)if(!w.isNull)w.forceClose();throw e;}
}


// Star removal is explicitly requested and runs on a separate full-size RGB view.
// Store only process parameters, never images or references to process instances.
function oscStarEngines(){
   var engines=[];
   if(typeof StarXTerminator!="undefined")engines.push("StarXTerminator");
   if(typeof StarNet2!="undefined")engines.push("StarNet2");
   return engines;
}
function oscStarProcess(name){
   if(name=="StarXTerminator"&&typeof StarXTerminator!="undefined")return new StarXTerminator;
   if(name=="StarNet2"&&typeof StarNet2!="undefined")return new StarNet2;
   throw Error(name+tr(" est indisponible."," is unavailable."));
}
function oscStarFields(name){
   if(name=="StarXTerminator")return [
      ["ml_version",tr("Modèle IA (0 = dernier)","AI model (0 = latest)"),0,99,1],
      ["overlap",tr("Recouvrement (%)","Overlap (%)"),0,50,0,100],
      ["remove_stars",tr("Supprimer les étoiles","Remove stars")],
      ["remove_spikes",tr("Supprimer les aigrettes","Remove diffraction spikes")],
      ["remove_aureoles",tr("Supprimer les auréoles","Remove aureoles")],
      ["remove_reflections",tr("Supprimer les réflexions","Remove reflections")],
      ["output_stars",tr("Générer une image des étoiles","Generate star image")],
      ["unscreen",tr("Étoiles pour fusion Écran (Unscreen)","Unscreen stars")]
   ];
   return [
      ["stride","Stride"],
      ["upsample",tr("Suréchantillonnage ×2","2× upsample")],
      ["highlightProtection",tr("Protéger les hautes lumières","Protect highlights")],
      ["linear",tr("Données linéaires","Linear data")],
      ["restoreClippedPixels",tr("Restaurer les pixels écrêtés","Restore clipped pixels")],
      ["shadows_clipping",tr("Seuil des ombres (σ)","Shadows clipping (σ)"),-10,0,2],
      ["target_background",tr("Fond cible","Target background"),0.01,0.99,2],
      ["mask",tr("Générer le masque d’étoiles","Generate starmask")],
      ["unscreen",tr("Générer les étoiles Unscreen","Generate unscreen stars")]
   ];
}
function oscStarSettings(raw){
   var saved=raw&&typeof raw=="object"?raw:{};
   var settings={engine:saved.engine=="StarNet2"?"StarNet2":"StarXTerminator",assign:saved.assign!==false};
   for(var name of ["StarXTerminator","StarNet2"]){
      var input=saved[name]||{},values={};
      for(var [key,label,lo,hi,precision,factor] of oscStarFields(name)){
         var value=input[key];
         if(key=="stride"){
            if(Number.isInteger(value)&&value>=0&&value<=2)values[key]=value;
         }else if(lo!==undefined){
            if(Number.isFinite(value))values[key]=clamp(value*(factor||1),lo,hi)/(factor||1);
         }else if(typeof value=="boolean")values[key]=value;
      }
      settings[name]=values;
   }
   return settings;
}
function oscConfigureStarProcess(name,settings){
   var process=oscStarProcess(name);
   for(var [key] of oscStarFields(name))
      if(process[key]!==undefined&&settings[key]!==undefined)process[key]=settings[key];
   if(name=="StarXTerminator"&&!process.output_stars)process.unscreen=false;
   process.validateOrThrow();
   return process;
}

var OscStarDialog=class extends Dialog {
constructor(){
   super();
   var d=this;
   this.windowTitle=tr("Générer les images starless","Generate starless images");
   this.engines=oscStarEngines();
   this.settings=oscStarSettings(oscP.starRemoval);
   this.slots=[];
   this.panels={};
   this.sizer=new VerticalSizer;
   this.sizer.margin=12;this.sizer.spacing=8;
   function group(title){
      var box=new GroupBox(d);
      box.title=title;box.sizer=new VerticalSizer;box.sizer.margin=9;box.sizer.spacing=5;
      d.sizer.add(box);return box;
   }
   function check(parent,text,value){
      var control=new CheckBox(parent);
      control.text=text;control.checked=value;
      parent.sizer.add(control);
      return control;
   }
   var engineRow=new HorizontalSizer;engineRow.spacing=8;
   engineRow.add(makeLabel(this,tr("Processus","Process")));
   var start=Math.max(0,this.engines.indexOf(this.settings.engine));
   this.engineCombo=makeCombo(this,this.engines,start,index=>d.selectEngine(index));
   engineRow.add(this.engineCombo,100);
   this.sizer.add(engineRow);
   if(this.engines.length==1){
      var missingName=this.engines[0]=="StarNet2"?"StarXTerminator":"StarNet2";
      this.sizer.add(makeLabel(this,missingName+tr(" · module indisponible"," · module unavailable")));
   }
   var inputs=group(tr("Originaux à traiter","Originals to process"));
   for(let slot=0;slot<2;slot++){
      let v=findView(oscP.ids[slot]),old=findView(oscP.starlessIds[slot]);
      let desc=v?v.id+"  ·  "+v.image.width+" × "+v.image.height:tr("Aucune source","No input");
      let text=oscFilter(slot)+"   ·   "+desc;
      if(old)text+=tr("   ·   déjà créée","   ·   already assigned");
      let c=check(inputs,text.length>74?text.slice(0,71)+"…":text,!!v&&!old);
      c.enabled=!!v;
      c.toolTip=text+(old?"\n"+old.id:"");
      c.onCheck=()=>d.sync();
      this.slots.push(c);
   }
   var missing=makeButton(inputs,tr("Cocher les starless manquantes","Select missing starless images"),()=>{
      for(var slot=0;slot<2;slot++)d.slots[slot].checked=d.slots[slot].enabled&&!findView(oscP.starlessIds[slot]);
      d.sync();
   });
   inputs.sizer.add(missing);
   for(let name of this.engines){
      let box=group(name);
      let fields=this.panels[name]={box:box,controls:{}};
      let process=oscStarProcess(name);
      for(let [key,label,lo,hi,precision,factor] of oscStarFields(name)){
         let c;
         if(key=="stride"){
            let row=new HorizontalSizer;row.spacing=6;
            row.add(makeLabel(box,label));
            c=makeCombo(box,[tr("Grand","Large"),"Standard",tr("Petit","Small")],1,()=>{});
            row.add(c,100);box.sizer.add(row);
         }else if(lo!==undefined){
            c=key=="ml_version"?new NumericEdit(box):new NumericControl(box);
            c.label.text=label;c.label.setScaledMinWidth(165);
            c.setReal(precision>0);c.setRange(lo,hi);c.setPrecision(precision);
            if(key=="ml_version"){
               c.sizer.addStretch();
               c.toolTip=tr("0 choisit le dernier modèle. Saisir une version disponible ou importer une icône.",
                  "0 selects the latest model. Enter an available version or import an icon.");
            }else{
               c.slider.setRange(0,Math.round((hi-lo)*Math.pow(10,precision)));
               c.slider.setScaledMinWidth(155);
               c.slider.stepSize=1;
            }
            box.sizer.add(c);
         }else{
            c=check(box,label,false);c.onCheck=()=>d.sync();
         }
         if(process[key]===undefined){
            c.enabled=false;c.toolTip=tr("Paramètre absent de cette version.","Unavailable in this version.");
         }else fields.controls[key]=c;
      }
      var info=makeLabel(box,name=="StarNet2"?
         tr("En linéaire, StarNet2 utilise la STF de la copie ou son étirement automatique.",
            "For linear data, StarNet2 uses the copy’s STF or its automatic stretch."):
         tr("Indiquer un modèle disponible dans RC Astro ou laisser 0.",
            "Use a model available in RC Astro or leave 0 selected."));
      info.wordWrapping=true;info.setScaledMinHeight(30);box.sizer.add(info);
      this.fill(name,process,this.settings[name]);
      box.visible=false;
   }
   var iconRow=new HorizontalSizer;iconRow.spacing=6;
   this.icons=new ComboBox(this);iconRow.add(this.icons,100);
   this.importButton=makeButton(this,tr("Importer une instance","Import instance"),()=>{
      try{
         var icon=ProcessInstance.fromIcon(d.iconIds[d.icons.currentItem]);
         if(!icon)throw Error(tr("Icône introuvable.","Icon not found."));
         d.fill(d.settings.engine,icon,{});d.sync();
      }catch(e){showError(d,sourceHtml(errText(e)));}
   });
   iconRow.add(this.importButton);this.sizer.add(iconRow);
   var options=group(tr("Après la création","After generation"));
   this.assign=check(options,tr("Attribuer les nouvelles starless","Assign new starless images"),this.settings.assign);
   this.inspect=check(options,tr("Contrôler sur la starless","Inspect starless image"),true);
   this.exportStarless=check(options,tr("Utiliser les starless pour les couches finales","Use starless images for final layers"),oscP.exportStarless);
   this.assign.onCheck=()=>d.sync();
   this.message=makeLabel(this,"");this.message.wordWrapping=true;this.message.setScaledMinHeight(32);
   this.sizer.add(this.message);
   var buttons=new HorizontalSizer;buttons.spacing=6;
   this.reset=makeButton(this,tr("Réinitialiser","Reset"),()=>{
      d.fill(d.settings.engine,oscStarProcess(d.settings.engine),{});d.sync();
   });
   buttons.add(this.reset);buttons.addStretch();
   this.generate=makeButton(this,tr("Générer","Generate"),()=>{
      try{
         d.request=d.readRequest();
         d.ok();
      }catch(e){showError(d,sourceHtml(errText(e)));}
   });
   buttons.add(this.generate);
   buttons.add(makeButton(this,tr("Annuler","Cancel"),()=>d.cancel()));
   this.sizer.add(buttons);
   this.setScaledMinWidth(510);
   this.selectEngine(start);
}
fill(name,process,values){
   var controls=this.panels[name].controls;
   for(var [key,label,lo,hi,precision,factor] of oscStarFields(name)){
      var c=controls[key];if(!c)continue;
      var v=values[key]===undefined?process[key]:values[key];
      if(key=="stride")c.currentItem=v;
      else if(lo!==undefined)c.setValue(v*(factor||1));
      else c.checked=!!v;
   }
}
selectEngine(index){
   var name=this.engines[index];this.settings.engine=name;
   for(var id of this.engines)this.panels[id].box.visible=id==name;
   this.icons.clear();
   this.iconIds=ProcessInstance.iconsByProcessId(name);
   for(var icon of this.iconIds)this.icons.addItem(icon);
   if(!this.iconIds.length)this.icons.addItem(tr("Aucune icône de ce processus","No icons for this process"));
   this.icons.currentItem=0;
   this.icons.enabled=this.importButton.enabled=this.iconIds.length>0;
   this.sync();this.adjustToContents();
}
sync(){
   var fields=this.panels[this.settings.engine].controls;
   if(fields.output_stars&&fields.unscreen)fields.unscreen.enabled=fields.output_stars.checked;
   if(fields.linear){
      for(var key of ["restoreClippedPixels","shadows_clipping","target_background"])
         if(fields[key])fields[key].enabled=fields.linear.checked;
   }
   this.inspect.enabled=this.assign.checked;
   var complete=this.slots.every((c,i)=>!c.enabled||c.checked||!!findView(oscP.starlessIds[i]));
   this.exportStarless.enabled=this.assign.checked&&complete;
   var selected=this.slots.some(c=>c.enabled&&c.checked);
   this.generate.enabled=selected;
   this.message.text=!selected?tr("Cocher au moins un filtre. Une nouvelle image sera créée pour chaque sélection.",
      "Select at least one filter. Each selection creates a new image."):
      !complete&&this.assign.checked?tr("La sortie starless exige une starless par filtre chargé.",
      "Starless output requires a starless image for each loaded filter."):
      tr("Le traitement crée des copies. Gaia mesure les étoiles des originaux.",
         "Processing creates copies. Gaia measures stars on the originals.");
}
readRequest(){
   for(var name of this.engines){
      var controls=this.panels[name].controls;
      for(var [key,label,lo,hi,precision,factor] of oscStarFields(name)){
         var c=controls[key];if(!c)continue;
         var values=this.settings[name];
         if(key=="stride")values[key]=c.currentItem;
         else if(lo!==undefined){
            c.evaluate();values[key]=c.value/(factor||1);
         }else values[key]=c.checked;
      }
   }
   this.settings.assign=this.assign.checked;
   var name=this.settings.engine;
   oscConfigureStarProcess(name,this.settings[name]);
   return {settings:this.settings,selected:this.slots.map(c=>c.enabled&&c.checked),
      inspect:this.inspect.enabled&&this.inspect.checked,exportStarless:this.exportStarless.enabled&&this.exportStarless.checked};
}
};

function oscRemoveStars(original,name,settings){
   var process=oscConfigureStarProcess(name,settings);
   var image=original.image;
   var id=validId(original.id+(name=="StarNet2"?"_SN2":"_SXT"));
   var work=new ImageWindow(image.width,image.height,3,image.isReal&&image.bitsPerSample==64?64:32,true,true,id);
   if(!work||work.isNull)throw Error(tr("Création impossible : ","Cannot create ")+id);
   try{
      var copy=work.mainView;
      copy.beginProcess(UndoFlag.NoSwapFile);
      try{
         copy.image.assign(image,new Rect(0,0,image.width,image.height),0,2);
         work.keywords=original.window.keywords;
         work.rgbWorkingSpace=original.window.rgbWorkingSpace;
      }finally{copy.endProcess();}
      if(original.window.hasAstrometricSolution)work.copyAstrometricSolution(original.window);
      copy.stf=original.stf;
      var existing=new Set(ImageWindow.windows.map(w=>w.mainView.id));
      if(!process.executeOn(copy,false))throw Error(name+tr(" a échoué sur "," failed on ")+original.id);
      if(!copy.image.isColor||copy.image.width!=image.width||copy.image.height!=image.height)
         throw Error(tr("Dimensions ou canaux de sortie incompatibles.","Incompatible output dimensions or channels."));
      for(var extra of ImageWindow.windows){
         var label=extra.mainView.id;
         if(existing.has(label)||label==copy.id)continue;
         var suffix="";
         if(name=="StarNet2"){
            if(process.mask&&/^star_mask\d*$/i.test(label))suffix="_stars";
            if(process.unscreen&&/^star_unscreen\d*$/i.test(label))suffix="_unscreen";
         }else if(process.output_stars&&label.indexOf(id)==0&&/star/i.test(label.slice(id.length))){
            suffix=process.unscreen?"_unscreen":"_stars";
         }
         if(suffix&&label!=id+suffix)extra.mainView.id=validId(id+suffix);
      }
      work.show();work.zoomToFit();
      return copy;
   }catch(error){
      if(!work.isNull)work.forceClose();
      throw error;
   }
}


var OscPanel=class extends Control {
constructor(host){
   super(host);this.host=host;this.busy=false;this.updating=false;this.relaunch=false;
   this.items=[null,null];this.lists=[];this.boxes=[];this.notes=[];this.methods=[];this.widthEdits=[];this.keep=[];this.panes=[];
   var d=this;
   function row(){var z=new HorizontalSizer;z.spacing=6;return z;}
   function stack(){var z=new VerticalSizer;z.spacing=6;return z;}
   function group(title){
      var g=new GroupBox(d);g.title=title;g.sizer=stack();g.sizer.margin=8;return g;
   }
   function wrap(parent,text,height){
      var label=makeLabel(parent,text);label.wordWrapping=true;
      if(height)label.setScaledMinHeight(height);return label;
   }
   var header=row();header.add(suiteTabs(this,3,P.language));header.addSpacing(8);
   var title=makeLabel(this,"<b>"+TITLE+" "+VERSION+"</b> — Philippe Bernhard — OSC → Hα · OIII · SII");
   title.useRichText=true;header.add(title);header.addStretch();
   var creditsTitle=tr("Crédits OSC","OSC credits");
   header.add(makeButton(this,creditsTitle,()=>{
      var credits=tr(
         "<p><b>A · Réponse du capteur</b><br/>Les profils des capteurs et la pondération du vert et du bleu pour extraire l’OIII sont adaptés de DBXtract 1.7, de Raúl Hussein.</p>"+
         "<p><b>B · Photométrie Gaia</b><br/>La calibration sur les étoiles suit la méthode décrite dans NBExtractPI 1.3.0 (Lighthouse Suite). La méthode d’extraction NBExtract a été conçue par Franklin Marek (Seti Astro).</p>"+
         "<p>SHORGB-AIP 1.5.2 est distribué sous GNU GPLv3, sans garantie. DBXtract et NBExtractPI sont sous GNU GPLv3. Les avis des projets figurent dans THIRD-PARTY-NOTICES.txt et le texte de la licence dans COPYING.</p>",
         "<p><b>A · Sensor response</b><br/>The sensor profiles and the green and blue weights used to extract OIII are adapted from DBXtract 1.7 by Raúl Hussein.</p>"+
         "<p><b>B · Gaia photometry</b><br/>Stellar calibration follows the workflow described in NBExtractPI 1.3.0 (Lighthouse Suite). Franklin Marek (Seti Astro) designed the NBExtract method.</p>"+
         "<p>SHORGB-AIP 1.5.2 is distributed under GNU GPLv3, without warranty. DBXtract and NBExtractPI are licensed under GNU GPLv3. See THIRD-PARTY-NOTICES.txt for their notices and COPYING for the license text.</p>");
      new MessageBox(credits,creditsTitle,StdIcon.Information,StdButton.Ok).execute();
   }));
   this.languageCombo=makeCombo(this,["Français","English"],P.language=="en"?1:0,i=>{
      if(d.busy||P.language==(i?"en":"fr"))return;
      d.commitEdits();P.language=i?"en":"fr";d.relaunch=true;host.ok();
   });
   header.add(this.languageCombo);
   var leftControl=new Control(d);leftControl.setScaledFixedWidth(435);
   var left=stack();leftControl.sizer=left;
   function section(text){var g=new GroupBox(leftControl);g.title=text;g.sizer=stack();g.sizer.margin=8;left.add(g);return g;}
   var src=section(tr("Images OSC linéaires","Linear OSC images"));
   src.sizer.add(wrap(src,tr("Originaux RVB linéaires. Pour un aperçu ou une sortie starless, ajouter les versions alignées, à la même échelle photométrique.","Linear RGB originals. For starless preview or output, add registered starless versions on the same photometric scale."),33));
   for(let s=0;s<4;s++){
      var r=row(),label=makeLabel(src,(s>=2?"Starless · ":"")+oscFilter(s%2));label.setScaledFixedWidth(125);r.add(label);
      let list=new ViewList(src);this.lists.push(list);r.add(list,100);
      list.onViewSelected=v=>{if(!d.updating&&!d.busy)d.assign(s,v);};
      let open=new ToolButton(src);open.icon=this.scaledResource(":/icons/select-file.png");open.setScaledFixedSize(22,22);
      open.toolTip=tr("Ouvrir une image couleur","Open a color image");
      open.onClick=()=>d.run(()=>{
         var p=new OpenFileDialog;p.loadImageFilters();p.multipleSelections=false;
         if(!p.execute())return;
         var views=sourceWindowsForPath(p.filePath||p.fileName).windows.filter(w=>w.mainView.image.isColor);
         if(views.length!=1)throw Error(tr("Sélectionner la vue couleur dans la liste.","Select the color view from the list."));
         d.assign(s,views[0].mainView);
      });
      var clear=new ToolButton(src);clear.icon=this.scaledResource(":/icons/clear.png");clear.setScaledFixedSize(22,22);
      clear.onClick=()=>d.assign(s,null);r.add(open);r.add(clear);src.sizer.add(r);
   }
   this.starButton=makeButton(src,tr("Générer les starless…","Generate starless images…"),()=>d.openStarGenerator());
   this.starButton.toolTip=tr("Traiter une copie des originaux avec StarXTerminator ou StarNet2.",
      "Process a copy of the originals with StarXTerminator or StarNet2.");
   src.sizer.add(this.starButton);
   var qe=section(tr("A   ·   Réponse du capteur","A   ·   Sensor response"));
   var sr=row();sr.add(makeLabel(qe,tr("Capteur OSC","OSC sensor")));
   this.sensor=makeCombo(qe,oscSensors.map(p=>"Sony IMX"+p[0]),oscP.sensor,i=>{if(i!=oscP.sensor){oscP.sensor=i;d.invalidate();}});
   sr.add(this.sensor,100);qe.sizer.add(sr);
   qe.sizer.add(wrap(qe,tr("Profil indicatif du capteur. Fonctionne aussi sans étoiles ni astrométrie.","Approximate sensor profile. Also works on starless or unsolved images."),32));
   var ga=section(tr("B   ·   Photométrie Gaia/SP","B   ·   Gaia/SP photometry"));
   ga.sizer.add(wrap(ga,tr("DR4/SP si configuré, sinon DR3/SP. Utiliser des images résolues avec étoiles et indiquer les largeurs de bande à mi-hauteur en nm.","Uses DR4/SP when configured, otherwise DR3/SP. Use solved images with stars and enter the filter FWHM in nm."),42));
   for(let s=0;s<2;s++){
      var wr=row();
      for(let j=2*s;j<2*s+2;j++){
         let ed=new NumericEdit(ga);ed.label.text=oscLineName(j);
         ed.setReal(true);ed.setRange(1,50);ed.setPrecision(1);ed.setValue(oscP.widths[j]);
         ed.onValueUpdated=v=>{if(v!=oscP.widths[j]){oscP.widths[j]=v;d.invalidate();}};
         this.widthEdits.push(ed);wr.add(ed,100);
      }
      ga.sizer.add(wr);
   }
   this.prepare=makeButton(leftControl,tr("Préparer et comparer A / B","Prepare and compare A / B"),()=>d.run(()=>d.prepareImages()));
   this.prepare.setScaledFixedHeight(31);left.add(this.prepare);
   this.layerOptions=new Control(leftControl);
   this.layerOptions.sizer=stack();left.add(this.layerOptions);
   function layerSection(title){
      var group=new GroupBox(d.layerOptions);
      group.title=title;group.sizer=stack();group.sizer.margin=8;
      d.layerOptions.sizer.add(group);
      return group;
   }
   var cfg=layerSection(tr("Quelle version garder pour chaque couche ?","Which version should be kept for each layer?"));
   cfg.sizer.add(wrap(cfg,tr(
      "Pour chaque couche, la coche indique quelle méthode servira à créer l’image finale. « Voir la couche » ouvre les aperçus. En mode A/B, cliquez sur « Retenir » sous l’image préférée pour cocher sa méthode ici.",
      "The selected method on each row determines how that layer will be created. “View layer” opens its previews. In A/B mode, choosing “Use A” or “Use B” below the preview selects the same method here."),0));
   this.filterGroups=[];
   this.emptyFilters=makeLabel(cfg,tr("Choisir une image OSC dans les sources.","Choose an OSC input image."));
   cfg.sizer.add(this.emptyFilters);
   for(let slot=0;slot<2;slot++){
      var filter=new Control(cfg);filter.sizer=stack();filter.sizer.spacing=3;
      var heading=makeLabel(filter,"<b>"+tr("Filtre ","Filter ")+oscFilter(slot)+"</b>");
      heading.useRichText=true;filter.sizer.add(heading);
      this.filterGroups.push(filter);cfg.sizer.add(filter);
      for(let j=2*slot;j<2*slot+2;j++){
         var line=new Control(filter);line.sizer=row();
         var label=makeLabel(line,j%2?"OIII":(slot?"SII":"Hα"));
         label.setScaledFixedWidth(48);line.sizer.add(label);
         // Each pair shares a parent so native radio-button exclusivity is per line.
         var choices=[];
         for(let method=0;method<2;method++){
            var radio=new RadioButton(line);
            radio.text=method?"B · Gaia":tr("A · Capteur","A · Sensor");
            radio.onCheck=checked=>{
               if(!checked||d.updating||oscP.choice[j]==method)return;
               oscP.choice[j]=method;
               if(d.items[j>>1]&&oscP.line==j)d.display();else d.updateActions();
            };
            choices.push(radio);line.sizer.add(radio,1);
         }
         var view=makeButton(line,tr("Voir la couche","View layer"),()=>{
            oscP.line=j;
            if(j%2==0){oscP.comparison=0;d.compareMode.currentItem=0;}
            d.display();
         });
         view.toolTip=tr("Afficher cette couche dans les deux aperçus.","Show this layer in the two preview panes.");
         line.sizer.add(view);filter.sizer.add(line);
         this.methods.push({buttons:choices,compareButton:view});
      }
   }
   var out=layerSection(tr("Résumé pour « Créer les couches retenues »","Summary for “Create selected layers”"));
   this.mergeRow=new Control(out);this.mergeRow.sizer=row();
   this.mergeRow.sizer.add(makeLabel(this.mergeRow,tr("Sortie OIII","OIII output")));
   this.merge=makeCombo(this.mergeRow,[tr("Moyenne ajustée sur le filtre Ha + OIII","Average matched to the Ha + OIII filter"),tr("Moyenne simple","Simple average"),
      oscLineName(1),oscLineName(3),tr("Deux OIII séparés","Two separate OIII layers")],
      oscP.fusion,i=>{oscP.fusion=i;d.updateActions();});
   this.mergeRow.sizer.add(this.merge,100);out.sizer.add(this.mergeRow);
   this.outText=wrap(out,"",24);out.sizer.add(this.outText);left.addStretch();
   var right=stack(),bar=row();this.current=makeLabel(d,"");this.current.useRichText=true;this.current.setScaledMinWidth(265);bar.add(this.current,100);
   this.previewStretchMode=makeCombo(d,[tr("STF indépendantes","Independent STFs"),tr("STF commune","Shared STF")],
      oscP.previewSTF[oscP.comparison].shared?1:0,index=>{
         if(d.updating)return;
         oscP.previewSTF[oscP.comparison].shared=index==1;
         d.display();
      });
   this.previewStretchMode.toolTip=tr("STF des deux aperçus pour la comparaison sélectionnée.","Display stretch for this comparison.");
   bar.add(this.previewStretchMode);
   bar.add(makeButton(d,tr("Ajuster","Fit"),()=>d.boxes.forEach(b=>b.zoomFit())));
   bar.add(makeButton(d,"100 %",()=>d.boxes.forEach(b=>b.zoomOne())));right.add(bar);
   var inspection=row();
   this.compareMode=makeCombo(d,[tr("Méthodes A et B","Methods A and B"),tr("Canal vert et canal bleu","Green and blue channels"),
      tr("OIII extrait et OIII dosé","Extracted and blended OIII")],oscP.comparison,i=>{
      oscP.comparison=i;
      if(i!=0)oscP.line|=1;
      d.display();
   });
   inspection.add(this.compareMode);
   this.starlessCheck=new CheckBox(d);
   this.starlessCheck.text=tr("Contrôler sur la starless","Inspect starless image");
   this.starlessCheck.toolTip=tr("Aperçu seul. Pour exporter, choisir la source des couches finales en bas.","Preview only. Select the output source at the bottom.");
   this.starlessCheck.onCheck=checked=>{oscP.inspectStarless=checked;d.display();};
   inspection.add(this.starlessCheck);inspection.addStretch();right.add(inspection);
   var mixRow=row();
   mixRow.add(makeLabel(d,tr("Canal à mélanger","Channel to blend")));
   this.channelCombo=makeCombo(d,[tr("Vert","Green"),tr("Bleu","Blue")],0,channel=>{
      if(d.updating||oscP.line%2==0)return;
      var slot=oscP.line>>1;
      oscP.mixChannel[slot]=channel;
      oscP.useMix[slot]=true;
      d.display();
   });
   mixRow.add(this.channelCombo);
   this.mixControl=new NumericControl(d);
   this.mixControl.label.text=tr("Dosage dans cet OIII (%)","Blend in this OIII (%)");
   this.mixControl.setReal(false);this.mixControl.setRange(0,100);
   this.mixControl.slider.setRange(0,100);this.mixControl.slider.stepSize=1;
   this.mixControl.toolTip=tr("0 % = extraction seule. 100 % = canal sélectionné du même filtre. Appliqué aux sorties OIII.","0% = extraction alone. 100% = selected channel from the same filter. Applied to OIII outputs.");
   this.redraw=new Timer;this.redraw.periodic=false;this.redraw.interval=.15;
   this.redraw.onTimeout=()=>{if(!d.busy&&d.visible)d.display();};
   this.mixControl.onValueUpdated=v=>{
      if(d.updating||oscP.line%2==0)return;
      var slot=oscP.line>>1,percent=Math.round(v);
      if(percent==oscP.mixPercent[slot])return;
      oscP.mixPercent[slot]=percent;
      oscP.useMix[slot]=true;
      d.redraw.stop();d.redraw.start();
   };
   mixRow.add(this.mixControl,100);right.add(mixRow);
   var previews=row();
   this.previewTargets=[];
   for(let i=0;i<2;i++){
      var g=group(i?tr("B   ·   Calibration sur les étoiles","B   ·   Stellar calibration"):tr("A   ·   Profil du capteur","A   ·   Sensor profile"));
      this.panes.push(g);var box=new PreviewBox(g);this.boxes.push(box);box.setScaledMinSize(260,300);
      g.sizer.add(box,100);
      var target=new NumericControl(g);
      target.label.text=tr("Médiane cible STF","STF target median");
      target.setReal(true);target.setRange(0.05,0.50);target.setPrecision(2);
      target.slider.setRange(5,50);target.slider.stepSize=1;target.slider.pageSize=5;
      target.toolTip=tr("Luminosité du fond dans cet aperçu. Le réglage est mémorisé par comparaison.","Background brightness in this preview. Each comparison remembers its setting.");
      target.onValueUpdated=value=>{
         if(d.updating)return;
         var prefs=oscP.previewSTF[oscP.comparison];
         if(prefs.shared)prefs.commonTarget=value;
         else prefs.targets[i]=value;
         d.redraw.stop();d.redraw.start();
      };
      this.previewTargets.push(target);g.sizer.add(target);
      var note=wrap(g,"",63);this.notes.push(note);g.sizer.add(note);
      var keep=makeButton(g,"",()=>d.retainPane(i));
      this.keep.push(keep);g.sizer.add(keep);previews.add(g,100);
   }
   for(let i=0;i<2;i++){
      let box=this.boxes[i],other=this.boxes[1-i];
      for(let event of ["onMouseWheel","onMouseMove"]){
         let original=box.viewport[event];
         box.viewport[event]=function(...args){
            original.apply(this,args);if(!other.bitmap||!box.bitmap||event=="onMouseMove"&&!box.dragging)return;
            other.fit=box.fit;other.zoom=box.zoom;other.updateRange();
            other.horizontalScrollPosition=box.horizontalScrollPosition;other.verticalScrollPosition=box.verticalScrollPosition;
         };
      }
   }
   right.add(previews,100);
   right.add(wrap(d,tr("La STF règle uniquement la luminosité des aperçus. Gaia mesure les étoiles des originaux. Le canal ajouté peut aussi contenir du signal Hα ou SII.","STF adjusts preview brightness only. Gaia measures stars in the originals. The added channel can also contain Hα or SII signal."),32));
   this.status=wrap(d,"",52);right.add(this.status);
   var columns=row();columns.add(leftControl);columns.add(right,100);
   var footer=row();
   var instance=new ToolButton(d);instance.icon=d.scaledResource(":/process-interface/new-instance.png");instance.setScaledFixedSize(24,24);
   instance.onMousePress=function(){if(d.busy)return;d.commitEdits();this.hasFocus=true;this.pushed=false;suiteExport(3);host.newInstance();};
   footer.add(instance);
   footer.add(makeButton(d,tr("Tout vider","Clear inputs"),()=>{oscP.ids=["",""];oscP.starlessIds=["",""];d.refreshSourceLists();d.invalidate();}));
   footer.addStretch();
   footer.add(makeLabel(d,tr("Source des couches finales","Output source")));
   this.outputSource=makeCombo(d,[tr("Originaux","Originals"),tr("Images starless","Starless images")],
      oscP.exportStarless?1:0,index=>{
         oscP.exportStarless=index==1;
         d.updateActions();
      });
   this.outputSource.toolTip=tr("Ce choix s’applique aux deux boutons de création. Gaia utilise les originaux avec étoiles.",
      "Applies to both creation buttons. Gaia uses the original images with stars.");
   footer.add(this.outputSource);
   this.both=makeButton(d,tr("Créer les deux séries A et B","Create both sets A and B"),()=>d.run(()=>d.create(true)));
   this.createButton=makeButton(d,tr("Créer les couches retenues","Create selected layers"),()=>d.run(()=>d.create(false)));
   this.createButton.toolTip=tr("Créer les couches indiquées dans le résumé avec la méthode cochée pour chacune.",
      "Create the layers listed in the summary using the selected method for each.");
   this.both.toolTip=tr("Créer toutes les couches avec A, puis avec B, quels que soient les choix cochés.",
      "Create every layer with A and then with B, regardless of the methods selected.");
   footer.add(this.both);footer.add(this.createButton);footer.add(makeButton(d,tr("Fermer","Close"),()=>{if(!d.busy)host.ok();}));
   this.sizer=stack();this.sizer.margin=8;this.sizer.add(header);this.sizer.add(columns,100);this.sizer.add(footer);
   this.refreshSourceLists();this.invalidate();
}
sourceIOBusy(){return this.busy;}
commitEdits(){
   for(var e of this.widthEdits)e.evaluate();
   if(this.mixControl.enabled)this.mixControl.evaluate();
   for(var control of this.previewTargets)if(control.enabled)control.evaluate();
}
run(fn){
   if(this.busy)return;
   this.busy=true;this.enabled=false;
   try{return fn();}
   catch(e){this.status.text=errText(e);console.criticalln(errText(e));if(e.stack)console.writeln(e.stack);showError(this,errText(e));}
   finally{this.enabled=true;this.busy=false;this.updateActions();}
}
assign(s,v){
   if(v&&!v.isNull&&(!v.image.isColor||v.image.isComplex||v.image.numberOfNominalChannels!=3)){
      this.refreshSourceLists();this.status.text=tr("Choisir une image couleur RVB.","Select an RGB image.");return;
   }
   var id=v&&!v.isNull?v.id:"";
   if(s<2&&oscP.ids[s]&&oscP.ids[s]!=id)oscP.starlessIds[s]="";
   (s<2?oscP.ids:oscP.starlessIds)[s%2]=id;
   this.refreshSourceLists();this.invalidate();
}
refreshSourceLists(){
   this.updating=true;
   try{
      for(var s=0;s<4;s++){
         var ids=s<2?oscP.ids:oscP.starlessIds,slot=s%2;
         var v=findView(ids[slot]);
         if(!v)ids[slot]="";
         this.lists[s].getMainViews();this.lists[s].currentView=v;
         var item=this.items[slot];
         if(item&&s>=2){
            if(item.inspection&&(!v||item.inspection.view.isNull||item.inspection.view.id!=v.id)){
               item.inspection=null;
               if(!this.busy)this.invalidate();
            }
            continue;
         }
         if(item&&(!v||item.view.isNull||item.view.id!=v.id))this.invalidate();
      }
   }finally{this.updating=false;}
}
invalidate(){
   this.redraw.stop();this.items=[null,null];this.boxes.forEach(b=>b.setBitmap(null));
   this.notes.forEach(n=>n.text="");this.current.text=tr("<b>Comparaison des raies</b>","<b>Line comparison</b>");
   this.status.text=tr("Choisir les sources et le capteur, puis cliquer sur Préparer et comparer A / B.","Choose inputs and sensor, then click Prepare and compare A / B.");
   this.updateActions();
}
notify(msg){this.status.text=msg;CoreApplication.processEvents();if(console.abortRequested)throw Error(tr("Interrompu.","Aborted."));}
openStarGenerator(){
   if(this.busy)return;
   if(!oscStarEngines().length){
      showError(this,tr("Installer StarXTerminator ou StarNet2 pour générer une starless.",
         "Install StarXTerminator or StarNet2 to generate a starless image."));
      return;
   }
   try{
      this.commitEdits();
      var dialog=new OscStarDialog;
      if(dialog.execute())this.run(()=>this.generateStarless(dialog.request));
   }catch(e){showError(this,sourceHtml(errText(e)));}
}
generateStarless(request){
   var settings=request.settings,name=settings.engine;
   var selected=[];
   for(var slot=0;slot<2;slot++){
      if(!request.selected[slot])continue;
      var v=findView(oscP.ids[slot]);
      if(!v||v.image.isComplex||!v.image.isColor||v.image.numberOfNominalChannels!=3)
         throw Error(oscFilter(slot)+tr(" · vérifier la source RVB."," · check the RGB source."));
      selected.push(slot);
   }
   if(!selected.length)return;
   if(oscP.ids[0]&&oscP.ids[0]==oscP.ids[1])
      throw Error(tr("Attribuer deux originaux distincts.","Assign two different originals."));
   oscP.starRemoval=oscStarSettings(settings);
   var created=[];
   this.redraw.stop();
   try{
      for(var slot of selected){
         this.notify(name+" · "+oscFilter(slot)+" · "+(created.length+1)+" / "+selected.length);
         var original=findView(oscP.ids[slot]);
         if(!original)throw Error(tr("Original fermé.","Original closed."));
         var result=oscRemoveStars(original,name,settings[name]);
         created.push(result.id);
         if(settings.assign)oscP.starlessIds[slot]=result.id;
      }
   }catch(error){
      if(settings.assign&&created.length)this.invalidate();
      var prefix=created.length?tr("Images déjà créées : ","Images already created: ")+created.join(", ")+"\n":"";
      throw Error(prefix+errText(error));
   }finally{
      if(created.length&&settings.assign){
         oscP.inspectStarless=request.inspect;
         oscP.exportStarless=request.exportStarless&&!oscP.ids.some((id,i)=>id&&!findView(oscP.starlessIds[i]));
         this.outputSource.currentItem=oscP.exportStarless?1:0;
         if(request.inspect&&!request.selected[oscP.line>>1])oscP.line=2*selected[0]+(oscP.line%2);
      }
      this.refreshSourceLists();
   }
   if(settings.assign)this.prepareImages(true);
   else this.status.text=tr("Images créées : ","Images created: ")+created.join(", ");
   return created;
}
prepareImages(reuseOriginals=false){
   this.commitEdits();
   var previous=reuseOriginals?this.items:[];
   this.invalidate();
   if(!oscP.ids.some(Boolean))throw Error(tr("Choisir au moins une image OSC.","Select at least one OSC image."));
   var ids=oscP.ids.concat(oscP.starlessIds).filter(Boolean);
   if(new Set(ids).size!=ids.length)throw Error(tr("Attribuer une vue distincte à chaque entrée.","Assign a different view to each input."));
   var items=oscP.ids.map((id,slot)=>{
      var starlessId=oscP.starlessIds[slot];
      if(starlessId&&!id)throw Error(oscFilter(slot)+tr(" · ajouter l’original correspondant."," · add the matching original."));
      if(!id)return null;
      var original=findView(id),companion=findView(starlessId);
      if(starlessId){
         if(!companion||!original)throw Error(tr("Vue fermée. Revoir les sources.","View closed. Check inputs."));
         oscCheckGeometry(original,companion,oscFilter(slot)+tr(" · vérifier les dimensions et l’alignement de la starless."," · check the starless dimensions and registration."));
      }
      var item=previous[slot];
      if(item&&original&&!item.view.isNull&&item.view.id==original.id&&item.W==original.image.width&&item.H==original.image.height&&
         item.signature==oscSignature(original)){
         item.inspection=null;
      }else item=oscPrepare(original,slot,msg=>this.notify(msg));
      if(companion)item.inspection=oscPrepare(companion,slot,msg=>this.notify(msg),item);
      return item;
   });
   this.items=items;
   if(!items[oscP.line>>1])oscP.line=items[0]?0:2;
   if(oscP.comparison)oscP.line|=1;
   this.display();
   this.status.text=items.filter(Boolean).map(it=>oscFilter(it.slot)+" · "+it.view.id+" · "+(it.error?it.error:
      it.models[1].release+format(tr(" · %d étoiles · résidu RVB %.2f %%"," · %d stars · RGB residual %.2f%%"),it.models[1].stars,100*it.models[1].rms))).join("\n");
}
retainPane(side){
   var line=oscP.line,slot=line>>1;
   if(oscP.comparison==0){
      oscP.choice[line]=side;
   }else if(oscP.comparison==1){
      oscP.mixChannel[slot]=side;
      oscP.useMix[slot]=true;
   }else{
      oscP.useMix[slot]=side==1;
   }
   this.display();
}
display(){
   var j=oscP.line,item=this.items[j>>1];if(!item)return;
   var inspecting=oscP.inspectStarless&&item.inspection;
   var source=inspecting?item.inspection:item;
   var mode=oscP.comparison,results=source.results[j%2],chosen=results[oscP.choice[j]];
   var pair,titles,footnote=["",""];
   if(mode==1){
      pair=source.channels;
      titles=[tr("Canal vert","Green channel"),tr("Canal bleu","Blue channel")];
   }else if(mode==2){
      pair=[chosen,chosen&&oscDosed(chosen)];
      titles=[tr("OIII extrait","Extracted OIII"),tr("OIII avec ","OIII with ")+oscP.mixPercent[item.slot]+(oscP.mixChannel[item.slot]==1?tr(" % de bleu","% blue"):tr(" % de vert","% green"))];
   }else{
      pair=oscP.useMix[item.slot]?results.map(oscDosed):results;
      titles=[tr("A · Profil du capteur","A · Sensor profile"),tr("B · Calibration Gaia","B · Gaia calibration")];
      footnote[0]="Sony IMX"+oscSensors[oscP.sensor][0]+" · ";
      if(item.models[1])footnote[1]=format(tr("%d étoiles · ","%d stars · "),item.models[1].stars);
   }
   var prefs=oscP.previewSTF[mode],commonSTF=null;
   if(prefs.shared){
      // In before/after mode the extracted line anchors the common stretch.
      var reference=mode==2?pair.slice(0,1):pair;
      var stats=reference.filter(Boolean).map(entry=>entry.stats);
      if(stats.length)commonSTF=oscSTF(stats,prefs.commonTarget);
   }
   for(var i=0;i<2;i++){
      var entry=pair[i];
      this.panes[i].title=titles[i];
      if(entry){
         var stretch=commonSTF||oscSTF([entry.stats],prefs.targets[i]);
         this.boxes[i].setBitmap(renderMonoBitmap(item.w,item.h,entry.data,stretch,null));
      }else this.boxes[i].setBitmap(null);
      if(entry){
         var s=entry.stats;
         this.notes[i].text=source.view.id+" · "+footnote[i]+format(tr("Médiane %.6f\nBruit estimé %.6f · sous zéro %.3f %%","Median %.6f\nEstimated noise %.6f · below zero %.3f%%"),s.mid,s.noise,s.negative);
      }else this.notes[i].text=item.error;
   }
   this.updateActions();
}
updateActions(){
   var dual=!!(oscP.ids[0]&&oscP.ids[1]),ready=this.items.some(Boolean),all=true,valid=true;
   this.mergeRow.visible=dual;
   this.merge.enabled=dual;
   this.emptyFilters.visible=!oscP.ids.some(Boolean);
   for(var slot=0;slot<2;slot++)this.filterGroups[slot].visible=!!oscP.ids[slot];
   var active=this.items[oscP.line>>1];
   this.compareMode.enabled=ready;
   this.starlessCheck.enabled=!!(active&&active.inspection);
   this.starlessCheck.checked=!!(active&&active.inspection&&oscP.inspectStarless);
   this.channelCombo.enabled=this.mixControl.enabled=!!active&&oscP.line%2==1;
   var updating=this.updating;this.updating=true;
   try{
      this.channelCombo.currentItem=oscP.mixChannel[oscP.line>>1];
      this.mixControl.setValue(oscP.mixPercent[oscP.line>>1]);
      var prefs=oscP.previewSTF[oscP.comparison];
      this.previewStretchMode.currentItem=prefs.shared?1:0;
      this.previewStretchMode.enabled=ready;
      for(var side=0;side<2;side++){
         this.previewTargets[side].setValue(prefs.shared?prefs.commonTarget:prefs.targets[side]);
         this.previewTargets[side].enabled=!!this.boxes[side].bitmap&&(!prefs.shared||side==0);
      }
   }finally{this.updating=updating;}
   for(var j=0;j<4;j++){
      var item=this.items[j>>1],needed=!(dual&&((j==1&&oscP.fusion==3)||(j==3&&oscP.fusion==2)));
      var methodRow=this.methods[j];
      methodRow.enabled=!!item&&needed;
      for(var m=0;m<2;m++){
         var radio=methodRow.buttons[m];
         radio.enabled=methodRow.enabled&&!!item.models[m];
         if(oscP.choice[j]==m&&!radio.checked)radio.checked=true;
      }
      methodRow.compareButton.enabled=!!item;
      if(item&&needed&&!item.models[1]){all=false;if(oscP.choice[j])valid=false;}
   }
   if(active){
      var j=oscP.line,chosen=oscP.choice[j];
      this.current.text="<b>"+oscLineName(j)+"</b>  ·  "+active.w+" × "+active.h+
         (this.methods[j].enabled?tr("  ·  Choix ","  ·  Selected ")+(chosen?"B":"A")+(active.models[chosen]?"":" ⚠"):"");
   }
   var slot=oscP.line>>1,mode=oscP.comparison;
   var labels,selected;
   if(mode==0){
      labels=[tr("Retenir A pour cette couche","Use A for this layer"),tr("Retenir B pour cette couche","Use B for this layer")];
      selected=oscP.choice[oscP.line];
   }else if(mode==1){
      labels=[tr("Utiliser le vert pour le dosage","Blend with green"),tr("Utiliser le bleu pour le dosage","Blend with blue")];
      selected=oscP.useMix[slot]?oscP.mixChannel[slot]:-1;
   }else{
      labels=[tr("Retenir l’OIII extrait","Use extracted OIII"),tr("Retenir l’OIII dosé","Use blended OIII")];
      selected=oscP.useMix[slot]?1:0;
   }
   for(var side=0;side<2;side++){
      this.keep[side].enabled=!!active&&!!this.boxes[side].bitmap&&this.methods[oscP.line].enabled;
      this.keep[side].text=(this.keep[side].enabled&&selected==side?"✓ ":"")+labels[side];
   }
   this.starButton.enabled=this.prepare.enabled=oscP.ids.some(Boolean);
   var missing=this.missingStarless();
   this.both.enabled=ready&&all&&!missing;
   this.createButton.enabled=ready&&valid&&!missing;
   var desc=this.selectedLayersSummary();
   if(missing){
      this.outText.text=missing;
      return;
   }
   this.outText.text=!valid?tr("B indisponible sur une couche. Sélectionner A.","B unavailable for a layer. Select A."):desc;
}
selectedLayersSummary(){
   function method(line){
      return oscP.choice[line]?"B · Gaia":tr("A · Capteur","A · Sensor");
   }
   function layer(name,line){return name+" ("+method(line)+")";}
   var first=!!oscP.ids[0],second=!!oscP.ids[1];
   if(!first&&!second)return "—";
   var lines=[];
   if(first)lines.push(layer("Hα",0));
   if(second)lines.push(layer("SII",2));
   var red=lines.join("     ");
   if(!first||!second)return red+"     "+layer("OIII",first?1:3);
   var firstOxygen=layer(oscLineName(1),1),secondOxygen=layer(oscLineName(3),3);
   if(oscP.fusion==2)return red+"\n"+firstOxygen;
   if(oscP.fusion==3)return red+"\n"+secondOxygen;
   if(oscP.fusion==4)return red+"\n"+firstOxygen+"\n"+secondOxygen;
   return red+"\n"+tr("OIII combiné","Combined OIII")+" = "+
      layer(oscFilter(0),1)+" + "+layer(oscFilter(1),3);
}
missingStarless(){
   if(!oscP.exportStarless)return "";
   var filters=[];
   for(var slot=0;slot<2;slot++){
      if(oscP.ids[slot]&&!oscP.starlessIds[slot])filters.push(oscFilter(slot));
   }
   return filters.length?tr("Ajouter la starless pour ","Add the starless image for ")+filters.join(", "):"";
}
create(both){
   this.commitEdits();
   var missing=this.missingStarless();
   if(missing)throw Error(missing);
   if(!this.items.some(Boolean))throw Error(tr("Préparer la comparaison.","Prepare comparison first."));
   var inputs=this.items.map((original,slot)=>{
      if(!original)return null;
      oscVerifyPrepared(original,oscP.ids[slot]);
      if(!oscP.exportStarless)return original;
      var starless=original.inspection;
      oscVerifyPrepared(starless,oscP.starlessIds[slot]);
      return starless;
   });
   var plans=both ? oscPlans(inputs,[0,0,0,0]).concat(oscPlans(inputs,[1,1,1,1])) : oscPlans(inputs,oscP.choice);
   var result=oscRender(plans,msg=>this.notify(msg));
   this.status.text=tr("Couches créées : ","Created layers: ")+result.map(w=>w.mainView.id).join(", ");
   return result;
}
};


var LuminanceDialog = class extends Control {
constructor(host)
{
   super(host);
   this.host=host;
   var self = this;
   this.updating = false; this.busy = false; this.relaunch = false; this.lastMix = null;
   this.previewDirty=false;
   this.continuumCache={};
   this.continuumPSFCache={};
   this.continuumPrepared=false;
   this.lastContinuum=null;
   this.continuumMeasurementIds=sessionMeasurementIds;
   this.histogramMinimum=0;this.histogramMaximum=1;


   this.titleLabel = makeLabel(this,"<b>"+TITLE+" "+VERSION+"</b> — Philippe Bernhard — SII · Ha · OIII → L");
   this.titleLabel.useRichText = true;
   this.languageCombo = makeCombo(this,["Français","English"],P.language == "en" ? 1 : 0,function(index){
      if ( self.updating || self.busy ) return;
      var language = index == 1 ? "en" : "fr";
      if ( language == P.language ) return;
      self.timer.stop(); P.language = language; self.relaunch = true; self.host.ok();
   });
   var header = new HorizontalSizer; header.spacing = 8;
   header.add(suiteTabs(this,P.operation+1,P.language)); header.addSpacing(8); header.add(this.titleLabel); header.addStretch(); header.add(this.languageCombo);
   this.subtitle = makeLabel(this,tr(
      "Luminance synthétique par mélange pondéré. Sources alignées, de mêmes dimensions et au même stade de traitement. La STF agit uniquement sur l'affichage et accompagne l'image créée, sans modifier ses pixels.",
      "Synthetic luminance by weighted mixing. Sources must be registered, have matching dimensions and be at the same processing stage. STF affects display only and accompanies the created image without changing pixels."));
   this.subtitle.wordWrapping=true;
   this.shoSubtitle=this.subtitle.text;
   this.continuumInputRow=new Control(this);
   this.continuumInputRow.sizer=new HorizontalSizer;
   this.continuumInputRow.sizer.spacing=6;
   this.continuumInputRow.sizer.add(makeLabel(this.continuumInputRow,tr("Couches à traiter","Input layers")));
   this.continuumInputCombo=makeCombo(this.continuumInputRow,[tr("Starless (sans étoiles)","Starless"),tr("Avec étoiles","With stars")],
      P.continuumStarless?0:1,function(index)
      {
         if ( self.updating || self.busy || P.operation!=1 ) return;
         P.continuumStarless=index==0;
         self.updateContinuumActions();
         self.schedulePreview();
      });
   this.continuumInputCombo.toolTip=tr("Starless : sélectionner séparément les masters avec étoiles pour l’estimation. Avec étoiles : l’estimation utilise les sources attribuées.",
                                      "Starless: select separate masters with stars for estimation. With stars: estimation uses the assigned sources.");
   this.continuumInputRow.sizer.add(this.continuumInputCombo);
   
   

   // Three monochrome inputs, with independent file opening and assignment tools.
   this.sourcesGroup = new GroupBox(this);
   this.sourcesGroup.title = tr("Sources SHO","SHO sources");
   this.sourceLists = [];
   this.sourceDimensions = [];
   this.sourceBrowseButtons = [];
   this.sourceClearButtons = [];
   this.sourceReportLines = [];
   this.sourceReportSummary = "";
   this.loadingSources = false;
   var ss = new VerticalSizer;
   ss.margin = 6;
   ss.spacing = 4;
   var sourceActions = new HorizontalSizer;
   sourceActions.spacing = 4;
   this.sourceOpenButton = new PushButton(this.sourcesGroup);
   this.sourceOpenButton.text = tr("Ouvrir fichiers...","Open files...");
   this.sourceOpenButton.toolTip = tr("Ouvrir plusieurs images. Attribution automatique : FILTER, nom de fichier, identifiant. Les emplacements occupés sont conservés.","Open multiple images. Automatic assignment: FILTER, file name, identifier. Existing assignments are kept.");
   this.sourceOpenButton.onClick = function() { self.chooseSourceFiles(-1); };
   this.sourceViewsButton = new PushButton(this.sourcesGroup);
   this.sourceViewsButton.text = tr("Attribuer vues","Assign views");
   this.sourceViewsButton.toolTip = tr("Attribuer les images déjà ouvertes aux emplacements libres ; ignorer les cartes de rejet et les filtres inconnus.","Assign already open images to empty slots; ignore rejection maps and unknown filters.");
   this.sourceViewsButton.onClick = function() { self.assignOpenSourceViews(); };
   this.sourceClearAllButton = new PushButton(this.sourcesGroup);
   this.sourceClearAllButton.text = tr("Tout vider","Clear all");
   this.sourceClearAllButton.toolTip=tr("Retirer les attributions du mode actif sans fermer les images.","Clear assignments for the active mode without closing images.");
   this.sourceClearAllButton.onClick = function() { self.clearSourceAssignments(); };
   this.sourceRefreshButton = new ToolButton(this.sourcesGroup);
   this.sourceRefreshButton.icon = this.scaledResource(":/icons/reload.png");
   this.sourceRefreshButton.setScaledFixedSize(22,22);
   this.sourceRefreshButton.toolTip = tr("Actualiser les listes des images ouvertes.","Refresh the lists of open images.");
   this.sourceRefreshButton.onClick = function() { self.refreshSourceLists(); };
   sourceActions.add(this.sourceOpenButton);
   sourceActions.add(this.sourceViewsButton);
   sourceActions.add(this.sourceClearAllButton);
   sourceActions.addStretch();
   sourceActions.add(this.sourceRefreshButton);
   ss.add(sourceActions);
   var shoRow=new HorizontalSizer;shoRow.spacing=4;
   this.shoColorList=new ViewList(this.sourcesGroup);
   this.shoColorList.toolTip=tr("Palette SHO standard : SII = R, Hα = V, OIII = B. Les canaux sont lus à leur échelle actuelle.",
                               "Standard SHO palette: SII = R, Ha = G, OIII = B. Channels are read on their current scale.");
   this.shoColorList.onViewSelected=function(view)
   {
      if ( self.host.active!==self || self.updating || self.sourceIOBusy() ) return;
      try { self.setSHOView(view); }
      catch ( e ) { self.refreshSourceLists();showError(self,sourceHtml(errText(e))); }
   };
   var shoBrowse=new ToolButton(this.sourcesGroup),shoClear=new ToolButton(this.sourcesGroup);
   shoBrowse.icon=this.scaledResource(":/icons/select-file.png");shoBrowse.setScaledFixedSize(20,20);
   shoBrowse.toolTip=tr("Ouvrir une image SHO couleur.","Open a color SHO image.");
   shoBrowse.onClick=function(){self.chooseSourceFiles(7);};
   shoClear.icon=this.scaledResource(":/icons/clear.png");shoClear.setScaledFixedSize(20,20);
   shoClear.toolTip=tr("Retirer les trois attributions SHO.","Clear all three SHO assignments.");
   shoClear.onClick=function(){self.setSHOView(null);};
   shoRow.add(makeLabel(this.sourcesGroup,tr("Image SHO couleur","Color SHO image")));
   shoRow.add(this.shoColorList,100);shoRow.add(shoBrowse);shoRow.add(shoClear);
   ss.add(shoRow);
   for ( let s = 0; s < 3; ++s )
   {
      let row = new HorizontalSizer;
      row.spacing = 4;
      let label = new Label(this.sourcesGroup);
      label.text = SOURCE_NAMES[s] + " :";
      label.setFixedWidth(this.font.width("OIII :") + 6);
      label.textAlignment = TextAlignment.Right | TextAlignment.VertCenter;
      let list = new ViewList(this.sourcesGroup);
      list.getMainViews();
      list.setMinWidth(this.logicalPixelsToPhysical(125));
      let view = findView(P.ids[s]);
      P.ids[s] = view == null ? "" : view.id;
      list.currentView = view;
      list.onViewSelected = function(view)
      {
         if ( self.host.active!==self || self.updating || self.loadingSources ) return;
         try { self.setSourceView(s,view); }
         catch ( e )
         {
            self.refreshSourceLists();
            showError(self,sourceHtml(errText(e)));
         }
      };
      let dimensions = new Label(this.sourcesGroup);
      dimensions.setFixedWidth(this.font.width("99999 x 99999") + 3);
      dimensions.textAlignment = TextAlignment.Right | TextAlignment.VertCenter;
      let browse = new ToolButton(this.sourcesGroup);
      browse.icon = this.scaledResource(":/icons/select-file.png");
      browse.setScaledFixedSize(20,20);
      browse.toolTip = tr("Ouvrir une image pour ","Open an image for ") + SOURCE_NAMES[s];
      browse.onClick = function() { self.chooseSourceFiles(s); };
      let clear = new ToolButton(this.sourcesGroup);
      clear.icon = this.scaledResource(":/icons/clear.png");
      clear.setScaledFixedSize(20,20);
      clear.toolTip = tr("Retirer cette attribution sans fermer l'image.","Clear this assignment without closing the image.");
      clear.onClick = function() { self.setSourceView(s,null); };
      this.sourceLists.push(list);
      this.sourceDimensions.push(dimensions);
      this.sourceBrowseButtons.push(browse);
      this.sourceClearButtons.push(clear);
      row.add(label);
      row.add(list,100);
      row.add(dimensions);
      row.add(browse);
      row.add(clear);
      ss.add(row);
   }
   this.sourceInfoLabel = new Label(this.sourcesGroup);
   this.sourceInfoLabel.text = "";
   this.sourceDetailsButton = new PushButton(this.sourcesGroup);
   this.sourceDetailsButton.text = tr("Bilan...","Report...");
   this.sourceDetailsButton.enabled = false;
   this.sourceDetailsButton.onClick = function() { self.showSourceReport(); };
   var sourceInfoRow = new HorizontalSizer;
   sourceInfoRow.spacing = 4;
   sourceInfoRow.add(this.sourceInfoLabel,100);
   sourceInfoRow.add(this.sourceDetailsButton);
   ss.add(sourceInfoRow);
   this.sourcesGroup.sizer = ss;
   this.updateSourceMetadata();

   this.buildContinuumControls();

   this.weightsGroup = new GroupBox(this); this.weightsGroup.title = tr("Mixage 3 → 1","3 → 1 mix");
   var weightsSizer = new VerticalSizer; weightsSizer.margin = 6; weightsSizer.spacing = 5;
   this.combinationCombo = makeCombo(this.weightsGroup,combinationLabels(),P.combination,function(index){
      if(self.updating || self.busy || index==P.combination)return;
      self.commitEdits(); self.timer.stop(); P.combination=index;
      self.updateCombinationControls(); self.schedulePreview();
   });
   var combinationRow=new HorizontalSizer; combinationRow.spacing=5;
   combinationRow.add(makeLabel(this.weightsGroup,tr("Combinaison :","Combination:"))); combinationRow.add(this.combinationCombo,100);
   weightsSizer.add(combinationRow);
   this.fusionOptions = new Control(this.weightsGroup);
   this.fusionBandCombo = makeCombo(this.fusionOptions,fusionBandLabels(),P.fusionBand,function(index){
      if(self.updating || self.busy || P.combination!=MULTISCALE || index==P.fusionBand)return;
      self.commitEdits();
      P.fusionBand=index;
      self.updateCombinationControls();
   });
   this.fusionBandCombo.toolTip = tr("Choisir la bande dont les trois poids sont affichés.","Choose the band whose three weights are displayed.");
   this.fusionScaleCombo = makeCombo(this.fusionOptions,FUSION_SCALES.map(function(px){return px+" px";}),P.fusionScaleIndex,function(index){
      if(self.updating || self.busy || P.combination!=MULTISCALE || index<0 || index==P.fusionScaleIndex)return;
      P.fusionScaleIndex=index;
      self.schedulePreview();
   });
   this.fusionScaleCombo.toolTip = tr(
      "Écart-type (sigma) du lissage en pixels de l’image originale. En l’augmentant, les poids « Détails fins » agissent sur des structures plus larges.",
      "Smoothing standard deviation (sigma) in original image pixels. Increasing it lets the fine-detail weights affect larger structures.");
   var fusionRow = new HorizontalSizer; fusionRow.spacing=5;
   fusionRow.add(makeLabel(this.fusionOptions,tr("Poids à régler :","Edit weights:")));
   fusionRow.add(this.fusionBandCombo,100);
   fusionRow.add(makeLabel(this.fusionOptions,tr("Transition :","Transition:")));
   fusionRow.add(this.fusionScaleCombo);
   this.fusionOptions.sizer=fusionRow;
   weightsSizer.add(this.fusionOptions);
   this.weightControls = [];
   for ( let s = 0; s < 3; ++s )
   {
      let control = new NumericControl(this.weightsGroup);
      control.label.text = SOURCE_NAMES[s]+" (%) :";
      control.label.minWidth = this.font.width("OIII (%) :")+8;
      control.setReal(true); control.setRange(0,300); control.setPrecision(1); control.enableFixedPrecision(true);
      control.sliderValueToControl = function(tick){return clamp(Math.round(tick),0,P.combination==2?1000:3000)/10;};
      control.controlValueToSlider = function(value){return clamp(Math.round(value*10),0,P.combination==2?1000:3000);};
      control.slider.setRange(0,3000); control.slider.stepSize = 1; control.slider.pageSize = 10;
      control.setValue(activeWeights()[s]*100);
      control.toolTip = tr("Poids relatif de 0 à 300 %. Zéro exclut cette source du calcul.","Relative weight from 0 to 300%. Zero excludes this source from the calculation.");
      control.onValueUpdated = function(value){
         if ( self.updating ) return;
         activeWeights()[s] = Math.round(clamp(value,0,P.combination==2?100:300)*10)/1000;
         self.updateFormula(); self.schedulePreview();
      };
      this.weightControls.push(control); weightsSizer.add(control);
   }
   this.normalizeCheck = new CheckBox(this.weightsGroup);
   this.normalizeCheck.text = tr("Normaliser les poids (Moyenne)","Normalize weights (Mean)");
   this.normalizeCheck.checked = P.normalizeWeights;
   this.normalizeCheck.toolTip = tr(
      "Activé : divise le mélange par la somme des poids. Désactivé : utilise les coefficients saisis directement, comme SHORGB.",
      "Enabled: divides the mix by the weight sum. Disabled: uses the entered coefficients directly, as in SHORGB.");
   this.normalizeCheck.onCheck = function(value){if(self.updating)return; P.normalizeWeights=value; self.updateFormula(); self.schedulePreview();};
   weightsSizer.add(this.normalizeCheck);
   this.powerExponentControl = new NumericControl(this.weightsGroup);
   this.powerExponentControl.label.text = tr("Exposant p","Exponent p");
   this.powerExponentControl.setReal(true);
   this.powerExponentControl.setRange(1,MAX_POWER_EXPONENT);
   this.powerExponentControl.setPrecision(1);
   this.powerExponentControl.enableFixedPrecision(true);
   this.powerExponentControl.slider.setRange(10,10*MAX_POWER_EXPONENT);
   this.powerExponentControl.slider.stepSize = 1;
   this.powerExponentControl.slider.pageSize = 10;
   this.powerExponentControl.sliderValueToControl = function(tick){return powerExponentValue(tick/10);};
   this.powerExponentControl.controlValueToSlider = function(value){return Math.round(10*powerExponentValue(value));};
   this.powerExponentControl.toolTip = tr(
      "p = 1 : moyenne pondérée. p = 2 : moyenne quadratique (RMS). Plus p augmente, plus les valeurs fortes dominent. Pour p > 1, les sources après correction du pied doivent être positives ou nulles.",
      "p = 1: weighted mean. p = 2: root mean square (RMS). Higher p gives brighter values more influence. For p > 1, sources must be nonnegative after histogram foot correction.");
   this.powerExponentControl.setValue(P.powerExponent);
   this.powerExponentControl.onValueUpdated = function(value){
      if(self.updating || P.combination!=POWER_MEAN)return;
      P.powerExponent=powerExponentValue(value);self.updateFormula();self.schedulePreview();
   };
   weightsSizer.add(this.powerExponentControl);
   this.formulaLabel = makeLabel(this.weightsGroup,""); this.formulaLabel.wordWrapping = true;
   weightsSizer.add(this.formulaLabel);
   this.combinationHelp = makeLabel(this.weightsGroup,""); this.combinationHelp.wordWrapping=true;
   weightsSizer.add(this.combinationHelp);
   this.presetCombo = makeCombo(this.weightsGroup,[
      tr("Égal : 1 / 1 / 1","Equal: 1 / 1 / 1"), "Ha ×2 : 1 / 2 / 1", "Ha ×3 : 1 / 3 / 1", "HO : 0 / 1 / 1",
      tr("SII seule","SII only"), tr("Ha seule","Ha only"), tr("OIII seule","OIII only"), tr("Personnalisé","Custom")
   ],0,function(index){self.presetButton.enabled=index<activePresets().length;});
   this.presetButton = makeButton(this.weightsGroup,tr("Appliquer","Apply"),function(){
      var preset=activePresets()[self.presetCombo.currentItem];if(preset)self.setWeights(preset);
   });
   var presets = new HorizontalSizer; presets.spacing=5; presets.add(this.presetCombo,100); presets.add(this.presetButton);
   weightsSizer.add(presets);
   this.footCheck=new CheckBox(this.weightsGroup);
   this.footCheck.text=tr("Utiliser un pied commun","Use a common foot target");
   this.footCheck.checked=P.alignHistogramFoot;
   this.footCheck.toolTip=tr(
      "Active uniquement le mode pied commun, avant les poids et la combinaison. La case Utiliser des pieds séparés est indépendante et prioritaire ; elle active directement ses trois réglages. Les originaux restent intacts.",
      "Enables common-foot mode only, before weights and combination. Use separate foot targets is independent and takes priority; it activates its three controls directly. Originals remain unchanged.");
   this.footCheck.onCheck=function(value){
      if(self.updating)return;P.alignHistogramFoot=value;self.updateFootControls();self.schedulePreview();
   };
   weightsSizer.add(this.footCheck);
   this.floorTargetControl=makeFootControl(this.weightsGroup,tr("Pied commun :","Common foot:"),P.histFloorTarget,function(value){
      if(self.updating)return;P.histFloorTarget=Math.round(clamp(safeNumber(value,P.histFloorTarget),0,0.5)*10000)/10000;
      self.schedulePreview();
   });
   this.floorTargetControl.toolTip=tr(
      "Cible commune avant les poids : 0,0000 à 0,5000 ; pas 0,0001. La protection peut relever la cible des trois sources ensemble. En Screen, un facteur commun peut ramener les sources alignées dans [0,1] en préservant leur pied commun. Les gains et la combinaison interviennent ensuite.",
      "Shared target before weights: 0.0000 to 0.5000; step 0.0001. The guard may raise the target for all sources together. In Screen, one common factor can fit aligned sources into [0,1] while preserving their common foot. Gains and combination follow afterwards.");
   weightsSizer.add(this.floorTargetControl);
   this.advancedCheck=new CheckBox(this.weightsGroup);this.advancedCheck.checked=P.showAdvanced;
   this.advancedCheck.onCheck=function(value){
      if(self.updating)return;P.showAdvanced=value;self.updateFootControls();
   };
   this.advancedCheck.toolTip=tr("Afficher ou masquer le panneau des pieds séparés. Replier le panneau conserve les réglages actifs.","Show or hide the separate-foot panel. Collapsing it keeps the settings active.");
   weightsSizer.add(this.advancedCheck);this.weightsGroup.sizer=weightsSizer;

   this.advancedGroup=new GroupBox(this);this.advancedGroup.title=tr("Réglages avancés — pieds par source","Advanced settings — source feet");
   this.separateFeetCheck=new CheckBox(this.advancedGroup);
   this.separateFeetCheck.text=tr("Utiliser des pieds séparés","Use separate foot targets");
   this.separateFeetCheck.toolTip=tr(
      "Cette case active directement les pieds SII, Ha et OIII, même si le pied commun est désactivé et même si le panneau avancé est ensuite replié.",
      "This checkbox directly activates the SII, Ha and OIII feet even when common-foot mode is off, including after the advanced panel is collapsed.");
   this.separateFeetCheck.checked=P.separateFootTargets;
   this.separateFeetCheck.onCheck=function(value){
      if(self.updating)return;self.commitEdits();P.separateFootTargets=value;self.updateFootControls();self.schedulePreview();
   };
   var advancedSizer=new VerticalSizer;advancedSizer.margin=6;advancedSizer.spacing=5;
   advancedSizer.add(this.separateFeetCheck);
   this.sourceFloorControls=[];
   for(let s=0;s<3;++s)
   {
      let control=makeFootControl(this.advancedGroup,tr("Pied ","Foot ")+SOURCE_NAMES[s]+" :",P.footTargets[s],function(value){
         if(self.updating)return;P.footTargets[s]=Math.round(clamp(safeNumber(value,P.footTargets[s]),0,0.5)*10000)/10000;
         self.schedulePreview();
      });
      control.toolTip=tr("Cible de cette source AVANT les poids : 0 à 0,5000, pas 0,0001. La protection peut relever ce pied seul si nécessaire. Le Screen peut appliquer un facteur commun aux trois sources.","This source's target BEFORE weights: 0 to 0.5000, step 0.0001. The guard may raise this foot alone if required. Screen may apply a common scale to all sources.");
      this.sourceFloorControls.push(control);advancedSizer.add(control);
   }
   this.copyFootButton=makeButton(this.advancedGroup,tr("Copier le pied commun vers les trois sources","Copy common foot to all three sources"),function(){
      self.commitEdits();self.updating=true;
      try{for(var s=0;s<3;++s){P.footTargets[s]=P.histFloorTarget;self.sourceFloorControls[s].setValue(P.histFloorTarget);}}
      finally{self.updating=false;}
      self.schedulePreview();
   });
   advancedSizer.add(this.copyFootButton);this.advancedGroup.sizer=advancedSizer;

   this.displayGroup=new GroupBox(this);
   this.displayGroup.title=tr("Affichage de l'aperçu","Preview display");
   this.shoDisplaySource=new Control(this.displayGroup);
   this.sourceModeCombo=makeCombo(this.shoDisplaySource,[tr("Linéaires","Linear"),tr("Non linéaires","Nonlinear")],P.sourceMode,function(index){
      if(self.updating||self.busy)return;
      P.sourceMode=index;P.useSTF=index==0;
      self.updateSTFControls();self.schedulePreview();
   });
   this.sourceModeCombo.toolTip=tr(
      "Déclare le stade des sources sans transformer leurs pixels. Linéaires : STF d'affichage facultative. Non linéaires : affichage Direct.",
      "Declares the input processing stage without changing pixels. Linear: optional display STF. Nonlinear: Direct display.");
   this.stfCheck=new CheckBox(this.displayGroup);
   this.stfCheck.text=tr("STF d'affichage (aperçu et image créée)","Display STF (preview and created image)");
   this.stfCheck.onCheck=function(value){
      if(self.updating||self.busy)return;
      P.useSTF=P.sourceMode==0&&value;
      self.updateSTFControls();self.schedulePreview();
   };
   this.stfTargetControl=new NumericControl(this.displayGroup);
   this.stfTargetControl.label.text=tr("Médiane cible STF :","STF target median:");
   this.stfTargetControl.setReal(true);this.stfTargetControl.setRange(.05,.5);
   this.stfTargetControl.setPrecision(2);this.stfTargetControl.enableFixedPrecision(true);
   this.stfTargetControl.slider.setRange(5,50);this.stfTargetControl.slider.stepSize=1;this.stfTargetControl.slider.pageSize=1;
   this.stfTargetControl.sliderValueToControl=function(tick){return Math.round(clamp(tick,5,50))/100;};
   this.stfTargetControl.controlValueToSlider=function(value){return clamp(Math.round(value*100),5,50);};
   this.stfTargetControl.setValue(P.stfTargetMedian);
   this.stfTargetControl.toolTip=tr(
      "Luminosité de la STF monochrome : 0,05 à 0,50 par pas de 0,01, défaut 0,25. Modifie uniquement l'affichage, sans modifier les pixels ni les histogrammes DATA. La même STF est transmise à l'image créée.",
      "Monochrome STF brightness: 0.05 to 0.50 in 0.01 steps, default 0.25. Changes only display, without changing pixels or DATA histograms. The same STF is transferred to the created image.");
   this.stfTargetControl.onValueUpdated=function(value){
      if(self.updating)return;
      P.stfTargetMedian=stfTargetValue(value);self.stfTargetControl.setValue(P.stfTargetMedian);self.schedulePreview();
   };
   for(let direction of [-1,1])
   {
      let button=new ToolButton(this.stfTargetControl);button.text=direction<0?"−":"+";button.setScaledFixedSize(20,20);
      button.toolTip=tr("Un pas STF de 0,01, pour l'affichage seulement.","One 0.01 STF step, for display only.");
      button.onClick=function(){
         var control=self.stfTargetControl;control.evaluate();
         var tick=clamp(control.controlValueToSlider(control.value)+direction,5,50);
         var value=control.sliderValueToControl(tick);
         if(value!=control.value){control.setValue(value);control.onValueUpdated(value);}
      };
      this.stfTargetControl.sizer.add(button);
      if(direction<0)this.stfTargetControl.decreaseButton=button;else this.stfTargetControl.increaseButton=button;
   }
   this.qualityCombo=makeCombo(this.displayGroup,["1200 px","1800 px","2400 px"],P.previewSizeIndex,function(index){
      if(self.updating)return;P.previewSizeIndex=index;self.invalidatePreview();
   });
   var displaySizer=new VerticalSizer;displaySizer.margin=6;displaySizer.spacing=5;
   var sourceModeRow=new HorizontalSizer;sourceModeRow.spacing=5;
   sourceModeRow.add(makeLabel(this.shoDisplaySource,tr("Sources :","Sources:")));sourceModeRow.add(this.sourceModeCombo,100);
   this.shoDisplaySource.sizer=sourceModeRow;
   displaySizer.add(this.shoDisplaySource);displaySizer.add(this.stfCheck);displaySizer.add(this.stfTargetControl);
   var qualityRow=new HorizontalSizer;qualityRow.spacing=5;
   qualityRow.add(makeLabel(this.displayGroup,tr("Aperçu :","Preview:")));qualityRow.add(this.qualityCombo);qualityRow.addStretch();
   displaySizer.add(qualityRow);this.displayGroup.sizer=displaySizer;
   this.updateSTFControls();

   this.histGroup = new GroupBox(this); this.histGroup.title = tr("Histogramme — avant STF","Histogram — before STF");
   this.histControl = new HistogramControl(this.histGroup);
   this.histControl.toolTip=tr(
      "Final : mélange remis à l'échelle, avant STF. Ha / OIII / SII : sources après correction du pied et facteur commun Screen éventuel, avant les poids et la combinaison. Les sources partagent un axe de valeurs réelles, élargi si nécessaire. Une source à poids nul est affichée brute, sans correction.",
      "Final: range-normalized mix before STF. Ha / OIII / SII: sources after foot correction and any common Screen scale, before weights and combination. Source plots share a real-value axis, expanded if needed. A zero-weight source is shown raw without correction.");
   this.shoHistSelector=new Control(this.histGroup);
   this.histViewCombo=makeCombo(this.shoHistSelector,[tr("Luminance finale","Final luminance"),"Ha","OIII","SII",tr("SII + Ha + OIII superposés","SII + Ha + OIII overlay"),tr("SII + Ha + OIII + finale","SII + Ha + OIII + final")],P.histView,function(index){
      if(self.updating)return;P.histView=index;self.updateSelectedHistogram();
   });
   var histViewRow=new HorizontalSizer;histViewRow.spacing=5;
   histViewRow.add(makeLabel(this.shoHistSelector,tr("Afficher :","Show:")));histViewRow.add(this.histViewCombo,100);
   this.histScaleCombo = makeCombo(this.histGroup,[tr("Linéaire","Linear"),tr("Logarithme","Logarithm"),tr("Racine carrée","Square root"),tr("Carré","Square")],P.histScale,function(index){
      P.histScale=index; self.histControl.setScale(index);
   });
   this.histZoomCombo = makeCombo(this.histGroup,HIST_ZOOMS.map(function(z){return "×"+z;}),P.histZoomIndex,function(index){self.setHistogramViewport(index,P.histStart);});
   this.histStartControl = new NumericEdit(this.histGroup); this.histStartControl.label.text=tr("Début :","Start:");
   this.histStartControl.setReal(true); this.histStartControl.setPrecision(4); this.histStartControl.enableFixedPrecision(true);
   this.histStartControl.onValueUpdated=function(value){
      if(!self.updating)self.setHistogramViewport(P.histZoomIndex,(value-self.histogramMinimum)/(self.histogramMaximum-self.histogramMinimum));
   };
   this.setHistogramViewport(P.histZoomIndex,P.histStart);
   this.clipLabel = makeLabel(this.histGroup,tr("Aucun aperçu calculé.","No preview calculated.")); this.clipLabel.wordWrapping=true;
   var histogramSizer = new VerticalSizer; histogramSizer.margin=6; histogramSizer.spacing=5;
   var histogramRow = new HorizontalSizer; histogramRow.spacing=5;
   histogramRow.add(this.histScaleCombo); histogramRow.addStretch(); histogramRow.add(this.histZoomCombo); histogramRow.add(this.histStartControl);
   this.shoHistSelector.sizer=histViewRow;
   this.continuumRangeCombo=makeCombo(this.histGroup,[tr("Plage 0–1 étendue","Extended 0–1 range"),
      tr("Plage mesurée","Measured range")],P.continuumMeasuredRange?1:0,function(index)
   {
      if ( self.updating || self.busy || P.operation!=1 ) return;
      P.continuumMeasuredRange=index==1;
      self.updateSelectedHistogram();
   });
   this.continuumRangeCombo.toolTip=tr("Plage 0–1 étendue : inclut aussi les valeurs sous 0 ou au-dessus de 1. Plage mesurée : zoome sur les données et le zéro.",
                                      "Extended 0–1 range: also includes values below 0 or above 1. Measured range: fits the data and zero.");
   histogramSizer.add(this.shoHistSelector);histogramSizer.add(this.continuumRangeCombo);histogramSizer.add(histogramRow);
   histogramSizer.add(this.histControl,100);histogramSizer.add(this.clipLabel);
   this.histGroup.sizer=histogramSizer;

   this.previewBox = new PreviewBox(this); this.previewBox.setScaledMinSize(550,420);
   this.statusLabel=makeLabel(this,tr("Sélectionner les sources puis préparer l'aperçu.","Select the sources, then prepare the preview."));
   this.statusLabel.wordWrapping=true;
   this.prepareButton=makeButton(this,tr("Préparer / rafraîchir","Prepare / refresh"),function(){self.preparePreview();});
   this.prepareButton.toolTip=tr("Relire les sources et reconstruire l’aperçu.","Read the sources again and rebuild the preview.");
   this.updatePreviewButton=makeButton(this,tr("Actualiser","Update"),function(){self.preparePreview(false);});
   this.updatePreviewButton.toolTip=tr("Recalculer l’aperçu à partir des sources déjà préparées.","Update the preview using the prepared sources.");
   var previewModes=PREVIEW_UPDATE_DELAYS.map(function(delay)
   {
      var seconds=delay.toFixed(1);
      return tr("Aperçu auto · "+seconds.replace(".",",")+" s","Auto preview · "+seconds+" s");
   });
   previewModes.push(tr("Aperçu manuel","Manual preview"));
   this.previewUpdateCombo=makeCombo(this,previewModes,previewUpdateItem(),function(index)
   {
      if ( self.updating || self.sourceIOBusy() || index<0 || index>PREVIEW_UPDATE_DELAYS.length ) return;
      P.previewAuto=index<PREVIEW_UPDATE_DELAYS.length;
      if ( P.previewAuto ) P.previewDelay=PREVIEW_UPDATE_DELAYS[index];
      self.timer.stop();self.timer.interval=P.previewDelay;
      if ( self.previewDirty ) self.schedulePreview();
   });
   this.previewUpdateCombo.toolTip=tr("Délai après le dernier changement. En manuel, cliquer sur Actualiser.",
                                      "Delay after the last edit. In manual mode, click Update.");
   this.fitButton=makeButton(this,tr("Ajuster","Fit"),function(){self.previewBox.zoomFit();});
   this.oneButton=makeButton(this,"100 %",function(){self.previewBox.zoomOne();});
   this.oneButton.toolTip=tr("Un pixel de l'aperçu réduit = un pixel écran.","One reduced-preview pixel = one screen pixel.");
   var previewTools=new HorizontalSizer; previewTools.spacing=5;
   previewTools.add(this.prepareButton);previewTools.add(this.updatePreviewButton);previewTools.add(this.previewUpdateCombo);
   previewTools.add(this.fitButton);previewTools.add(this.oneButton);previewTools.addStretch();
   var right=new VerticalSizer;right.spacing=6;right.add(previewTools);right.add(this.continuumPreviewTools);
   right.add(this.previewBox,100);right.add(this.advancedGroup);right.add(this.statusLabel);
   var left=new VerticalSizer; left.spacing=6;
   left.add(this.sourcesGroup);left.add(this.rgbGroup);left.add(this.weightsGroup);left.add(this.continuumGroup);
   left.add(this.displayGroup);left.add(this.histGroup,100);
   var columns=new HorizontalSizer; columns.spacing=8; columns.add(left); columns.add(right,100);

   this.newInstanceButton=new ToolButton(this);
   this.newInstanceButton.icon=this.scaledResource(":/process-interface/new-instance.png"); this.newInstanceButton.setScaledFixedSize(24,24);
   this.newInstanceButton.toolTip=tr("Glisser le triangle sur le bureau PixInsight pour mémoriser les sources et réglages.","Drag the triangle onto the PixInsight workspace to save sources and settings.");
   this.newInstanceButton.onMousePress=function(){
      if(self.busy)return; self.commitEdits(); this.hasFocus=true; this.pushed=false;
      exportInstanceParameters(); self.host.newInstance();
   };
   this.resetButton=makeButton(this,tr("Réinitialiser","Reset"),function(){
      var ids=P.ids.slice(), rgb=P.rgbIds.slice(), language=P.language, operation=P.operation;
      P=cloneDefaults();P.ids=ids;P.rgbIds=rgb;P.language=language;P.operation=operation;
      self.refreshControls(); self.invalidatePreview();
   });
   this.applyButton=makeButton(this,tr("Créer la luminance","Create luminance"),function(){
      self.runBusy(function()
      {
         self.commitEdits();
         if ( P.operation==1 ) renderContinuumLayers(self,[P.continuumView]);
         else fullRender(self);
         saveSettings();
      });
   });
   this.shoApplyHelp=tr(
      "Crée une image monochrome 32 bits depuis les sources originales. La STF est transmise pour l'affichage seulement ; les pixels ne sont pas étirés. Une translation et une remise à l'échelle préservent les écarts si la sortie dépasse [0,1].",
      "Creates a 32-bit grayscale image from the original sources. STF is transferred for display only; pixels are not stretched. A shift and rescaling preserve differences if the output exceeds [0,1].");
   this.continuumBatchButton=makeButton(this,tr("Créer les couches cochées","Create checked layers"),function()
   {
      self.runBusy(function(){self.commitEdits();renderContinuumLayers(self,self.checkedContinuumLines());saveSettings();});
   });
   this.closeButton=makeButton(this,tr("Fermer","Close"),function(){if(self.busy)return;self.commitEdits();self.timer.stop();self.host.ok();});
   var buttons=new HorizontalSizer; buttons.spacing=6;
   buttons.add(this.newInstanceButton);buttons.add(this.resetButton);buttons.addStretch();
   buttons.add(this.applyButton);buttons.add(this.continuumBatchButton);buttons.add(this.closeButton);
   this.sizer=new VerticalSizer; this.sizer.margin=8; this.sizer.spacing=6;
   this.sizer.add(header);this.sizer.add(this.subtitle);this.sizer.add(this.continuumInputRow);this.sizer.add(columns,100);this.sizer.add(buttons);

   this.timer=new Timer;this.timer.periodic=false;this.timer.interval=P.previewDelay;
   this.timer.onTimeout=function(){if(P.previewAuto)self.refreshPreview();};
   // Leave room for both optional continuum controls in a short window.
   var compact=null;
   this.onResize=function(w,h) {
      var tight=h<self.logicalPixelsToPhysical(960);
      if(tight===compact)return;
      compact=tight;
      self.sizer.spacing=tight?4:6;
      left.spacing=tight?3:6;
      for(var group of [self.sourcesGroup,self.rgbGroup,self.continuumGroup,self.displayGroup,self.histGroup]){
         group.sizer.margin=tight?4:6;
         group.sizer.spacing=tight?2:(group===self.displayGroup||group===self.histGroup?5:4);
      }
   };
   this.updateCombinationControls();this.refreshSourceLists();this.updateOperation();this.updateSelectedHistogram();this.adjustToContents();

}

sourceIOBusy()
{
   return this.loadingSources || this.busy;
}

buildContinuumControls()
{
   var self=this;
   this.rgbGroup=new GroupBox(this);
   this.rgbGroup.title=tr("Références large bande","Broadband references");
   this.rgbGroup.sizer=new VerticalSizer;
   this.rgbGroup.sizer.margin=6;this.rgbGroup.sizer.spacing=4;
   this.rgbLists=[];
   for ( let c of [3,0,1,2] )
   {
      let all=c==3;
      var row=new HorizontalSizer;row.spacing=4;
      var label=makeLabel(this.rgbGroup,all?tr("Image RVB","RGB image"):rgbLabel(c));
      label.setScaledFixedWidth(76);
      var list=new ViewList(this.rgbGroup);
      list.toolTip=all?tr("Attribuer les trois canaux depuis une image RVB.","Assign all three channels from one RGB image."):
                       tr("Choisir une couche mono ou une image RVB.","Select a mono layer or an RGB image.");
      list.onViewSelected=function(view)
      {
         if ( self.host.active!==self || self.updating || self.sourceIOBusy() ) return;
         try { self.setReferenceView(c,view); }
         catch ( e ) { self.refreshSourceLists();showError(self,sourceHtml(errText(e))); }
      };
      var browse=new ToolButton(this.rgbGroup),clear=new ToolButton(this.rgbGroup);
      browse.icon=this.scaledResource(":/icons/select-file.png");browse.setScaledFixedSize(20,20);
      browse.toolTip=tr("Ouvrir une image pour cette référence.","Open an image for this reference.");
      browse.onClick=function(){self.chooseSourceFiles(c+3);};
      clear.icon=this.scaledResource(":/icons/clear.png");clear.setScaledFixedSize(20,20);
      clear.toolTip=tr("Retirer l’attribution.","Clear the assignment.");
      clear.onClick=function(){self.setReferenceView(c,null);};
      this.rgbLists[c]=list;
      row.add(label);row.add(list,100);row.add(browse);row.add(clear);
      this.rgbGroup.sizer.add(row);
   }
   this.continuumGroup=new GroupBox(this);
   this.continuumGroup.title=tr("Dosage par raie","Amount by line");
   this.continuumGroup.sizer=new VerticalSizer;
   this.continuumGroup.sizer.margin=6;this.continuumGroup.sizer.spacing=4;
   this.continuumControls=[];
   for ( let line=0; line<3; ++line )
   {
      let settings=P.continuum[line];
      let select=new CheckBox(this.continuumGroup);
      select.text=SOURCE_NAMES[line];select.setScaledFixedWidth(56);
      select.checked=settings.selected;
      select.toolTip=tr("Activer la soustraction et la création pour cette raie. Décocher affiche la couche originale.",
                        "Enable subtraction and output for this line. Uncheck to display the original layer.");
      select.onCheck=function(value)
      {
         if ( self.updating || self.busy ) return;
         P.continuum[line].selected=value;
         self.updateContinuumActions();
         if ( line==P.continuumView ) self.schedulePreview();
      };
      var reference=makeCombo(this.continuumGroup,[rgbLabel(0),rgbLabel(1),rgbLabel(2),tr("(V+B)/2","(G+B)/2")],
         settings.reference,function(index)
         {
            if ( self.updating || self.busy || !P.continuum[line].selected || !CONTINUUM_REFS[index] ) return;
            P.continuum[line].reference=index;
            if ( line==P.continuumView ) self.schedulePreview();
         });
      let amount=new NumericControl(this.continuumGroup);
      amount.label.text="%";
      amount.setReal(true);amount.setRange(0,100);amount.setPrecision(1);amount.enableFixedPrecision(true);
      amount.slider.setRange(0,1000);amount.slider.stepSize=1;amount.slider.pageSize=10;
      amount.slider.setScaledMinWidth(64);
      amount.sliderValueToControl=function(tick){return tick/10;};
      amount.controlValueToSlider=continuumTick;
      amount.setValue(settings.percent);
      amount.toolTip=tr("Soustraire ce pourcentage de la référence à la couche.","Subtract this percentage of the reference from the layer.");
      amount.edit.validatingRegExp="[0-9]*[.,]?[0-9]+";
      let evaluate=amount.evaluate;
      amount.evaluate=function()
      {
         if ( !this.edit.readOnly && this.edit.text.indexOf(",")>=0 ) this.edit.text=this.edit.text.replace(",",".");
         evaluate.call(this);
      };
      amount.onValueUpdated=function(value)
      {
         if ( self.updating || !P.continuum[line].selected ) return;
         var percent=continuumTick(value)/10;
         if ( P.continuum[line].percent==percent ) return;
         P.continuum[line].percent=percent;
         if ( line==P.continuumView ) self.schedulePreview();
      };
      for ( let direction of [-1,1] )
      {
         var button=new ToolButton(amount);button.text=direction<0?"−":"+";button.setScaledFixedSize(20,20);
         button.toolTip=tr("Un pas de 0,1 point de pourcentage.","One step of 0.1 percentage points.");
         button.onClick=function()
         {
            if ( self.busy || !P.continuum[line].selected ) return;
            amount.evaluate();
            var value=clamp(continuumTick(amount.value)+direction,0,1000)/10;
            amount.setValue(value);amount.onValueUpdated(value);
         };
         amount.sizer.add(button);
         if ( direction<0 ) amount.decreaseButton=button;else amount.increaseButton=button;
      }
      let estimate=makeButton(this.continuumGroup,tr("Estimer…","Estimate…"),function()
      {
         self.estimateContinuumAmount(line);
      });
      estimate.toolTip=tr("Calculer le dosage à partir des masters linéaires avec étoiles.",
                          "Calculate the amount from the linear masters with stars.");
      var row=new HorizontalSizer;row.spacing=4;
      row.add(select);row.add(reference);row.add(amount,100);row.add(estimate);
      this.continuumGroup.sizer.add(row);
      this.continuumControls.push({select:select,reference:reference,amount:amount,estimate:estimate});
   }
   this.continuumBackgroundCombo=makeCombo(this.continuumGroup,
      [tr("Libre","Unadjusted"),tr("Négatifs → médiane","Negatives → median"),
       tr("Aligner au pied de l’original","Match the original histogram foot"),tr("Protection des creux","Protect dark patches")],
      P.continuum[P.continuumView].background,function(index)
      {
         if ( self.updating || self.busy || !P.continuum[P.continuumView].selected ) return;
         P.continuum[P.continuumView].background=index;
         self.updateContinuumActions();
         self.schedulePreview();
      });
   this.continuumBackgroundCombo.toolTip=tr(
      "Protection des creux limite progressivement la soustraction dans chaque pixel, même si sa valeur corrigée est encore positive. Négatifs → médiane et Aligner au pied règlent le fond global.",
      "Protect dark patches progressively limits subtraction per pixel, even if its corrected value is still positive. Negatives → median and Match the foot adjust the overall background.");
   var backgroundRow=new HorizontalSizer;backgroundRow.spacing=5;
   backgroundRow.add(makeLabel(this.continuumGroup,tr("Fond de la raie affichée","Background of current line")));
   backgroundRow.add(this.continuumBackgroundCombo,100);
   this.continuumGroup.sizer.add(backgroundRow);
   this.continuumMatchStars=new CheckBox(this.continuumGroup);
   this.continuumMatchStars.text=tr("Harmoniser la taille des étoiles","Match star sizes");
   this.continuumMatchStars.toolTip=tr(
      "Pour la raie affichée, mesure la FWHM sur les mêmes étoiles et lisse les couches les plus fines avant la soustraction.",
      "For the displayed line, measure the FWHM of the same stars and blur the sharper layers before subtraction.");
   this.continuumMatchStars.onCheck=function(value)
   {
      if ( self.updating || self.busy || P.continuumStarless || !this.enabled ) return;
      P.continuum[P.continuumView].matchStars=value;
      self.schedulePreview();
   };
   this.continuumGroup.sizer.add(this.continuumMatchStars);
   this.continuumPreserve=new NumericControl(this.continuumGroup);
   this.continuumPreserve.label.text=tr("Signal conservé min. (%)","Minimum retained signal (%)");
   this.continuumPreserve.setReal(false);
   this.continuumPreserve.setRange(0,100);
   this.continuumPreserve.slider.setRange(0,100);
   this.continuumPreserve.slider.stepSize=1;
   this.continuumPreserve.slider.pageSize=5;
   this.continuumPreserve.toolTip=tr(
      "Part minimale du signal original au-dessus du fond à conserver dans chaque pixel. À 50 %, la soustraction retire au maximum la moitié de ce signal.",
      "Minimum share of the original signal above the background to retain at each pixel. At 50%, subtraction removes at most half that signal.");
   this.continuumPreserve.onValueUpdated=function(value)
   {
      if ( self.updating || !self.continuumPreserve.enabled ) return;
      P.continuum[P.continuumView].preserve=Math.round(clamp(value,0,100));
      self.schedulePreview();
   };
   this.continuumGroup.sizer.add(this.continuumPreserve);
   this.continuumPreviewTools=new Control(this);
   this.continuumPreviewTools.sizer=new HorizontalSizer;
   this.continuumPreviewTools.sizer.spacing=8;
   this.continuumTabs=[];
   for ( let line of [1,2,0] )
   {
      var tab=new RadioButton(this.continuumPreviewTools);
      tab.text=line==1?"Hα":SOURCE_NAMES[line];
      tab.onCheck=function(checked)
      {
         if ( !checked || self.updating || self.busy ) return;
         P.continuumView=line;self.updateContinuumActions();self.schedulePreview();
      };
      this.continuumTabs[line]=tab;
      this.continuumPreviewTools.sizer.add(tab);
   }
   this.continuumPreviewTools.sizer.addStretch();
   this.continuumSTFCombo=makeCombo(this.continuumPreviewTools,[tr("STF adaptative","Adaptive STF"),
      tr("STF fixe (original)","Fixed STF (original)"),tr("STF ombres ouvertes","STF without shadow clipping")],
      P.continuumFixedSTF?1:P.continuumOpenShadows?2:0,function(index)
      {
         if ( self.updating || self.busy ) return;
         P.continuumFixedSTF=index==1;
         P.continuumOpenShadows=index==2;
         self.schedulePreview();
      });
   this.continuumSTFCombo.toolTip=tr("Ombres ouvertes : STF adaptative avec point noir à zéro dans la plage d’affichage.",
                                    "Without shadow clipping: adaptive STF with the black point set to zero in the display range.");
   this.continuumPreviewTools.sizer.add(this.continuumSTFCombo);
   this.continuumDisplay=makeCombo(this.continuumPreviewTools,[tr("Corrigé","Corrected"),tr("Original","Original")],0,
      function(){if(!self.updating&&!self.busy)self.schedulePreview();});
   this.continuumDisplay.toolTip=tr("Choisir la couche à afficher.","Choose the layer to display.");
   this.continuumPreviewTools.sizer.add(this.continuumDisplay);
}

estimateContinuumAmount(line)
{
   var row=this.continuumControls[line],setting=P.continuum[line];
   if ( P.operation!=1 || this.sourceIOBusy() || !row.estimate.enabled ) return;
   row.amount.evaluate();
   var pending=this.timer.isRunning,measured=null;
   this.timer.stop();this.busy=true;
   try { measured=continuumEstimateDialog(line,setting.reference,this.continuumMeasurementIds); }
   catch ( e ) { showError(this,sourceHtml(errText(e))); }
   finally
   {
      this.busy=false;
      if ( pending ) this.schedulePreview();
   }
   if ( measured==null ) return;
   row.amount.setValue(measured.percent);
   row.amount.onValueUpdated(measured.percent);
   console.writeln(SOURCE_NAMES[line]+format(tr(" — continuum estimé %.1f %% sur %d étoiles, dispersion %.2f point(s)",
                                                " — continuum estimate %.1f%% from %d stars, spread %.2f percentage points"),
                                             measured.percent,measured.stars,measured.spread));
}

checkedContinuumLines()
{
   return [1,2,0].filter(function(line){return P.continuum[line].selected && findView(P.ids[line])!=null;});
}

updateContinuumActions()
{
   if ( P.operation!=1 ) return;
   var previous=this.updating;this.updating=true;
   try
   {
      var available=P.ids.map(function(id){return findView(id)!=null;});
      if ( !available[P.continuumView] )
      {
         var next=[1,2,0].find(function(line){return available[line];});
         if ( next!==undefined ) P.continuumView=next;
      }
      for ( var line=0; line<3; ++line )
      {
         this.continuumTabs[line].enabled=available[line];
         this.continuumTabs[line].checked=line==P.continuumView;
         var row=this.continuumControls[line],settings=P.continuum[line];
         row.select.enabled=available[line];
         row.reference.enabled=row.amount.enabled=row.estimate.enabled=available[line]&&settings.selected;
         row.select.checked=available[line]&&settings.selected;
         row.reference.currentItem=settings.reference;
         row.amount.setValue(settings.percent);
      }
      this.continuumDisplay.enabled=available[P.continuumView]&&P.continuum[P.continuumView].selected;
      this.applyButton.enabled=this.continuumDisplay.enabled;
      this.continuumBackgroundCombo.enabled=this.continuumDisplay.enabled;
      var setting=P.continuum[P.continuumView];
      this.continuumMatchStars.visible=!P.continuumStarless;
      this.continuumMatchStars.enabled=!P.continuumStarless&&this.continuumDisplay.enabled;
      this.continuumMatchStars.checked=setting.matchStars;
      this.continuumBackgroundCombo.currentItem=setting.background;
      this.continuumPreserve.visible=setting.background==CONTINUUM_PROTECT;
      this.continuumPreserve.enabled=setting.background==CONTINUUM_PROTECT&&this.continuumDisplay.enabled;
      this.continuumPreserve.setValue(setting.preserve);
      this.continuumBatchButton.enabled=this.checkedContinuumLines().length>0;
   }
   finally { this.updating=previous; }
}

updateOperation()
{
   var continuum=P.operation==1;
   this.rgbGroup.visible=this.continuumGroup.visible=this.continuumPreviewTools.visible=continuum;
   this.sourceInfoLabel.text=this.sourceCountText();
   this.continuumBatchButton.visible=continuum;
   this.weightsGroup.visible=this.shoHistSelector.visible=!continuum;
   this.continuumRangeCombo.visible=continuum;
   this.clipLabel.setScaledMinHeight(continuum?36:0);
   this.continuumInputRow.visible=continuum;
   var updating=this.updating;this.updating=true;
   this.continuumRangeCombo.currentItem=P.continuumMeasuredRange?1:0;
   this.continuumSTFCombo.currentItem=P.continuumFixedSTF?1:P.continuumOpenShadows?2:0;
   this.continuumInputCombo.currentItem=P.continuumStarless?0:1;
   this.updating=updating;
   this.histControl.showZero=continuum;
   this.titleLabel.text="<b>"+TITLE+" "+VERSION+"</b> — Philippe Bernhard"+(continuum?"":" — SII · Ha · OIII → L");
   this.subtitle.text=continuum ?
      tr("Soustraction indépendante sur des couches linéaires alignées. La STF modifie uniquement l’affichage.",
         "Independent subtraction on registered linear layers. STF changes only the display.") : this.shoSubtitle;
   this.applyButton.text=continuum?tr("Créer cette couche","Create this layer"):tr("Créer la luminance","Create luminance");
   this.applyButton.toolTip=continuum?tr("Exporter la couche affichée en monochrome 32 bits.","Export the displayed layer as a 32-bit monochrome image."):this.shoApplyHelp;
   this.applyButton.enabled=true;
   this.updateFootControls();
   this.updateSTFControls();
   this.updateContinuumActions();
   this.updateSelectedHistogram();
}

invalidateSourcePreview()
{
   this.invalidatePreview();
}

updateSourceMetadata()
{
   for ( var s = 0; s < 3; ++s )
   {
      var view = findView(P.ids[s]);
      this.sourceClearButtons[s].enabled = view != null;
      if ( view == null )
      {
         this.sourceDimensions[s].text = "";
         this.sourceLists[s].toolTip = tr("Choisir une image ouverte ou utiliser le bouton dossier.","Select an open image or use the folder button.");
         this.sourceDimensions[s].toolTip = "";
         continue;
      }
      var image = view.image;
      this.sourceDimensions[s].text = image.width + " x " + image.height;
      var type=image.isColor?tr("Canal ","Channel ")+rgbLabel(s)+tr(" du SHO couleur"," from the color SHO image"):
                            tr("Monochrome","Monochrome");
      var tip = "<b>" + sourceHtml(view.id) + "</b><br/>" + type + " - " + image.width + " x " + image.height +
                "<br/>" + sourceHtml(view.window.filePath || tr("Image non enregistrée","Unsaved image"));
      this.sourceLists[s].toolTip = tip;
      this.sourceDimensions[s].toolTip = tip;
   }
   if ( this.sourceInfoLabel ) this.sourceInfoLabel.text = this.sourceCountText();
}

sourceCountText()
{
   var ids=P.operation==1?P.ids.concat(P.rgbIds):P.ids;
   var count=ids.filter(id=>findView(id)!=null).length;
   return count+" / "+ids.length+tr(" sources attribuées"," assigned sources");
}

refreshSourceLists()
{
   var previous = this.updating, changed = false;
   this.updating = true;
   try
   {
      for ( var s = 0; s < 3; ++s )
      {
         var view = findView(P.ids[s]);
         if ( view == null && P.ids[s] != "" ) { P.ids[s] = ""; changed = true; }
         this.sourceLists[s].getMainViews();
         this.sourceLists[s].currentView = view;
      }
      for ( var c=0; c<3; ++c )
      {
         var view=findView(P.rgbIds[c]);
         if ( view==null && P.rgbIds[c]!="" ) { P.rgbIds[c]="";changed=true; }
         this.rgbLists[c].getMainViews();
         this.rgbLists[c].currentView=view;
      }
      var sho=findView(P.ids[0]);
      this.shoColorList.getMainViews();
      this.shoColorList.currentView=sho!=null && sho.image.isColor &&
         P.ids.every(function(id){return id==sho.id;}) ? sho : null;
      var rgb=findView(P.rgbIds[0]);
      this.rgbLists[3].getMainViews();
      this.rgbLists[3].currentView=rgb!=null && rgb.image.isColor &&
         P.rgbIds.every(function(id){return id==rgb.id;}) ? rgb : null;
   }
   finally { this.updating = previous; }
   this.updateSourceMetadata();
   this.updateContinuumActions();
   if ( changed ) this.invalidateSourcePreview();
}

assignReferenceView(channel,view)
{
   var id="";
   if ( view!=null && !view.isNull )
   {
      view=view.window.mainView;
      var image=view.image, channels=image.numberOfNominalChannels;
      if ( !supportedSourceImage(image) || (channel==3 && channels!=3) )
         throw new Error(channel==3?tr("Choisir une image RVB à trois canaux.","Select a three-channel RGB image."):
                                    tr("Choisir une image mono ou RVB réelle.","Select a real mono or RGB image."));
      id=view.id;
   }
   if ( channel==3 ) P.rgbIds=[id,id,id];else P.rgbIds[channel]=id;
}

assignSHOView(view)
{
   var id="";
   if ( view!=null && !view.isNull )
   {
      view=view.window.mainView;
      if ( !supportedSourceImage(view.image) || view.image.numberOfNominalChannels!=3 )
         throw new Error(tr("Choisir une image SHO couleur à trois canaux.","Select a three-channel color SHO image."));
      id=view.id;
   }
   P.ids=[id,id,id];
}

setSHOView(view)
{
   if ( this.sourceIOBusy() ) return;
   var before=P.ids.join("\n");
   this.assignSHOView(view);
   this.refreshSourceLists();
   if ( before!=P.ids.join("\n") ) this.invalidateSourcePreview();
}

setReferenceView(channel,view)
{
   if ( this.sourceIOBusy() ) return;
   var before=P.rgbIds.join("\n");
   this.assignReferenceView(channel,view);
   this.refreshSourceLists();
   if ( before!=P.rgbIds.join("\n") ) this.invalidateSourcePreview();
}

setSourceView( index, view )
{
   if ( this.sourceIOBusy() ) return false;
   if ( view != null && !view.isNull && !view.isMainView ) view = view.window.mainView;
   var id = view == null || view.isNull ? "" : view.id;
   var problem = sourceAssignmentProblem(id == "" ? null : view,index,P.ids);
   if ( problem ) throw new Error(problem);
   var changed = P.ids[index] != id;
   P.ids[index] = id;
   this.refreshSourceLists();
   if ( changed ) this.invalidateSourcePreview();
   return changed;
}

clearSourceAssignments()
{
   if ( this.sourceIOBusy() ) return;
   P.ids = ["","",""];
   if ( P.operation==1 ) P.rgbIds=["","",""];
   this.refreshSourceLists();
   this.invalidateSourcePreview();
}

recordSourceReport( lines, assigned )
{
   this.sourceReportLines = lines.slice();
   this.sourceReportSummary = format(tr("%d attribution(s) effectuée(s).","%d assignment(s) made."),assigned);
   this.sourceDetailsButton.enabled = lines.length > 0;
   this.sourceInfoLabel.text = this.sourceCountText() + " · " + assigned + tr(" nouvelle(s)"," new");
   this.sourceInfoLabel.toolTip = sourceHtml(this.sourceReportSummary) + "<br/>" + tr("Bilan : détails du dernier chargement.","Report: details of the last load.");
   console.writeln(TITLE + " " + VERSION + " - " + this.sourceReportSummary + "\n" + lines.join("\n"));
}

assignSourceCandidate(window,lines)
{
   if(window==null||window.isNull)return 0;
   var label=sourceWindowLabel(window),image=window.mainView.image;
   if(sourceIsAuxiliary(window)||/^SHO_Luminance_(Mean|Lighten|Screen|PowerMean|Multiscale)\d*$/.test(window.mainView.id)||
      /^(SII|Ha|OIII)_Continuum\d*$/.test(window.mainView.id))
   {
      lines.push(label+tr(" : carte ou résultat ignoré."," : map or generated result skipped."));return 0;
   }
   if(image.isColor||image.numberOfNominalChannels!=1)
   {
      lines.push(label+tr(" : image couleur ignorée ; une source monochrome est requise."," : color image skipped; a monochrome input is required."));return 0;
   }
   var view=window.mainView;
   if(P.ids.indexOf(view.id)>=0 || (P.operation==1 && P.rgbIds.indexOf(view.id)>=0))return 0;
   var identity=sourceIdentity(window),index=identity.index;
   if(index<0)
   {
      lines.push(label+tr(" : filtre inconnu ou ambigu, attribution manuelle."," : unknown or ambiguous filter, assign manually."));return 0;
   }
   var broadband=index>=3;
   if(broadband && P.operation!=1)return 0;
   var slot=broadband?index-3:index;
   var ids=broadband?P.rgbIds:P.ids;
   var name=sourceSlotLabel(index);
   if(findView(ids[slot])!=null)
   {
      lines.push(label+" -> "+name+tr(" : emplacement occupé, conservé."," : occupied slot kept."));return 0;
   }
   if(broadband)
   {
      if(!supportedSourceImage(image))
      {
         lines.push(label+tr(" : référence incompatible."," : incompatible reference."));return 0;
      }
      this.assignReferenceView(slot,view);
   }
   else
   {
      var problem=sourceAssignmentProblem(view,index,P.ids);
      if(problem){lines.push(label+" : "+problem);return 0;}
      P.ids[index]=view.id;
   }
   lines.push(label+" -> "+name+" ("+identity.evidence+")");
   return 1;
}

runSourceImport( paths, targetIndex )
{
   if ( this.sourceIOBusy() ) return;
   var before = P.ids.concat(P.rgbIds).join("\n"), lines = [], assigned = 0;
   this.timer.stop();
   this.loadingSources = true;
   this.busy = true;
   this.enabled = false;
   try
   {
      if ( paths == null )
      {
         for ( var window of ImageWindow.windows ) assigned += this.assignSourceCandidate(window,lines);
      }
      else for ( var path of paths )
      {
         try
         {
            var opened = sourceWindowsForPath(path);
            SOURCE_IO.directory = File.extractDirectory(path) + "/";
            if ( opened.reused ) lines.push(path + tr(" : fichier déjà ouvert, réutilisé."," : already open, reused."));
            if ( targetIndex < 0 )
               for ( var window of opened.windows ) assigned += this.assignSourceCandidate(window,lines);
            else
            {
               var eligible = opened.windows.filter(function(w) { return w != null && !w.isNull && !sourceIsAuxiliary(w); });
               if ( eligible.length != 1 )
                  throw new Error(tr("Le fichier contient plusieurs images principales ou aucune : choisir une vue dans la liste.","The file contains several main images or none: choose a view from the list."));
               var view = eligible[0].mainView;
               if ( targetIndex<3 )
               {
                  var problem=sourceAssignmentProblem(view,targetIndex,P.ids);
                  if ( problem ) throw new Error(problem);
                  P.ids[targetIndex]=view.id;
               }
               else if ( targetIndex==7 ) this.assignSHOView(view);
               else this.assignReferenceView(targetIndex-3,view);
               ++assigned;
               var name=sourceSlotLabel(targetIndex);
               lines.push(sourceWindowLabel(eligible[0])+" -> "+name+tr(" (choix manuel)"," (manual selection)"));
            }
         }
         catch ( e ) { lines.push(path + " : " + errText(e)); }
      }
   }
   finally
   {
      this.loadingSources = false;
      this.busy = false;
      this.enabled = true;
      this.refreshSourceLists();
      if ( P.ids.concat(P.rgbIds).join("\n") != before ) this.invalidateSourcePreview();
   }
   if ( lines.length == 0 ) lines.push(tr("Aucune nouvelle attribution.","No new assignment."));
   this.recordSourceReport(lines,assigned);
}

chooseSourceFiles( targetIndex )
{
   if ( this.sourceIOBusy() ) return;
   var picker = new OpenFileDialog;
   picker.caption=TITLE+" - "+(targetIndex<0?tr("Ouvrir des sources","Open sources"):
      sourceSlotLabel(targetIndex));
   picker.multipleSelections = targetIndex < 0;
   picker.loadImageFilters();
   if ( SOURCE_IO.directory ) picker.initialPath = SOURCE_IO.directory;
   if ( !picker.execute() ) return;
   var paths = targetIndex < 0 ? (picker.filePaths || picker.fileNames) : [picker.filePath || picker.fileName];
   this.runSourceImport(paths,targetIndex);
}

assignOpenSourceViews()
{
   this.runSourceImport(null,-1);
}

showSourceReport()
{
   var report = new Dialog;
   report.windowTitle = TITLE + tr(" - Bilan des sources"," - Source report");
   var summary = new Label(report);
   summary.text = this.sourceReportSummary;
   var content = new TextBox(report);
   content.readOnly = true;
   content.text = this.sourceReportLines.join("\n");
   content.setScaledMinSize(760,360);
   var close = new PushButton(report);
   close.text = tr("Fermer","Close");
   close.onClick = function() { report.ok(); };
   var buttons = new HorizontalSizer;
   buttons.addStretch();
   buttons.add(close);
   report.sizer = new VerticalSizer;
   report.sizer.margin = 8;
   report.sizer.spacing = 6;
   report.sizer.add(summary);
   report.sizer.add(content,100);
   report.sizer.add(buttons);
   report.adjustToContents();
   report.execute();
}


commitEdits()
{
   if ( P.operation==1 )
   {
      for ( var row of this.continuumControls ) { if ( row.amount.enabled ) row.amount.evaluate(); }
      if ( this.continuumPreserve.enabled ) this.continuumPreserve.evaluate();
   }
   else this.commitSHOEdits();
   this.stfTargetControl.evaluate();P.stfTargetMedian=stfTargetValue(this.stfTargetControl.value);
   this.histStartControl.evaluate();
   this.setHistogramViewport(P.histZoomIndex,(this.histStartControl.value-this.histogramMinimum)/(this.histogramMaximum-this.histogramMinimum));
}

commitSHOEdits()
{
   for(var s=0;s<3;++s)
   {
      this.weightControls[s].evaluate();
      activeWeights()[s]=Math.round(clamp(this.weightControls[s].value,0,P.combination==2?100:300)*10)/1000;
   }
   if(P.combination==POWER_MEAN)
   {
      this.powerExponentControl.evaluate();
      P.powerExponent=powerExponentValue(this.powerExponentControl.value);
   }
   this.floorTargetControl.evaluate();
   P.histFloorTarget=Math.round(clamp(this.floorTargetControl.value,0,0.5)*10000)/10000;
   for(var s=0;s<3;++s)
   {
      this.sourceFloorControls[s].evaluate();P.footTargets[s]=Math.round(clamp(this.sourceFloorControls[s].value,0,0.5)*10000)/10000;
   }
   this.updateFormula();
}

runBusy( callback )
{
   if(this.busy)return;
   var wasScheduled=this.timer.isRunning;
   this.timer.stop();this.previewPending=false; this.busy=true; this.enabled=false;
   var completed=false;
   try { callback();completed=true; }
   catch(e) { this.statusLabel.text=errText(e); showError(this,errText(e)); }
   finally
   {
      this.enabled=true;this.busy=false;
      if ( completed && wasScheduled && this.previewDirty && P.previewAuto ) this.schedulePreview();
   }
}

invalidatePreview()
{
   if(this.timer)this.timer.stop(); CACHE=null; this.lastMix=null;this.previewPending=false;
   this.previewDirty=true;
   this.continuumCache={};this.continuumPSFCache={};this.continuumPrepared=false;this.lastContinuum=null;
   if(this.previewBox)this.previewBox.setBitmap(null);
   if(this.histControl)this.histControl.setData([new Uint32Array(HIST_BINS)]);
   if(this.histControl)
   {
      this.histogramMinimum=0;this.histogramMaximum=1;this.histControl.setDomain(0,1);
      this.setHistogramViewport(P.histZoomIndex,P.histStart);
   }
   if(this.clipLabel)this.clipLabel.text=tr("Aucun aperçu à jour.","No current preview.");
   if(this.statusLabel)this.statusLabel.text=P.previewAuto ?
      tr("Sources ou résolution modifiées : préparer / rafraîchir.","Sources or resolution changed: prepare / refresh.") :
      this.manualPreviewMessage();
}

preparePreview(force)
{
   var self=this;
   this.runBusy(function()
   {
      self.commitEdits();
      if ( force!==false ) self.invalidatePreview();
      try
      {
         if ( P.operation==1 ) self.continuumPrepared=true;
         else buildPreviewCache(self,force!==false);
         self.renderPreview();
      }
      catch ( e ) { self.clearPreviewResult();throw e; }
   });
}

manualPreviewMessage()
{
   return tr("Aperçu en attente. Cliquer sur Actualiser.","Preview pending. Click Update.");
}

previewPrepared()
{
   return P.operation==1?this.continuumPrepared:CACHE!=null;
}

schedulePreview()
{
   if(this.updating)return;
   this.previewDirty=true;
   if(this.busy){this.previewPending=true;return;}
   this.timer.stop();
   if ( !P.previewAuto )
   {
      this.statusLabel.text=this.manualPreviewMessage();
      return;
   }
   if ( !this.previewPrepared() )
   {
      this.statusLabel.text=tr("Préparer l'aperçu pour activer le réglage interactif.","Prepare the preview to enable interactive adjustments.");
      return;
   }
   this.timer.start();
}

renderPreview()
{
   if ( P.operation==1 )
   {
      if ( !this.continuumPrepared ) return;
      var pair=continuumPair(P.continuumView), preview=continuumPreview(this,pair);
      var source=preview.source,original=!pair.enabled || this.continuumDisplay.currentItem==1;
      var display=source.display;
      if ( !original && !P.continuumFixedSTF && pair.percent>0 )
      {
         if ( !preview.display ) preview.display=continuumDisplayData(preview.corrected,preview.correctedMin,preview.correctedMax);
         display=preview.display;
      }
      var stf=monoDisplaySTF(display.values,display,P.continuumOpenShadows),values=original?source.data:preview.corrected;
      this.previewBox.setBitmap(renderMonoBitmap(preview.ww,preview.wh,values,stf,display.transform));
      this.updateSelectedHistogram();
      this.statusLabel.text=SOURCE_NAMES[pair.line]+" — "+(original?tr("Original","Original"):tr("Corrigé","Corrected"))+
         (pair.enabled?format(" · %.1f %%",pair.percent):tr(" · soustraction désactivée"," · subtraction disabled"))+
         format(tr(" · aperçu %d × %d"," · preview %d × %d"),preview.ww,preview.wh);
      if ( preview.match ) this.statusLabel.text+="\n"+continuumPSFLabel(pair,preview.match);
      this.previewDirty=false;
      this.previewPending=false;
      return;
   }
   if(CACHE==null)return;
   var start=Date.now(),key=luminanceDataKey(),mix=this.lastMix;
   if(mix==null||mix.cacheReference!==CACHE||mix.dataKey!==key)
   {
      mix=mixReduced(CACHE);mix.cacheReference=CACHE;mix.dataKey=key;
   }
   this.previewBox.setBitmap(previewBitmap(CACHE,mix));this.lastMix=mix;this.updateSelectedHistogram();
   this.statusLabel.text=format(tr("Aperçu %d × %d — %.2f s","Preview %d × %d — %.2f s"),CACHE.ww,CACHE.wh,(Date.now()-start)/1000);
   if(footCorrectionEnabled())
   {
      var feet=mix.floorCorrection.effectiveTargets;
      var footLabels=[];
      for(var s=0;s<3;++s)footLabels.push(SOURCE_NAMES[s]+" "+(feet[s]==null?"—":feet[s].toFixed(5)));
      this.statusLabel.text+=tr(" — pieds effectifs : "," — effective feet: ")+footLabels.join(" / ")+
         (mix.floorCorrection.guarded?tr(" (protection minima)"," (minimum guard)"):"");
   }
   if(mix.displayTransform && mix.displayTransform.applied)
      this.statusLabel.text+=format(tr(" — affichage remis à l'échelle : ajout %.5f, ×%.5f"," — display rescaled: addition %.5f, ×%.5f"),mix.displayTransform.addition,mix.displayTransform.scale);
   if(CACHE.step>1 && (P.combination==1 || P.combination==2 || isNonlinearPowerMean()))
      this.statusLabel.text+=tr(" — estimation sur sources réduites."," — estimate from reduced sources.");
   if(CACHE.step>1 && P.combination==MULTISCALE)
      this.statusLabel.text+=tr(" — les détails fins sont estimés sur les sources réduites."," — fine detail is estimated from reduced sources.");
   this.previewDirty=false;
   this.previewPending=false;
}

clearPreviewResult()
{
   this.previewDirty=true;
   this.previewBox.setBitmap(null);this.lastMix=null;this.lastContinuum=null;
   if ( P.operation==1 ) this.updateSelectedHistogram();
   else this.histControl.setData([new Uint32Array(HIST_BINS)]);
   this.clipLabel.text=tr("Aperçu non valide.","Invalid preview.");
}

refreshPreview()
{
   if(this.busy || !this.previewPrepared())return;
   this.busy=true;this.previewPending=false;this.timer.stop();
   try { this.renderPreview(); }
   catch(e)
   {
      // A previous bitmap must not be presented as the result of invalid weights.
      this.clearPreviewResult();
      this.statusLabel.text=errText(e);
   }
   finally {this.busy=false;if(this.previewPending){this.previewPending=false;this.schedulePreview();}}
}

setWeights( values )
{
   var target=activeWeights();
   this.updating=true;
   try
   {
      for(var s=0;s<3;++s)
      {
         target[s]=clamp(values[s],0,P.combination==2?1:3);
         this.weightControls[s].setValue(target[s]*100);
      }
   }
   finally { this.updating=false; }
   this.updateFormula(); this.schedulePreview();
}

updateFormula()
{
   var presets=activePresets(), values=activeWeights(), preset = presets.length;
   for(var p=0;p<presets.length;++p)
      if(presets[p].every(function(w,s){return Math.abs(w-values[s])<1e-9;})){preset=p;break;}
   this.presetCombo.currentItem=preset; this.presetButton.enabled=preset<presets.length;
   try
   {
      if(P.combination==MULTISCALE)
      {
         var bands=fusionWeights(), labels=fusionBandLabels();
         var shares="SII %.1f %% · Ha %.1f %% · OIII %.1f %%";
         this.formulaLabel.text=labels[0]+" : "+format(shares,100*bands.fine[0],100*bands.fine[1],100*bands.fine[2])+"\n"+
            labels[1]+" : "+format(shares,100*bands.broad[0],100*bands.broad[1],100*bands.broad[2]);
         return;
      }
      var w=weightsForCalculation();
      if(P.combination==1)this.formulaLabel.text=format("L = max(%.3f SII ; %.3f Ha ; %.3f OIII)",w[0],w[1],w[2]);
      else if(P.combination==2)this.formulaLabel.text=format("L = 1 − (1 − %.3f SII)(1 − %.3f Ha)(1 − %.3f OIII)",w[0],w[1],w[2]);
      else if(P.combination==POWER_MEAN)this.formulaLabel.text=format("L = (%.3f × SII^p + %.3f × Ha^p + %.3f × OIII^p)^(1/p)",w[0],w[1],w[2]);
      else this.formulaLabel.text=P.normalizeWeights ?
         format(tr("Contributions : SII %.2f %% · Ha %.2f %% · OIII %.2f %%","Contributions: SII %.2f%% · Ha %.2f%% · OIII %.2f%%"),100*w[0],100*w[1],100*w[2]) :
         format("L = %.3f SII + %.3f Ha + %.3f OIII",w[0],w[1],w[2]);
   }
   catch(e) { this.formulaLabel.text=errText(e); }
}

updateCombinationControls()
{
   var wasUpdating=this.updating;this.updating=true;
   try
   {
      var screen=P.combination==2, limit=screen?100:300, values=activeWeights();
      this.combinationCombo.currentItem=P.combination;
      for(var s=0;s<3;++s)
      {
         var control=this.weightControls[s];
         control.setRange(0,limit);control.slider.setRange(0,limit*10);control.setValue(values[s]*100);
         control.toolTip=screen ? tr("Opacité de 0 à 100 %. Zéro exclut la source. Les pixels de la source doivent être dans [0,1].","Opacity from 0 to 100%. Zero excludes the source. Source pixels must be in [0,1].") :
            (P.combination==1 ? tr("Gain de 0 à 300 %, appliqué avant de prendre le maximum. Zéro exclut la source.","Gain from 0 to 300%, applied before taking the maximum. Zero excludes the source.") :
            tr("Poids de 0 à 300 %. Zéro exclut la source.","Weight from 0 to 300%. Zero excludes the source."));
      }
      this.normalizeCheck.enabled=P.combination==0;this.normalizeCheck.checked=P.normalizeWeights;
      this.normalizeCheck.visible=P.combination!=POWER_MEAN && P.combination!=MULTISCALE;
      this.powerExponentControl.visible=P.combination==POWER_MEAN;
      this.powerExponentControl.setValue(P.powerExponent);
      this.fusionOptions.visible=P.combination==MULTISCALE;
      this.fusionBandCombo.currentItem=P.fusionBand;
      this.fusionScaleCombo.currentItem=P.fusionScaleIndex;
      this.combinationHelp.text=[
         tr("Poids relatifs ; désactiver la normalisation pour une somme directe.","Relative weights; disable normalization for a direct sum."),
         tr("Gains avant maximum. Aucune division par la somme des poids.","Gains before maximum. No division by the weight sum."),
         tr("Opacités indépendantes. Sources dans [0,1] ; aucun écrêtage des entrées.","Independent opacities. Sources in [0,1]; no input clipping."),
         tr("Poids relatifs normalisés. p = 1 : moyenne ; p = 2 : RMS. Plus p augmente, plus les valeurs fortes dominent.",
            "Normalized relative weights. p = 1: mean; p = 2: RMS. Higher p gives brighter values more influence."),
         tr("Les poids de chaque bande sont normalisés.", "Weights are normalized within each band.")
      ][P.combination];
      this.presetCombo.clear();
      var labels=screen ? ["100 / 100 / 100", "50 / 100 / 50", "33.3 / 100 / 33.3", "0 / 100 / 100"] :
         [tr("Égal : 1 / 1 / 1","Equal: 1 / 1 / 1"),"Ha ×2 : 1 / 2 / 1","Ha ×3 : 1 / 3 / 1","HO : 0 / 1 / 1"];
      labels=labels.concat([tr("SII seule","SII only"),tr("Ha seule","Ha only"),tr("OIII seule","OIII only"),tr("Personnalisé","Custom")]);
      for(var label of labels)this.presetCombo.addItem(label);
   }
   finally {this.updating=wasUpdating;}
   this.updateFormula();
}

setHistogramViewport( index, start )
{
   P.histZoomIndex=clamp(Math.round(index),0,HIST_ZOOMS.length-1);
   P.histStart=clamp(safeNumber(start,0),0,1-1/HIST_ZOOMS[P.histZoomIndex]);
   this.histZoomCombo.currentItem=P.histZoomIndex;
   var minimum=this.histogramMinimum,span=this.histogramMaximum-minimum;
   this.histStartControl.setRange(minimum,minimum+(1-1/HIST_ZOOMS[P.histZoomIndex])*span);
   this.histStartControl.setValue(minimum+P.histStart*span);
   this.histStartControl.enabled=P.histZoomIndex>0;
   this.histControl.setViewport(HIST_ZOOMS[P.histZoomIndex],P.histStart);
}

updateSelectedHistogram()
{
   if ( P.operation==1 )
   {
      var preview=this.lastContinuum, label=SOURCE_NAMES[preview?preview.line:P.continuumView];
      var histogram=preview?continuumHistogram(preview):null;
      this.histGroup.title=label+tr(" · Histogramme DATA signé"," · Signed DATA histogram");
      this.histogramMinimum=histogram?histogram.minimum:0;
      this.histogramMaximum=histogram?histogram.maximum:1;
      this.histControl.setDomain(this.histogramMinimum,this.histogramMaximum);
      this.histControl.setData(histogram?histogram.hist:[new Uint32Array(HIST_BINS)],[0xffc7c7c7,0xff69c8ff],
         preview?(preview.enabled?[tr("Original","Original"),tr("Corrigé","Corrected")]:[tr("Original","Original")]):[]);
      this.setHistogramViewport(P.histZoomIndex,P.histStart);
      this.clipLabel.text=preview ? (!preview.enabled?tr("Soustraction désactivée pour cette raie.","Subtraction disabled for this line."):
         format(tr("Corrigé sous zéro : %.2f %% de l’aperçu%s","Corrected below zero: %.2f%% of the preview%s"),
                100*preview.negative/preview.corrected.length,preview.step>1?tr(" réduit"," (reduced)"):"")) :
         tr("Préparer l’aperçu pour afficher l’histogramme.","Prepare the preview to display the histogram.");
      if ( preview && preview.background.mode )
         this.clipLabel.text+="\n"+continuumBackgroundLabel(preview.background)+
            format(tr(" · brut sous zéro %.2f %%"," · raw below zero %.2f%%"),100*preview.rawNegative/preview.corrected.length);
      return;
   }
   var labels=[tr("Luminance finale","Final luminance"),"Ha","OIII","SII","SII + Ha + OIII",tr("SHO + finale","SHO + final")];
   this.histGroup.title=tr("Histogramme — ","Histogram — ")+labels[P.histView]+tr(" (avant STF)"," (before STF)");
   var histogram=selectedHistogram(CACHE,this.lastMix,P.histView);
   this.histogramMinimum=histogram.minimum;this.histogramMaximum=histogram.maximum;
   this.histControl.setDomain(histogram.minimum,histogram.maximum);this.histControl.setData(histogram.hist,histogram.colors,histogram.labels);
   this.setHistogramViewport(P.histZoomIndex,P.histStart);
   if(!histogram.available)
   {
      this.clipLabel.text=CACHE==null?tr("Préparer l'aperçu pour afficher l'histogramme.","Prepare the preview to display the histogram."):
         labels[P.histView]+tr(" : source non disponible pour cet aperçu.",": source unavailable in this preview.");
      return;
   }
   if(histogram.overlay)
   {
      this.clipLabel.text=tr("Sources avant poids","Sources before weights")+
         (histogram.includeFinal?tr(" ; finale après remise à l'échelle","; final after range normalization"):"");
      if(histogram.missing.length)this.clipLabel.text+=tr(" — absentes : "," — missing: ")+histogram.missing.join(", ");
      if(histogram.inactiveSources.length)this.clipLabel.text+=tr(" — poids nul, brutes : "," — zero weight, raw: ")+histogram.inactiveSources.join(", ");
      return;
   }
   var prefix=P.histView==0?tr("Mélange avant remise à l'échelle","Mix before range normalization"):
      labels[P.histView]+(histogram.inactive?tr(" — poids nul, source brute"," — zero weight, raw source"):tr(" — avant poids"," — before weights"));
   this.clipLabel.text=prefix+format(" : < 0 : %.4f %% | > 1 : %.4f %%",100*histogram.low/histogram.n,100*histogram.high/histogram.n);
}

updateFootControls()
{
   this.footCheck.enabled=!P.separateFootTargets;
   this.floorTargetControl.enabled=P.alignHistogramFoot && !P.separateFootTargets;
   this.advancedCheck.text=tr("Réglages avancés","Advanced settings")+
      (P.separateFootTargets?tr(" (pieds séparés)"," (separate feet)"):"");
   this.advancedGroup.visible=P.operation==0 && P.showAdvanced;
   this.copyFootButton.enabled=P.separateFootTargets;
   for(var s=0;s<3;++s)this.sourceFloorControls[s].enabled=P.separateFootTargets;
}

updateSTFControls()
{
   this.shoDisplaySource.visible=this.stfCheck.visible=P.operation==0;
   if ( P.operation==1 )
   {
      this.sourceModeCombo.currentItem=0;
      this.sourceModeCombo.enabled=false;
      this.stfCheck.checked=true;
      this.stfCheck.enabled=false;
      this.stfTargetControl.enabled=true;
      return;
   }
   this.sourceModeCombo.currentItem=P.sourceMode;
   this.sourceModeCombo.enabled=true;
   if(P.sourceMode!=0)P.useSTF=false;
   this.stfCheck.checked=P.useSTF;
   this.stfCheck.enabled=P.sourceMode==0;
   this.stfTargetControl.enabled=displaySTFEnabled();
}

refreshControls()
{
   this.updating=true;
   try
   {
      this.updateCombinationControls();this.sourceModeCombo.currentItem=P.sourceMode;
      this.normalizeCheck.checked=P.normalizeWeights;
      this.footCheck.checked=P.alignHistogramFoot;this.floorTargetControl.setValue(P.histFloorTarget);
      this.advancedCheck.checked=P.showAdvanced;this.separateFeetCheck.checked=P.separateFootTargets;
      for(var s=0;s<3;++s)this.sourceFloorControls[s].setValue(P.footTargets[s]);
      this.updateFootControls();
      this.stfTargetControl.setValue(P.stfTargetMedian);this.updateSTFControls();
      this.qualityCombo.currentItem=P.previewSizeIndex; this.histScaleCombo.currentItem=P.histScale;
      this.previewUpdateCombo.currentItem=previewUpdateItem();
      this.timer.interval=P.previewDelay;
      this.histControl.setScale(P.histScale); this.setHistogramViewport(P.histZoomIndex,P.histStart);
      this.histViewCombo.currentItem=P.histView;this.updateOperation();
   }
   finally { this.updating=false; }
   this.updateFormula();
}
};

function captureMono(dialog) {
   return {width:dialog.width,height:dialog.height,preset:dialog.presetCombo.currentItem,
            sourceReportLines:dialog.sourceReportLines.slice(),sourceReportSummary:dialog.sourceReportSummary,
            continuumCache:dialog.continuumCache,continuumPSFCache:dialog.continuumPSFCache,continuumPrepared:dialog.continuumPrepared,
            continuumMeasurementIds:dialog.continuumMeasurementIds,
            lastContinuum:dialog.lastContinuum,continuumDisplay:dialog.continuumDisplay.currentItem,
            lastMix:dialog.lastMix,bitmap:dialog.previewBox.bitmap,previewDirty:dialog.previewDirty,
            fit:dialog.previewBox.fit,zoom:dialog.previewBox.zoom,x:dialog.previewBox.horizontalScrollPosition,y:dialog.previewBox.verticalScrollPosition};
}
function restoreMono(dialog,state) {
         if(state!=null)
         {
            dialog.sourceReportLines=state.sourceReportLines||[];dialog.sourceReportSummary=state.sourceReportSummary||"";
            dialog.sourceDetailsButton.enabled=dialog.sourceReportLines.length>0;
            dialog.continuumMeasurementIds=state.continuumMeasurementIds;

            dialog.presetCombo.currentItem=state.preset;
            if ( P.operation==1 )
            {
               dialog.continuumCache=state.continuumCache;
               dialog.continuumPSFCache=state.continuumPSFCache;
               dialog.continuumPrepared=state.continuumPrepared;
               dialog.lastContinuum=state.lastContinuum;
               dialog.continuumDisplay.currentItem=state.continuumDisplay;
            }
            dialog.lastMix=state.lastMix;
            dialog.previewDirty=state.previewDirty;
            if ( state.bitmap!=null )
            {
               dialog.previewBox.setBitmap(state.bitmap);
               dialog.updateSelectedHistogram();
               dialog.statusLabel.text=!P.previewAuto&&state.previewDirty ? dialog.manualPreviewMessage() :
                  tr("Aperçu prêt.","Preview ready.");
               dialog.previewBox.fit=state.fit;dialog.previewBox.zoom=state.zoom;
               if(state.fit)dialog.previewBox.zoomFit(); else dialog.previewBox.updateRange();
               dialog.previewBox.horizontalScrollPosition=state.x; dialog.previewBox.verticalScrollPosition=state.y;
            }
            if ( dialog.previewDirty && P.previewAuto && dialog.previewPrepared() ) dialog.schedulePreview();
         }

}
return {load:loadSettings, save:saveSettings, state:function(){return P;}, key:INSTANCE_KEY,
         clear:function(){CACHE=null;}, panel:function(host){return new LuminanceDialog(host);},
         capture:captureMono,restore:restoreMono,render:fullRender,estimate:estimateContinuum,layers:renderContinuumLayers,
         osc:{panel:host=>new OscPanel(host),load:oscLoad,save:oscSave,state:()=>oscP,
            export:()=>Parameters.set(oscKey,JSON.stringify(oscP))}};
})();

function suiteExport(section) {
   Parameters.set(suiteSectionKey,String(section));
   suiteMono.osc.export();
   for(var m of [suiteRGB,suiteMono]) Parameters.set(m.key,JSON.stringify(m.state()));
}
function suiteInitialSection() {
   var instance=Parameters.isGlobalTarget||Parameters.isViewTarget;
   var saved=instance&&Parameters.has(suiteSectionKey)?Parameters.getString(suiteSectionKey):
      instance&&Parameters.has(suiteRGB.key)?"0":
      instance&&Parameters.has(suiteMono.key)?String(1+suiteMono.state().operation):
      suiteRead("section");
   return saved==="3"?3:saved==="1"?1:saved==="2"?2:0;
}
// Seed empty groups on first crossing only. Never replace an assigned group,
// and never send a color SHO composite to the RGB mixer's monochrome slots.
function suiteSeed(toRGB) {
   var r=suiteRGB.state(),m=suiteMono.state();
   function seed(dest,start,src,offset,monoOnly) {
      if(dest.slice(start,start+3).some(function(id){return !!id;}))return;
      for(var i=0;i<3;++i){
         var id=src[offset+i];if(!id)continue;
         var v=View.viewById(id);
         if(v&&!v.isNull&&(!monoOnly||!v.image.isColor))dest[start+i]=id;
      }
   }
   if(toRGB){seed(r.ids,0,m.ids,0,true);seed(r.ids,3,m.rgbIds,0,false);}
   else{seed(m.ids,0,r.ids,0,false);seed(m.rgbIds,0,r.ids,3,false);}
}
var SuiteWindow=class extends Dialog {
constructor(section,visited,restore) {
   super();
   this.windowTitle="SHORGB-AIP "+suiteVersion;
   this.section=section;
   this.switching=true;
   this.visited=visited;
   var self=this;
   this.rgb=suiteRGB.panel(this);
   this.mono=suiteMono.panel(this);
   this.osc=suiteMono.osc.panel(this);
   this.active=section==3?this.osc:section==0?this.rgb:this.mono;
   this.sizer=new VerticalSizer;
   this.sizer.margin=this.sizer.spacing=0;
   this.sizer.add(this.rgb,100);
   this.sizer.add(this.mono,100);
   this.rgb.visible=section==0;
   this.sizer.add(this.osc,100);
   this.mono.visible=section==1||section==2;
   this.osc.visible=section==3;
   this.setScaledMinSize(1320,900);
   this.adjustToContents();
   this.resize(this.logicalPixelsToPhysical(1320),this.logicalPixelsToPhysical(984));
   if(restore) {
      this.resize(restore.width,restore.height);
      if(section==0)this.rgb.restoreInterfaceState(restore.state);
      else if(section==3){
         this.osc.items=restore.state;
         if(this.osc.items.some(Boolean)){this.osc.display();this.osc.status.text=suiteMono.state().language=="en"?"Comparison ready.":"Comparaison prête.";}
      } else suiteMono.restore(this.mono,restore.state);
   }
   this.rgb.compactSize={width:this.width,height:this.height};
   this.onClose=function(){return !self.switching&&!self.active.sourceIOBusy();};
   this.switching=false;
}
commitActive() {
   if(this.active===this.rgb)this.rgb.captureEdits();
   else this.active.commitEdits();
   if(this.active.timer)this.active.timer.stop();
}
selectSection(index) {
   if(this.switching||index==this.section||index<0||index>3||this.active.updating||this.active.sourceIOBusy())return;
   this.switching=true;
   try {
      this.commitActive();
      var side=index==3?2:index==0?0:1, next=[this.rgb,this.mono,this.osc][side];
      if(!this.visited[side]){if(side<2)suiteSeed(!side);this.visited[side]=true;}
      if(side==1 && suiteMono.state().operation!=index-1) {
         suiteMono.state().operation=index-1;
         this.mono.invalidatePreview();
         this.mono.updateOperation();
      }
      if(next!==this.active) {
         next.refreshSourceLists();
         next.sectionTabs.currentPageIndex=index;
         this.active.visible=false;
         next.visible=true;
         this.active=next;
      }
      this.section=index;
      if(next.previewDirty && (side?suiteMono:suiteRGB).state().previewAuto)next.schedulePreview();
   } finally { this.switching=false; }
}
releasePanels() {
   this.osc.redraw.stop();this.osc.redraw.onTimeout=null;this.osc.sectionTabs.onPageSelected=null;this.osc.items=[];this.osc.boxes.forEach(b=>b.setBitmap(null));
   for(var pane of [this.rgb,this.mono]){
      pane.timer.stop();pane.timer.onTimeout=null;
      pane.previewBox.setBitmap(null);pane.lastMix=null;
      pane.sectionTabs.onPageSelected=null;
   }
   this.mono.continuumCache={};this.mono.continuumPSFCache={};this.mono.lastContinuum=null;
}
};
function suiteMain() {
   suiteRGB.load();suiteMono.load();suiteMono.osc.load();
   var section=suiteInitialSection(),visited=[section==0,section==1||section==2,section==3],restore=null;
   var lang=(section==0?suiteRGB:suiteMono).state().language;
   try {
      for(;;) {
         suiteRGB.state().language=suiteMono.state().language=lang;
         if(section==1||section==2)suiteMono.state().operation=section-1;
         var host=new SuiteWindow(section,visited,restore);
         restore=null;
         try {
            host.execute();
            host.commitActive();
            section=host.section;
            if(!host.active.relaunch)break;
            lang=(section==0?suiteRGB:suiteMono).state().language;
            restore={width:host.width,height:host.height,state:section==3?host.osc.items:section==0?host.rgb.relaunchState:suiteMono.capture(host.mono)};
            (section==0?suiteMono:suiteRGB).clear();
         } finally { host.releasePanels(); }
      }
      if(visited[0])suiteRGB.save();
      if(visited[1]||visited[2])suiteMono.save();
      if(visited[2])suiteMono.osc.save();
      Settings.write(suiteRoot+"section",DataType.String,String(section));
   } finally {suiteRGB.clear();suiteMono.clear();}
}
if(typeof SHORGB_SUITE_NO_MAIN=="undefined"||!SHORGB_SUITE_NO_MAIN)suiteMain();
