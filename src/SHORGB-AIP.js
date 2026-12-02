#engine v8

#feature-id    SHORGB_AIP : CCD1024 > SHORGB-AIP
#feature-icon  @script_icons_dir/AIP.svg
#feature-info  Interactive six-source SII/Ha/OIII/R/G/B matrix mixer for PixInsight 1.9.4+. \
   Matrix presets and dynamic FORAXX SHO and HOO palettes with adjustable colors, output gamma with neutral protection, named presets and automatic or manual preview updates. English/French interface.

/*
 * SHORGB-AIP 1.16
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
var VERSION = "1.16";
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
      var language = Settings.read(LANGUAGE_KEY,DataType.String);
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
                             Settings.read( SETTINGS_KEY, DataType.String );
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
      Settings.write( SETTINGS_KEY, DataType.String, JSON.stringify( P ) );
      Settings.write( LANGUAGE_KEY, DataType.String, P.language );
   }
   catch ( e )
   {
   }
}

function exportInstanceParameters()
{
   Parameters.set( INSTANCE_KEY, JSON.stringify( P ) );
}

function personalPresetName( value )
{
   if ( typeof value != "string" ) return "";
   var name = value.trim().normalize("NFC");
   return name.length > 0 && name.length <= 64 && !/[\x00-\x1f\x7f]/.test(name) ? name : "";
}

function readPersonalPresets()
{
   var stored = Settings.read(PERSONAL_PRESETS_KEY,DataType.String);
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
   if ( Settings.write(PERSONAL_PRESETS_KEY,DataType.String,JSON.stringify(presets)) === false )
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

var MixerDialog = class extends Dialog {
constructor()
{
   super();
   var self = this;
   this.windowTitle = TITLE + " " + VERSION;
   this.updating = false;
   this.lastMix = null;
   this.relaunch = false;
   this.relaunchState = null;
   this.rendering = false;
   this.previewRefreshing = false;
   this.previewPending = false;
   this.previewDirty = true;
   this.checkingPreviewRange = false;
   this.onClose = function()
   {
      if ( self.sourceIOBusy() ) return false;
      self.commitBackgroundControls();
      return true;
   };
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
      self.ok();
   };
   var headerRow = new HorizontalSizer;
   headerRow.spacing = 8;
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
         if ( self.updating || self.loadingSources ) return;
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
      self.newInstance();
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
      self.ok();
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
   // Measure the compact layout even when saved preferences open the panel.
   this.advancedGroup.visible = false;
   this.gammaGroup.visible = false;
   this.adjustToContents();
   this.setMinWidth( this.logicalPixelsToPhysical( 1320 ) );
   this.setMinHeight( this.logicalPixelsToPhysical( 820 ) );
   this.compactSize = { width: this.width, height: this.height };
   this.updateAdvancedVisibility();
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
   this.resize( safeNumber( state.windowWidth, this.width ),
                safeNumber( state.windowHeight, this.height ) );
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
   if ( expanded )
      this.compactSize = { width: this.width, height: this.height };
   this.advancedExpanded = expanded;
   this.advancedGroup.visible = expanded;
   this.gammaGroup.visible = expanded;
   if ( expanded )
   {
      this.adjustToContents();
      this.resize( Math.max( this.width, this.compactSize.width ),
                   Math.max( this.height, this.compactSize.height ) );
   }
   else
   {
      // Flexible preview/histogram sizers retain extra space after hiding a
      // child; restore the size measured before expansion explicitly.
      this.resize( this.compactSize.width, this.compactSize.height );
   }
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

function main()
{
   loadSettings();
   CACHE = null;
   var state = null, dialog = null;
   try
   {
      for ( ;; )
      {
         dialog = new MixerDialog;
         if ( state != null ) dialog.restoreInterfaceState(state);
         dialog.execute();
         dialog.timer.stop();
         dialog.timer.onTimeout = null;
         var relaunch = dialog.relaunch;
         state = relaunch ? dialog.relaunchState : null;
         dialog.relaunchState = null;
         dialog.lastMix = null;
         dialog.previewBox.setBitmap(null);
         dialog = null;
         if ( !relaunch ) break;
      }
      saveSettings();
   }
   finally
   {
      if ( dialog != null )
      {
         dialog.timer.stop();
         dialog.timer.onTimeout = null;
         dialog.lastMix = null;
         dialog.previewBox.setBitmap(null);
      }
      CACHE = null;
      state = null;
   }
}

if ( typeof SHORGB_AIP_NO_MAIN == "undefined" || !SHORGB_AIP_NO_MAIN ) main();
