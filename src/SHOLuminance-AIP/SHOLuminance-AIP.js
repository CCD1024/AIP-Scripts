#engine v8

#feature-id SHOLuminance_AIP : CCD1024 > SHOLuminance-AIP
#feature-icon @script_icons_dir/AIP.svg
#feature-info Combine three monochrome SII/Ha/OIII images into a full-resolution synthetic luminance. \
   Weighted mean, Lighten, Screen, power mean and multiscale fusion; linear/nonlinear source selector; live grayscale preview, display-only STF, DATA histogram, FR/EN and process instances.

/*
 * SHOLuminance-AIP 1.02 — Philippe Bernhard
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
var TITLE = "SHOLuminance-AIP", VERSION = "1.02";
var INSTANCE_KEY = "SHOLuminance_AIP_configuration_v01";
var SETTINGS_KEY = "SHOLuminance_AIP/settings_v01";
var LANGUAGE_KEY = "SHOLuminance_AIP/language";
var SOURCE_NAMES = [ "SII", "Ha", "OIII" ];
var HIST_SOURCE_COLORS = [0xffff6b6b,0xff65e08a,0xff67b3ff], HIST_FINAL_COLOR = 0xffeeeeee;
var HIST_BINS = 16384, BLOCK_ROWS = 128;
var PREVIEW_SIZES = [ 1200, 1800, 2400 ];
var HIST_ZOOMS = [ 1, 2, 5, 10, 20 ];
var LEGACY_STF_TARGETS = [ 0.15, 0.25, 0.35 ];
var POWER_MEAN = 3, MAX_POWER_EXPONENT = 8;
var MULTISCALE = 4;
var FUSION_SCALES = [2,4,8,16,32,64];
var PRESETS = [ [1,1,1], [1,2,1], [1,3,1], [0,1,1], [1,0,0], [0,1,0], [0,0,1] ];
var SCREEN_PRESETS = [ [1,1,1], [0.5,1,0.5], [0.333,1,0.333], [0,1,1], [1,0,0], [0,1,0], [0,0,1] ];
var DEFAULTS = {
   language: "fr", ids: ["","",""], weights: [1,1,1], normalizeWeights: true,
   combination: 0, lightWeights: [1,1,1], screenWeights: [1,1,1], powerWeights: [1,1,1],
   powerExponent: 2, detailWeights: [1,1,1], broadWeights: [1,1,1],
   fusionScaleIndex: 3, fusionBand: 0, sourceMode: 0,
   alignHistogramFoot: false, histFloorTarget: 0.0050,
   showAdvanced: false, separateFootTargets: false, footTargets: [0.0050,0.0050,0.0050],
   useSTF: true, stfTargetMedian: 0.25, previewSizeIndex: 0,
   histView: 0, histScale: 1, histZoomIndex: 0, histStart: 0
};
var P = null, CACHE = null;

function tr( french, english ) { return P != null && P.language == "en" ? english : french; }
function cloneDefaults() { return JSON.parse( JSON.stringify( DEFAULTS ) ); }

function loadSettings()
{
   P = cloneDefaults();
   try
   {
      var language = Settings.read( LANGUAGE_KEY, DataType.String );
      if ( language == "fr" || language == "en" ) P.language = language;
      var instance = (Parameters.isGlobalTarget || Parameters.isViewTarget) && Parameters.has(INSTANCE_KEY);
      var text = instance ? Parameters.getString(INSTANCE_KEY) : Settings.read(SETTINGS_KEY,DataType.String);
      if ( !text ) return;
      var o = JSON.parse(text);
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
      P.histScale = clamp(Math.round(safeNumber(o.histScale,1)),0,3);
      P.histView = clamp(Math.round(safeNumber(o.histView,0)),0,5);
      P.histZoomIndex = clamp(Math.round(safeNumber(o.histZoomIndex,0)),0,HIST_ZOOMS.length-1);
      P.histStart = clamp(safeNumber(o.histStart,0),0,1-1/HIST_ZOOMS[P.histZoomIndex]);
   }
   catch ( e ) { console.warningln(TITLE + ": " + errText(e)); }
}

function saveSettings()
{
   Settings.write(SETTINGS_KEY,DataType.String,JSON.stringify(P));
   Settings.write(LANGUAGE_KEY,DataType.String,P.language);
}
function exportInstanceParameters() { Parameters.set(INSTANCE_KEY,JSON.stringify(P)); }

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
   
   this.scale = P.histScale;
   this.zoom = HIST_ZOOMS[P.histZoomIndex];
   this.start = P.histStart;
   this.setMinSize( this.logicalPixelsToPhysical( 390 ), this.logicalPixelsToPhysical( 170 ) );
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
         if ( v.image.isColor || v.image.numberOfNominalChannels != 1 )
            throw new Error(SOURCE_NAMES[s]+tr(" doit être monochrome."," must be monochrome."));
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
         if ( v != null && !v.image.isColor && v.image.numberOfNominalChannels == 1 &&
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
            data[s] = blockAverageView(src.views[s],0,step,ww,wh,statistics);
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
   return P.sourceMode==0 && P.useSTF;
}

function monoDisplaySTF(values, holder)
{
   if(!displaySTFEnabled())return null;
   if(!holder.stfStatistics)
   {
      var median=percentileFromHistogram(fineHistogramOfArray(values,65536),50);
      holder.stfStatistics={median:median,mad:madFromArray(values,median,65536)};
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
   var image = new Image(cache.ww,cache.wh,1,ColorSpace.Gray,32,PixelSampleType.Float);
   try
   {
      var display = preparePreviewDisplay(cache,mix);
      mix.displayTransform = display.transform;
      mix.displayHistogram = display.hist;
      var samples = new Float32Array(mix.n);
      for ( var i = 0; i < mix.n; ++i ) samples[i] = display.stf == null ? display.values[i] : applySTF(display.values[i],display.stf);
      image.setSamples(samples,new Rect(0,0,cache.ww,cache.wh),0);
      return image.render();
   }
   finally { image.free(); }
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
         sources.views[s].image.getSamples(buffer,padded,0);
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
         sources.views[s].image.getSamples(input,rect,0);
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
      if(dialog)dialog.lastMix=displayMix;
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
   for ( var s = 0; s < 3; ++s )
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
   if(image.isColor || image.numberOfNominalChannels!=1)
      return SOURCE_NAMES[index]+tr(" nécessite une image monochrome."," requires a monochrome image.");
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

var LuminanceDialog = class extends Dialog {
constructor()
{
   super();
   var self = this;
   this.windowTitle = TITLE + " " + VERSION;
   this.updating = false; this.busy = false; this.relaunch = false; this.lastMix = null;
   this.histogramMinimum=0;this.histogramMaximum=1;
   this.onClose = function(){ if ( self.busy ) return false; self.timer.stop(); return true; };

   this.titleLabel = makeLabel(this,"<b>"+TITLE+" "+VERSION+"</b> — Philippe Bernhard — SII · Ha · OIII → L");
   this.titleLabel.useRichText = true;
   this.languageCombo = makeCombo(this,["Français","English"],P.language == "en" ? 1 : 0,function(index){
      if ( self.updating || self.busy ) return;
      var language = index == 1 ? "en" : "fr";
      if ( language == P.language ) return;
      self.timer.stop(); P.language = language; self.relaunch = true; self.ok();
   });
   var header = new HorizontalSizer; header.spacing = 8;
   header.add(this.titleLabel); header.addStretch(); header.add(this.languageCombo);
   var subtitle = makeLabel(this,tr(
      "Luminance synthétique par mélange pondéré. Sources alignées, de mêmes dimensions et au même stade de traitement. La STF agit uniquement sur l'affichage et accompagne l'image créée, sans modifier ses pixels.",
      "Synthetic luminance by weighted mixing. Sources must be registered, have matching dimensions and be at the same processing stage. STF affects display only and accompanies the created image without changing pixels."));
   subtitle.wordWrapping = true;

   // Three monochrome inputs, with independent file opening and assignment tools.
   this.sourcesGroup = new GroupBox(this);
   this.sourcesGroup.title = tr("Sources monochromes - fichiers et vues","Monochrome sources - files and views");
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
   this.sourceClearAllButton.toolTip = tr("Retirer les trois attributions, sans fermer les images.","Clear all three assignments without closing images.");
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
   this.sourceModeCombo=makeCombo(this.displayGroup,[tr("Linéaires","Linear"),tr("Non linéaires","Nonlinear")],P.sourceMode,function(index){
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
   sourceModeRow.add(makeLabel(this.displayGroup,tr("Sources :","Sources:")));sourceModeRow.add(this.sourceModeCombo,100);
   displaySizer.add(sourceModeRow);displaySizer.add(this.stfCheck);displaySizer.add(this.stfTargetControl);
   var qualityRow=new HorizontalSizer;qualityRow.spacing=5;
   qualityRow.add(makeLabel(this.displayGroup,tr("Aperçu :","Preview:")));qualityRow.add(this.qualityCombo);qualityRow.addStretch();
   displaySizer.add(qualityRow);this.displayGroup.sizer=displaySizer;
   this.updateSTFControls();

   this.histGroup = new GroupBox(this); this.histGroup.title = tr("Histogramme — avant STF","Histogram — before STF");
   this.histControl = new HistogramControl(this.histGroup);
   this.histControl.toolTip=tr(
      "Final : mélange remis à l'échelle, avant STF. Ha / OIII / SII : sources après correction du pied et facteur commun Screen éventuel, avant les poids et la combinaison. Les sources partagent un axe de valeurs réelles, élargi si nécessaire. Une source à poids nul est affichée brute, sans correction.",
      "Final: range-normalized mix before STF. Ha / OIII / SII: sources after foot correction and any common Screen scale, before weights and combination. Source plots share a real-value axis, expanded if needed. A zero-weight source is shown raw without correction.");
   this.histViewCombo=makeCombo(this.histGroup,[tr("Luminance finale","Final luminance"),"Ha","OIII","SII",tr("SII + Ha + OIII superposés","SII + Ha + OIII overlay"),tr("SII + Ha + OIII + finale","SII + Ha + OIII + final")],P.histView,function(index){
      if(self.updating)return;P.histView=index;self.updateSelectedHistogram();
   });
   var histViewRow=new HorizontalSizer;histViewRow.spacing=5;
   histViewRow.add(makeLabel(this.histGroup,tr("Afficher :","Show:")));histViewRow.add(this.histViewCombo,100);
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
   histogramSizer.add(histViewRow);histogramSizer.add(histogramRow); histogramSizer.add(this.histControl,100); histogramSizer.add(this.clipLabel);
   this.histGroup.sizer=histogramSizer;

   this.previewBox = new PreviewBox(this); this.previewBox.setScaledMinSize(550,420);
   this.statusLabel=makeLabel(this,tr("Sélectionner les sources puis préparer l'aperçu.","Select the sources, then prepare the preview."));
   this.statusLabel.wordWrapping=true;
   this.prepareButton=makeButton(this,tr("Préparer / rafraîchir","Prepare / refresh"),function(){self.preparePreview();});
   this.fitButton=makeButton(this,tr("Ajuster","Fit"),function(){self.previewBox.zoomFit();});
   this.oneButton=makeButton(this,"100 %",function(){self.previewBox.zoomOne();});
   this.oneButton.toolTip=tr("Un pixel de l'aperçu réduit = un pixel écran.","One reduced-preview pixel = one screen pixel.");
   var previewTools=new HorizontalSizer; previewTools.spacing=5;
   previewTools.add(this.prepareButton); previewTools.add(this.fitButton); previewTools.add(this.oneButton); previewTools.addStretch();
   var right=new VerticalSizer; right.spacing=6; right.add(previewTools); right.add(this.previewBox,100); right.add(this.advancedGroup);right.add(this.statusLabel);
   var left=new VerticalSizer; left.spacing=6;
   left.add(this.sourcesGroup); left.add(this.weightsGroup); left.add(this.displayGroup); left.add(this.histGroup,100);
   var columns=new HorizontalSizer; columns.spacing=8; columns.add(left); columns.add(right,100);

   this.newInstanceButton=new ToolButton(this);
   this.newInstanceButton.icon=this.scaledResource(":/process-interface/new-instance.png"); this.newInstanceButton.setScaledFixedSize(24,24);
   this.newInstanceButton.toolTip=tr("Glisser le triangle sur le bureau PixInsight pour mémoriser les sources et réglages.","Drag the triangle onto the PixInsight workspace to save sources and settings.");
   this.newInstanceButton.onMousePress=function(){
      if(self.busy)return; self.commitEdits(); this.hasFocus=true; this.pushed=false;
      exportInstanceParameters(); self.newInstance();
   };
   this.resetButton=makeButton(this,tr("Réinitialiser","Reset"),function(){
      var ids=P.ids.slice(0), language=P.language; P=cloneDefaults(); P.ids=ids; P.language=language;
      self.refreshControls(); self.invalidatePreview();
   });
   this.applyButton=makeButton(this,tr("Créer la luminance","Create luminance"),function(){
      self.runBusy(function(){self.commitEdits(); fullRender(self); saveSettings();});
   });
   this.applyButton.toolTip=tr(
      "Crée une image monochrome 32 bits depuis les sources originales. La STF est transmise pour l'affichage seulement ; les pixels ne sont pas étirés. Une translation et une remise à l'échelle préservent les écarts si la sortie dépasse [0,1].",
      "Creates a 32-bit grayscale image from the original sources. STF is transferred for display only; pixels are not stretched. A shift and rescaling preserve differences if the output exceeds [0,1].");
   this.closeButton=makeButton(this,tr("Fermer","Close"),function(){if(self.busy)return;self.commitEdits();self.timer.stop();self.ok();});
   var buttons=new HorizontalSizer; buttons.spacing=6;
   buttons.add(this.newInstanceButton); buttons.add(this.resetButton); buttons.addStretch(); buttons.add(this.applyButton); buttons.add(this.closeButton);
   this.sizer=new VerticalSizer; this.sizer.margin=8; this.sizer.spacing=6;
   this.sizer.add(header); this.sizer.add(subtitle); this.sizer.add(columns,100); this.sizer.add(buttons);

   this.timer=new Timer; this.timer.periodic=false; this.timer.interval=0.2;
   this.timer.onTimeout=function(){self.refreshPreview();};
   this.updateCombinationControls();this.updateFootControls();this.updateSelectedHistogram(); this.adjustToContents();
   this.setScaledMinSize(1120,820);
}

sourceIOBusy()
{
   return this.loadingSources || this.busy;
}

invalidateSourcePreview()
{
   this.invalidatePreview();
}

updateSourceMetadata()
{
   var count = 0;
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
      ++count;
      var image = view.image;
      this.sourceDimensions[s].text = image.width + " x " + image.height;
      var type = image.isColor ? tr("Couleur incompatible","Incompatible color") : tr("Monochrome","Monochrome");
      var tip = "<b>" + sourceHtml(view.id) + "</b><br/>" + type + " - " + image.width + " x " + image.height +
                "<br/>" + sourceHtml(view.window.filePath || tr("Image non enregistrée","Unsaved image"));
      this.sourceLists[s].toolTip = tip;
      this.sourceDimensions[s].toolTip = tip;
   }
   if ( this.sourceInfoLabel ) this.sourceInfoLabel.text = count + tr(" / 3 sources attribuées"," / 3 assigned sources");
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
   P.ids = ["","",""];
   this.refreshSourceLists();
   this.invalidateSourcePreview();
}

recordSourceReport( lines, assigned )
{
   this.sourceReportLines = lines.slice();
   this.sourceReportSummary = format(tr("%d attribution(s) effectuée(s).","%d assignment(s) made."),assigned);
   this.sourceDetailsButton.enabled = lines.length > 0;
   var count = P.ids.filter(function(id) { return findView(id) != null; }).length;
   this.sourceInfoLabel.text = count + tr(" / 3 sources - "," / 3 sources - ") + assigned + tr(" nouvelle(s)"," new");
   this.sourceInfoLabel.toolTip = sourceHtml(this.sourceReportSummary) + "<br/>" + tr("Bilan : détails du dernier chargement.","Report: details of the last load.");
   console.writeln(TITLE + " " + VERSION + " - " + this.sourceReportSummary + "\n" + lines.join("\n"));
}

assignSourceCandidate(window,lines)
{
   if(window==null||window.isNull)return 0;
   var label=sourceWindowLabel(window),image=window.mainView.image;
   if(sourceIsAuxiliary(window)||/^SHO_Luminance_(Mean|Lighten|Screen|PowerMean|Multiscale)\d*$/.test(window.mainView.id))
   {
      lines.push(label+tr(" : carte ou résultat ignoré."," : map or generated result skipped."));return 0;
   }
   if(image.isColor||image.numberOfNominalChannels!=1)
   {
      lines.push(label+tr(" : image couleur ignorée ; une source monochrome est requise."," : color image skipped; a monochrome input is required."));return 0;
   }
   if(P.ids.indexOf(window.mainView.id)>=0)return 0;
   var identity=sourceIdentity(window),index=identity.index;
   if(index<0||index>2)
   {
      lines.push(label+tr(" : filtre inconnu ou ambigu, attribution manuelle."," : unknown or ambiguous filter, assign manually."));return 0;
   }
   if(findView(P.ids[index])!=null)
   {
      lines.push(label+" -> "+SOURCE_NAMES[index]+tr(" : emplacement occupé, conservé."," : occupied slot kept."));return 0;
   }
   var problem=sourceAssignmentProblem(window.mainView,index,P.ids);
   if(problem){lines.push(label+" : "+problem);return 0;}
   P.ids[index]=window.mainView.id;
   lines.push(label+" -> "+SOURCE_NAMES[index]+" ("+identity.evidence+")");
   return 1;
}

runSourceImport( paths, targetIndex )
{
   if ( this.sourceIOBusy() ) return;
   var before = P.ids.join("\n"), lines = [], assigned = 0;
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
      this.busy = false;
      this.enabled = true;
      this.refreshSourceLists();
      if ( P.ids.join("\n") != before ) this.invalidateSourcePreview();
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


commitEdits()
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
   this.stfTargetControl.evaluate();P.stfTargetMedian=stfTargetValue(this.stfTargetControl.value);
   this.histStartControl.evaluate();
   this.setHistogramViewport(P.histZoomIndex,(this.histStartControl.value-this.histogramMinimum)/(this.histogramMaximum-this.histogramMinimum));
   this.updateFormula();
}

runBusy( callback )
{
   if(this.busy)return;
   this.timer.stop();this.previewPending=false; this.busy=true; this.enabled=false;
   try { callback(); }
   catch(e) { this.statusLabel.text=errText(e); showError(this,errText(e)); }
   finally { this.enabled=true; this.busy=false; }
}

invalidatePreview()
{
   if(this.timer)this.timer.stop(); CACHE=null; this.lastMix=null;this.previewPending=false;
   if(this.previewBox)this.previewBox.setBitmap(null);
   if(this.histControl)this.histControl.setData([new Uint32Array(HIST_BINS)]);
   if(this.histControl)
   {
      this.histogramMinimum=0;this.histogramMaximum=1;this.histControl.setDomain(0,1);
      this.setHistogramViewport(P.histZoomIndex,P.histStart);
   }
   if(this.clipLabel)this.clipLabel.text=tr("Aucun aperçu à jour.","No current preview.");
   if(this.statusLabel)this.statusLabel.text=tr("Sources ou résolution modifiées : préparer / rafraîchir.","Sources or resolution changed: prepare / refresh.");
}

preparePreview()
{
   var self=this;
   this.runBusy(function(){self.commitEdits(); self.invalidatePreview(); buildPreviewCache(self,true); self.renderPreview();});
}

schedulePreview()
{
   if(this.updating)return;
   if(this.busy){this.previewPending=true;return;}
   if(CACHE==null)
   {
      this.statusLabel.text=tr("Préparer l'aperçu pour activer le réglage interactif.","Prepare the preview to enable interactive adjustments.");
      return;
   }
   // Keep a scheduled frame while the slider moves continuously.
   if(!this.timer.isRunning)this.timer.start();
}

renderPreview()
{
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
}

refreshPreview()
{
   if(this.busy || CACHE==null)return;
   this.busy=true;this.previewPending=false;this.timer.stop();
   try { this.renderPreview(); }
   catch(e)
   {
      // A previous bitmap must not be presented as the result of invalid weights.
      this.previewBox.setBitmap(null); this.histControl.setData([new Uint32Array(HIST_BINS)]); this.lastMix=null;
      this.clipLabel.text=tr("Aperçu non valide.","Invalid preview."); this.statusLabel.text=errText(e);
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
   this.advancedGroup.visible=P.showAdvanced;
   this.copyFootButton.enabled=P.separateFootTargets;
   for(var s=0;s<3;++s)this.sourceFloorControls[s].enabled=P.separateFootTargets;
}

updateSTFControls()
{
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
      this.histControl.setScale(P.histScale); this.setHistogramViewport(P.histZoomIndex,P.histStart);
      this.histViewCombo.currentItem=P.histView;this.updateSelectedHistogram();
   }
   finally { this.updating=false; }
   this.updateFormula();
}
};

function main()
{
   loadSettings(); CACHE=null;
   var dialog=null, state=null;
   try
   {
      for(;;)
      {
         dialog=new LuminanceDialog;
         if(state!=null)
         {
            dialog.sourceReportLines=state.sourceReportLines||[];dialog.sourceReportSummary=state.sourceReportSummary||"";
            dialog.sourceDetailsButton.enabled=dialog.sourceReportLines.length>0;
            dialog.resize(state.width,state.height);
            dialog.presetCombo.currentItem=state.preset;
            if(CACHE!=null)
            {
               dialog.renderPreview(); dialog.previewBox.fit=state.fit; dialog.previewBox.zoom=state.zoom;
               if(state.fit)dialog.previewBox.zoomFit(); else dialog.previewBox.updateRange();
               dialog.previewBox.horizontalScrollPosition=state.x; dialog.previewBox.verticalScrollPosition=state.y;
            }
         }
         dialog.execute(); dialog.timer.stop(); dialog.commitEdits();
         var relaunch=dialog.relaunch;
         state=relaunch ? {width:dialog.width,height:dialog.height,preset:dialog.presetCombo.currentItem,
            sourceReportLines:dialog.sourceReportLines.slice(),sourceReportSummary:dialog.sourceReportSummary,
            fit:dialog.previewBox.fit,zoom:dialog.previewBox.zoom,x:dialog.previewBox.horizontalScrollPosition,y:dialog.previewBox.verticalScrollPosition} : null;
         dialog.timer.onTimeout=null; dialog.previewBox.setBitmap(null); dialog.lastMix=null; dialog=null;
         if(!relaunch)break;
      }
      saveSettings();
   }
   finally
   {
      if(dialog!=null){dialog.timer.stop();dialog.timer.onTimeout=null;dialog.previewBox.setBitmap(null);dialog.lastMix=null;}
      CACHE=null;
   }
}

if(typeof SHOLUMINANCE_AIP_NO_MAIN=="undefined"||!SHOLUMINANCE_AIP_NO_MAIN)main();
