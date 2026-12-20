#engine v8
#feature-id SHORGB_AIP : CCD1024 > SHORGB-AIP
#feature-icon @script_icons_dir/AIP.svg
#feature-info SHORGB-AIP — RGB mixing, monochrome mixing, continuum subtraction, OSC dual-band extraction and RGB + NB injection. English/French.

/*
 * SHORGB-AIP 2.0 — Copyright (C) 2026 Philippe Bernhard and contributors.
 * SPDX-License-Identifier: GPL-3.0-only
 * This program may be redistributed and modified under version 3 of the
 * GNU General Public License, as published by the Free Software Foundation.
 * It is distributed WITHOUT ANY WARRANTY, including the implied warranties
 * of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See COPYING.
 * The upstream copyright and license notices are in THIRD-PARTY-NOTICES.txt.
 * Version 2.0: five guided workspaces with bundled English and French HTML manuals.
 * Modified for 1.8-test17: one-step natural strengths, skies and colour balances.
 * Modified for 1.8-test16: estimate OIII green/blue balance from aligned RGB data.
 * Modified for 1.8-test15: independent natural OIII gain after the green/blue split.
 * Modified for 1.8-test14: independent red master gain after balancing natural Hα and SII.
 * Modified for 1.8-test13: natural red balance, common gain and Hα priority.
 * Modified for 1.8-test12: adaptive natural line mixing, manual and estimated settings, contextual help.
 * Modified for 1.8-test11: natural Ha on unstretched RGB, with independent display-only STF.
 * Modified for 1.8-test10: natural Ha, independent smoothing and RGB blends, prepared line views.
 * Natural Ha rendering inspired by CombineHaToRGB by Jürgen Terpe. Independent implementation.
 * Modified for 1.8-test9: pastel tabs and RGB + NB display, diagnostics and local estimation.
 * Modified for 1.8-test8: global NB injection strength and simplified headers.
 * Modified for 1.8-test7: editable linear RGB + NB injection estimates.
 * Modified for 1.8-test6: linear RGB + NB injection and display-only STF.
 * Modified for 1.8-test5: RGB + NB injection, shared AIP continuum pipeline and native ROI.
 * Modified for 1.8-test4: degree-two stellar calibration and automatic per-line spatial selection.
 * Modified for 1.8-test3: spatial continuum scale and freehand rectangular ROI with tiled rendering.
 * Modified for 1.8-test2: full-field stellar measurements, direct ROI gestures and slider resets.
 * Modified for 1.8-test1: native regions, continuum diagnostics, project files and output recipes.
 * Modified 2026-12-19 for 1.7.1-test5: source diagnostics, histogram heading and in-place Blink comparisons.
 * Modified 2026-12-19 for 1.7.1-test4: aligned source selectors and pixel dimensions.
 * Modified 2026-12-19 for 1.7.1-test3: guided RGB and mono mixers.
 * Modified 2026-12-19 for 1.7.1-test2: guided OSC dual-band workflow.
 * Modified 2026-12-19 for 1.7.1-test1: guided continuum workflow.
 * Modified 2026-12-15 for SHORGB-AIP 1.7. Separated pure A/B extraction from
 * optional OIII fusion and added channel averaging and mix estimation.
 * 1.7: adjustable Ha/OIII balance in the synthetic green channel of Auto HOO.
 */
// Use PixInsight's native StarDetector when available.
#iflt __PI_VERSION__ 1.9.6
#define __PJSR_USE_STAR_DETECTOR_V2
#define __PJSR_NO_STAR_DETECTOR_TEST_ROUTINES
#include <pjsr/StarDetector.jsh>
#endif

CoreApplication.ensureMinimumVersion(1,9,4);
var suiteVersion="2.0";
var suiteRoot="SHORGB-AIP/suite-2.0/";
var suiteTestRoot="SHORGB-AIP/combined-test/";
var suiteSectionKey="SHORGB_AIP_section";
function suiteRead(key,...previousKeys) {
   for(var path of [suiteRoot+key,"SHORGB-AIP/suite-1.8-test17/"+key,"SHORGB-AIP/suite-1.8-test16/"+key,"SHORGB-AIP/suite-1.8-test15/"+key,"SHORGB-AIP/suite-1.8-test14/"+key,"SHORGB-AIP/suite-1.8-test13/"+key,"SHORGB-AIP/suite-1.8-test12/"+key,"SHORGB-AIP/suite-1.8-test11/"+key,"SHORGB-AIP/suite-1.8-test10/"+key,"SHORGB-AIP/suite-1.8-test9/"+key,"SHORGB-AIP/suite-1.8-test8/"+key,"SHORGB-AIP/suite-1.8-test7/"+key,"SHORGB-AIP/suite-1.8-test6/"+key,"SHORGB-AIP/suite-1.8-test5/"+key,"SHORGB-AIP/suite-1.8-test4/"+key,"SHORGB-AIP/suite-1.8-test3/"+key,"SHORGB-AIP/suite-1.8-test2/"+key,"SHORGB-AIP/suite-1.8-test1/"+key,"SHORGB-AIP/suite-1.7.1-test5/"+key,"SHORGB-AIP/suite-1.7.1-test4/"+key,"SHORGB-AIP/suite-1.7.1-test3/"+key,"SHORGB-AIP/suite-1.7.1-test2/"+key,"SHORGB-AIP/suite-1.7.1-test1/"+key,"SHORGB-AIP/suite-1.7/"+key,"SHORGB-AIP/hoo-160-test8/"+key,"SHORGB-AIP/hoo-160-test7/"+key,"SHORGB-AIP/rgb-160-test6/"+key,"SHORGB-AIP/mono-160-test5/"+key,"SHORGB-AIP/continuum-160-test4/"+key,"SHORGB-AIP/continuum-160-test3/"+key,"SHORGB-AIP/continuum-160-test2/"+key,"SHORGB-AIP/continuum-160-test/"+key,"SHORGB-AIP/oxygen-test/"+key,"SHORGB-AIP/suite/"+key,"SHORGB-AIP/gaia-test/"+key,suiteTestRoot+key,...previousKeys]){
      var value=Settings.read(path,DataType.String);
      if(value!=null)return value;
   }
   return null;
}
// A portable copy should open its own guide even if an older release is installed.
var suiteScriptDir = File.extractDrive( #__FILE__ ) + File.extractDirectory( #__FILE__ );
function suiteGuidePath(english)
{
   var id=english?"SHORGB_AIP":"SHORGB_AIP_FR";
   var file=id+"/"+id+".html";
   for(var path of [suiteScriptDir+"/doc/scripts/"+file,
                    suiteScriptDir+"/SHORGB-AIP-"+suiteVersion+(english?"-EN.html":"-FR.html"),
                    CoreApplication.docDirPath+"/scripts/"+file])
      if(File.exists(path))return path;
   return "";
}
function suiteHelpButton(panel)
{
   var button=new ToolButton(panel);
   button.text="?";
   button.setScaledFixedSize(26,22);
   button.toolTip=panel.languageCombo.currentItem==1 ?
      "Open the user guide" : "Ouvrir la notice d’utilisation";
   button.onClick=function()
   {
      var english=panel.languageCombo.currentItem==1;
      var docRoot=CoreApplication.docDirPath+"/scripts/";
      var title="SHORGB-AIP "+suiteVersion;
      for(var en of [english,!english])
      {
         var path=suiteGuidePath(en);
         if(!path)continue;
         var uri=typeof File.fileURI=="function" ? File.fileURI(path) : path;
         Dialog.openBrowser(uri,title+(en?" — User guide":" — Notice d’utilisation"));
         return;
      }
      var msg=english ? "Keep the doc folder next to SHORGB-AIP.js or install both guides in " :
                         "Conservez le dossier doc à côté de SHORGB-AIP.js ou installez les deux notices dans ";
      (new MessageBox(msg+docRoot,title,StdIcon.Information,StdButton.Ok)).execute();
   };
   return button;
}


// One modal window owns all processing panels. A tab change never ends
// the modal event loop or requests a new window geometry.
function suiteFitButton(b){
   // Font metrics are already in physical pixels. Only scale the padding.
   b.setMinWidth(Math.ceil(b.font.width(b.text))+b.logicalPixelsToPhysical(32));
}
function suiteHeading(owner){
   let title=new Label(owner);
   title.useRichText=true;
   title.text="<b>SHORGB-AIP "+suiteVersion+"</b> — Philippe Bernhard";
   return title;
}
// The tabs share the same width, spacing and order on all five panels.
function suiteTabs(d,section,language){
   const en=language=="en",bar=d.sectionTabs=new Control(d);
   const titles=["SHORGB",en?"Mono mixing":"Mixage mono",en?"Continuum subtraction":"Retrait du continuum",en?"Dual-band OSC":"OSC double bande","RGB + NB"];
   const palette=[["#DCEBFF","#255780"],["#D6F1E6","#196454"],["#FFE6CF","#944912"],["#EAE0FA","#614994"],["#FBDCE6","#8A3659"]];
   let line=bar.sizer=new HorizontalSizer;
   line.margin=0;line.spacing=d.logicalPixelsToPhysical(3);
   bar.items=[];
   let width=0;
   for(let i=0;i<titles.length;i++){
      let b=new PushButton(bar);
      b.text=titles[i];b.toolTip=titles[i];b.defaultButton=false;
      let w=Math.ceil(b.font.width(b.text))+d.logicalPixelsToPhysical(25);
      b.setFixedWidth(w);b.setScaledFixedHeight(29);width+=w;
      b.onClick=()=>{if(bar.onPageSelected)bar.onPageSelected(i);};
      line.add(b);bar.items.push(b);
   }
   bar.setFixedWidth(width+4*line.spacing);bar.setScaledFixedHeight(29);
   bar.selectTab=index=>{
      bar.currentPageIndex=index;
      bar.items.forEach((b,i)=>{
         let active=i===index,bg=active?["#ADCEFB","#9BDFC6","#FFC894","#CCADEF","#F8ABC7"][i]:palette[i][0],ink=palette[i][1];
         b.styleSheet="QPushButton { background-color:"+bg+"; color:"+ink+
            ";padding:0px; border: 1px solid "+(active?ink:bg)+"; border-bottom: 3px solid "+(active?ink:bg)+
            "; border-radius:4px; font-weight:"+(active?"bold":"normal")+"; }"+
            "QPushButton:hover { border-color:"+ink+"; } QPushButton:pressed { background-color:"+ink+";color:white; }";
      });
   };
   bar.onPageSelected=index=>{
      let host=d.host;
      if(host.switching||host.active!==d||index===host.section)return;
      try{host.selectSection(index);}finally{bar.selectTab(host.section);}
   };
   bar.selectTab(section);
   return bar;
}
// UI-only state. Guidance never writes to the mixer parameters, starts a
// calculation by itself or requires a confirmation to render an image.
// Context is local to each guide. Reading a step never triggers its action.
function suiteHelpWrap(s){
   return String(s).split("\n").map(line=>{
      let out=[],part="";
      for(let word of line.split(/\s+/)){
         if(part&&part.length+word.length>66){out.push(part);part="";}
         part+=(part?" ":"")+word;
      }
      out.push(part);return out.join("\n");
   }).join("\n");
}
function suiteCoach(parent,steps,tab,tr,sizer){
   const lines=[
      [
       ["Attribuer les couches alignées. Un curseur grisé indique une source absente ou un réglage suspendu par la palette.",
        "Assign registered layers. A disabled slider indicates a missing source or a control suspended by the palette."],
       ["Une STF peut rendre visible une image encore linéaire. Choisir le mode selon les pixels enregistrés, même si l’image paraît déjà étirée.",
        "A screen stretch can reveal linear data. Select the input mode from the actual pixels even if the image looks stretched."],
       ["Chaque colonne construit une couleur. Avec Hα et OIII, essayer Auto HOO puis régler leur partage dans le vert.",
        "Each column builds one color. With Hα and OIII, try Auto HOO and adjust how they share the green channel."],
       ["Après préparation, tracer un rectangle sur un filament pour le vérifier à 1:1. Un clic droit rétablit la vue entière.",
        "After preparing the preview, drag a rectangle over a filament to inspect it at 1:1. Right-click for the full view."],
       ["Examiner les trois canaux avant STF. Si une couleur domine le fond, vérifier le pied et les coefficients de sa colonne.",
        "Inspect all three channels before the STF. If one color dominates the sky, check the black point and that column’s weights."],
       ["Créer recalcule le mélange sur les originaux. Enregistrer l’image dans PixInsight et le préréglage pour réutiliser le dosage.",
        "Create recomputes the mix from the originals. Save the image in PixInsight and store a preset to reuse the weights."]
      ],[
       ["Charger une image SHO couleur ou des raies monochromes alignées. Deux raies suffisent pour un mélange à deux composantes.",
        "Load a color SHO image or registered monochrome lines. Two lines are enough for a two-component mix."],
       ["Pour des sources linéaires, activer la STF afin de voir les faibles structures. La médiane cible règle la luminosité à l’écran.",
        "For linear sources, enable the STF to reveal faint structures. Target median adjusts screen brightness."],
       ["Commencer par une moyenne normalisée. En fusion multiéchelle, ajuster séparément les détails fins et les grandes structures.",
        "Start with a normalized average. In multiscale fusion, set fine details and large structures separately."],
       ["Contrôler les filaments et le bruit du fond sur une même zone à 1:1 avant d’augmenter le poids de la raie la plus faible.",
        "Check filaments and sky noise in the same 1:1 area before raising the weight of the faintest line."],
       ["Superposer les raies et la luminance finale pour voir celle qui domine. Le zoom horizontal permet d’inspecter les ombres.",
        "Overlay the input lines and final luminance to see which line dominates. Zoom the horizontal axis to inspect shadows."],
       ["Créer la luminance à pleine résolution puis l’enregistrer. Si les données sont linéaires, la STF reste un réglage d’affichage.",
        "Create and save the full-resolution luminance. For linear data the STF remains a display setting."]
      ],[
       ["Utiliser des images linéaires alignées. Garder les originaux avec étoiles pour mesurer le continuum, même pour une sortie starless.",
        "Use registered linear images. Keep the originals with stars for continuum measurements, even for starless output."],
       ["Cocher les raies à corriger. Hα et SII utilisent le rouge. Pour OIII, comparer le vert, le bleu, leur moyenne ou le mélange optimisé.",
        "Select the lines to correct. Hα and SII use red. For OIII compare green, blue, their mean or an optimized mix."],
       ["Le coefficient k dose le continuum à retirer. Dans le bilan, vérifier la dispersion et la répartition des étoiles sur la carte de k.",
        "The coefficient k sets how much continuum to subtract. Check the spread and how the stars cover the field in the k map."],
       ["Pour une sortie sans étoiles, générer ou associer les starless de la raie et de sa référence. Les originaux servent à mesurer k.",
        "For starless output, generate or assign starless images for both line and reference. The originals are used to measure k."],
       ["Comparer avant et après avec la même STF. Si des creux apparaissent, diminuer le dosage avant d’essayer la protection du fond.",
        "Compare before and after with a shared STF. If dark holes appear, reduce the amount before trying background protection."],
       ["Créer cette couche traite la raie affichée. Créer les couches cochées produit une image monochrome par raie sélectionnée.",
        "Create this layer processes the displayed line. Create checked layers produces one monochrome image per selected line."]
      ],[
       ["Un seul filtre fournit Hα ou SII et son OIII. Pour combiner les deux OIII, charger les deux originaux RVB linéaires alignés.",
        "One filter provides Hα or SII and its OIII. To combine both OIII layers load both registered linear RGB originals."],
       ["Gaia utilise les étoiles des originaux. Le choix des starless pour la comparaison et celui des images finales sont indépendants.",
        "Gaia uses stars in the originals. Starless comparison and the source of the final layers are independent choices."],
       ["A utilise la réponse du capteur. B mesure les étoiles avec Gaia. Vérifier la résolution astrométrique et les bandes passantes en nm.",
        "A uses the sensor response. B measures stars with Gaia. Check the astrometric solution and filter bandwidths in nm."],
       ["Voir les couches affiche les deux méthodes. Choisir A ou B détermine la version à créer pour chaque raie.",
        "Viewing a line shows both methods. Choosing A or B sets which version will be created for each line."],
       ["Avec deux filtres, régler d’abord leur balance. Avec un ou deux filtres, doser ensuite QE, Gaia et le canal choisi.",
        "With two filters, set their balance first. With one or two filters, then adjust QE, Gaia and the selected channel."],
       ["Vérifier le résumé et la source de sortie. Créer uniquement l’OIII permet de tester un dosage sans recalculer les autres raies.",
        "Check the summary and output source. Create OIII only lets you test a mix without rebuilding the other lines."]
      ],[
       ["Indiquer si les pixels RGB sont linéaires ou déjà étirés. En linéaire, la STF montre les détails sans étirer la sortie.",
        "Specify whether the RGB pixels are linear or already stretched. In linear mode, the STF reveals detail without stretching the output."],
       ["Cocher seulement les raies à injecter et vérifier leur alignement. Un masque permet de limiter l’effet à la nébuleuse.",
        "Check only the lines to inject and verify registration. Use a mask to limit the effect to the nebula."],
       ["En mode naturel, Hα et SII alimentent le rouge. OIII se partage entre vert et bleu. En mode libre, régler chaque canal.",
        "In natural mode, Hα and SII feed red. OIII is shared between green and blue. In free mode, set each channel."],
       ["Estimer sur un champ représentatif puis ajuster les raies. L’injection globale dose leur effet en conservant les proportions.",
        "Estimate on a representative field, then fine-tune the lines. Global strength scales their effect while preserving the ratios."],
       ["Comparer le RGB et le résultat à STF identique. La carte de contribution et les histogrammes montrent où le signal a changé.",
        "Compare the RGB and result at the same STF. The contribution map and histograms show where the signal changed."],
       ["Vérifier les étoiles et les faibles extensions à 1:1. La zone sélectionnée peut guider l’estimation, la création porte sur toute l’image.",
        "Check stars and faint extensions at 1:1. The selected area can guide estimation. Output covers the entire image."]
      ]
   ][tab];
   let info=new Label(parent);
   info.setScaledFixedHeight(19);
   info.textAlignment=TextAlignment.Left|TextAlignment.VertCenter;
   info.styleSheet="QLabel {background-color:"+["#eaf4ff","#e1f4ec","#fff1dd","#f1ebff","#ffebf3"][tab]+";color:#243d52;border-radius:3px;}";
   sizer.add(info);
   let active=0,peek=0;
   function show(){
      let i=peek||active||6;
      let tip=tr(...lines[i-1]);
      info.text="  "+tr("Conseil ","Tip ")+i+"   ·   "+tip;
      info.toolTip=suiteHelpWrap(tip+"\n"+tr("Cliquer sur un numéro du bandeau pour lire son conseil. Cliquer ici pour revenir à l’étape en cours.",
                                               "Click a numbered step to read its tip. Click here to return to the current step."));
   }
   info.onMousePress=()=>{peek=0;show();};
   steps.forEach((a,i)=>{
      a.toolTip=suiteHelpWrap(tr(...lines[i])+"\n"+tr("Cliquer pour afficher ce conseil sous le bandeau. Un second clic revient à l’étape en cours.",
                                                       "Click to show this tip below the steps. Click again to return to the current step."));
      a.onMousePress=()=>{peek=peek===i+1?0:i+1;show();};
   });
   show();
   return stage=>{if(active!==stage){active=stage;peek=0;show();}};
}

// Preserve the reset gesture and any live state messages managed by the panels.
function suiteTip(c,text){
   if(!c||!text)return;
   let hint=suiteHelpWrap(text);
   for(let target of [c,c.label,c.edit,c.slider]){
      if(!target||typeof target!="object")continue;
      let extra=String(target.toolTip||"").split("\n").filter(t=>/^Double[- ]cli(c|ck)/i.test(t));
      target.toolTip=hint+(extra.length?"\n"+extra.join("\n"):"");
   }
}
function suiteExplain(host,tr){
   const r=host.rgb,m=host.mono,o=host.osc,n=host.nb;
   function tip(c,fr,en){suiteTip(c,tr(fr,en));}
   for(let p of [r,m,o,n]){
      const z=p.region,b=p.blink;
      tip(p.languageCombo,"Changer la langue de toute la fenêtre, des conseils et des infobulles. Cliquer sur une étape pour relire son conseil.",
         "Change the language of the entire window, tips and tooltips. Click any step to review its tip.");
      if(z){
         tip(z.full,"Quitter la zone locale et retrouver le champ entier. Un clic droit sur l’aperçu fait de même. La création utilise toujours le champ entier.",
            "Leave the local area and return to the whole field. Right-clicking the preview does the same. Output always covers the entire image.");
         tip(z.openProject,"Restaurer les réglages enregistrés. Vérifier les vues attribuées et leurs dimensions, puis préparer à nouveau l’aperçu.",
            "Restore saved settings. Check the assigned views and their dimensions, then prepare the preview again.");
         tip(z.saveProject,"Enregistrer les réglages du projet pour reprendre le travail. Enregistrer séparément les images dans PixInsight.",
            "Save the project settings to resume later. Save the actual images separately in PixInsight.");
      }
      if(b){
         tip(b.hold,"Maintenir le bouton pour voir la référence. Relâcher pour retrouver le résultat. Comparer les mêmes détails à 1:1.",
            "Hold to show the reference and release to return to the result. Inspect the same details at 1:1.");
         tip(b.play,"Alterner entre la référence et le résultat. Cliquer à nouveau pour arrêter. Surveiller les halos, le bruit du fond et les détails faibles.",
            "Alternate between reference and result. Click again to stop. Watch for halos, sky noise and faint detail.");
         tip(b.speed,"Temps d’affichage de chaque vue pendant le clignotement. Choisir une durée plus longue pour examiner des détails faibles.",
            "Time spent on each frame during blinking. Use a longer interval to examine faint detail.");
         tip(b.shared,"Utiliser le même étirement d’écran pour juger les écarts de luminosité. Le désactiver pour examiner séparément deux images très différentes.",
            "Use the same screen stretch to judge brightness differences. Disable it to inspect two very different images individually.");
      }
      tip(p.previewUpdateCombo||p.delay,"En automatique, le délai commence après la dernière modification. Sur une machine lente, choisir 0,5 s ou Manuel puis Actualiser après plusieurs réglages.",
         "In auto mode the delay starts after the last edit. On a slower machine, choose 0.5 s or Manual and click Update after several edits.");
      tip(p.previewSizeCombo||p.qualityCombo||p.size,"Une petite taille accélère les essais. L’aperçu réduit peut masquer du bruit ou des étoiles fines. Pour les contrôler, tracer une zone à 1:1.",
         "Smaller previews are faster. Downsampling can hide noise or small stars. Drag a 1:1 area to check them.");
      tip(p.histModeCombo,"Superposer R, V et B pour comparer les fonds, puis isoler un canal ou la luminance. Les mesures portent sur les données avant STF.",
         "Overlay R, G and B to compare backgrounds, then isolate one channel or luminance. Measurements use data before the STF.");
      tip(p.histScaleCombo,"L’échelle verticale représente le nombre de pixels. Le logarithme rend les queues peu peuplées plus lisibles. Le mode linéaire montre le poids des pics.",
         "The vertical axis counts pixels. Log makes sparse tails visible. Linear shows the relative heights of the peaks.");
      tip(p.histZoomCombo,"Agrandir l’axe des intensités pour séparer les pics proches du noir. Déplacer la plage avec Début. Revenir à ×1 pour retrouver l’ensemble.",
         "Enlarge the intensity axis to separate peaks near black. Move the interval with Start. Return to ×1 for the full range.");
      tip(p.histStartControl,"Quand le zoom dépasse ×1, déplacer le bord gauche du graphique. Ce réglage ne déplace ni le point noir ni les pixels.",
         "Above ×1 zoom, move the left edge of the graph. This does not move the black point or change pixels.");
   }
   for(let p of [r,m]){
      tip(p.sourceOpenButton,"Ouvrir une ou plusieurs images alignées. Vérifier les attributions proposées à partir du filtre et des noms, notamment après un recadrage.",
         "Open one or more registered images. Check assignments inferred from filters and names, especially after cropping.");
      tip(p.sourceViewsButton,"Rechercher parmi les vues déjà ouvertes celles qui peuvent remplir les emplacements libres. Si un nom est ambigu, utiliser la liste de la couche.",
         "Search open views for matches to empty slots. When a name is ambiguous, select the image in the layer list.");
      tip(p.sourceDetailsButton,"Consulter les images reconnues et les raisons des affectations manquantes. Des dimensions identiques ne garantissent pas l’alignement des étoiles.",
         "Review which images were recognized and why a slot was skipped. Matching dimensions do not guarantee star registration.");
      tip(p.prepareButton,"Relire les sources après un changement de vue ou de pixels. Reconstruire l’aperçu avant de comparer. Pour un simple dosage, utiliser Actualiser.",
         "Reread the inputs after changing a view or its pixels. Rebuild the preview before comparing. Use Update for simple adjustments.");
      tip(p.updatePreviewButton,"Recalculer avec les sources déjà préparées et les réglages actuels. Après modification des images dans PixInsight, utiliser Préparer / rafraîchir.",
         "Recompute from prepared inputs and current settings. After editing image data in PixInsight use Prepare / Refresh.");
      tip(p.oneButton,"Afficher un pixel de l’aperçu réduit par pixel écran. Pour voir les vrais pixels de la source, tracer un rectangle dans l’aperçu.",
         "Display one reduced-preview pixel per screen pixel. For actual source pixels, drag a rectangle in the preview.");
      tip(p.fitButton,"Adapter le cadrage à la fenêtre. La taille des données et la résolution de l’image créée restent identiques.",
         "Fit the view to the window. Data size and final image resolution stay the same.");
      tip(p.stfTargetControl,"Régler la luminosité du fond à l’écran. Baisser la cible si le fond paraît gris, la monter pour examiner les extensions. La STF ne change pas les données.",
         "Adjust sky brightness on screen. Lower the target for a gray background or raise it to see faint extensions. STF leaves pixel data intact.");
      tip(p.floorTargetControl,"Fixer le niveau visé au début des histogrammes. Comparer les ombres avant et après. Ce réglage agit sur les pixels et se distingue de la médiane STF.",
         "Set the target for the low end of the histograms. Compare shadows before and after. Unlike the STF target, this adjusts pixel data.");
   }
   tip(r.modeCombo,"Choisir Linéaire tant qu’il n’y a qu’une STF d’écran. Choisir Non-linéaire après un étirement appliqué aux pixels pour accéder au gamma et aux palettes dynamiques.",
      "Choose Linear when only a screen stretch is present. Select Nonlinear after stretching pixel values to access gamma and dynamic palettes.");
   tip(r.linearDisplayCombo,"Utiliser la STF pour révéler les détails avec une image linéaire. En affichage brut, une image sombre est normale. Vérifier l’histogramme avant de changer les poids.",
      "Use the STF to reveal detail in linear data. A dark raw view is normal. Check the histogram before changing weights.");
   tip(r.stfLinkControl,"À 100 %, les trois canaux partagent la même STF. À 0 %, ils sont étirés séparément. Revenir à 100 % pour juger une dominante de couleur.",
      "At 100% the channels share one STF. At 0% each is stretched separately. Return to 100% to judge color casts.");
   tip(r.presetCombo,"Sélectionner une palette compatible avec les couches présentes puis la charger. SHO affecte SII, Hα et OIII à R, V et B. En HOO, OIII alimente aussi le vert. FORAXX utilise les couches étirées.",
      "Select a palette that fits the available layers, then load it. SHO sends SII, Hα and OIII to R, G and B. In HOO, OIII contributes to green too. FORAXX uses stretched inputs.");
   tip(r.presetButton,"Appliquer le préréglage choisi aux sources actuelles. Enregistrer un dosage personnel avant de le remplacer. Les cases indisponibles restent grisées.",
      "Apply the selected preset to the current inputs. Save custom weights before replacing them. Unavailable controls remain disabled.");
   tip(r.hooSlider,"Déplacer vers la droite pour augmenter OIII dans le vert synthétique et diminuer Hα. Contrôler les transitions entre régions rouges et cyan.",
      "Move right to increase OIII and reduce Hα in synthetic green. Watch transitions between red and cyan regions.");
   tip(r.backgroundCheck,"Rapprocher le départ des histogrammes avant le mélange. Utile si les fonds sont décalés. Comparer avec et sans alignement pour préserver les extensions faibles.",
      "Align histogram feet before mixing when backgrounds differ. Compare with and without alignment to preserve faint extensions.");
   tip(r.advancedCheck,"Accéder aux décalages de fond et à la taille de l’aperçu. Vérifier les données du fond avant de modifier les décalages manuels.",
      "Access background offsets and preview size. Inspect the sky values before adjusting manual offsets.");
   for(let a of [r.offsetCoarseControls,r.offsetFineControls])for(let c of a)
      tip(c,"Déplacer le fond de cette composante. Commencer par le réglage principal puis affiner en surveillant l’extrémité gauche de l’histogramme. Zéro annule ce décalage.",
         "Shift this component’s background. Start with the coarse value and refine while watching the left end of the histogram. Zero cancels this offset.");
   r.weightControls.forEach((col,i)=>col.forEach((c,j)=>{
      let src=["SII","Hα","OIII","R",tr("V","G"),"B"][j];
      tip(c,src+" vers "+"RVB"[i]+". À 0, cette source ne contribue pas au canal. À 1, son signal est ajouté sans réduction. Surveiller la somme et le fond du canal.",
            src+" to "+"RGB"[i]+". At 0 this input contributes nothing to the channel. At 1 it contributes at full strength. Check the sum and the channel background.");
   }));
   tip(r.foraxxFinishGroup,"Les palettes FORAXX calculent la couleur selon le signal local. La matrice et les décalages sont suspendus. Comparer Brut et Auto avant d’ajuster les teintes.",
      "FORAXX palettes calculate color from local signal. Matrix and offsets are suspended. Compare Raw and Auto before adjusting hues.");
   tip(r.foraxxAutoButton,"Retrouver la finition de départ de la palette FORAXX, puis ajuster d’abord le jaune et le bleu avant la saturation.",
      "Restore the FORAXX palette’s initial finish. Adjust yellow and blue before increasing saturation.");
   tip(r.foraxxRawButton,"Remettre la finition à zéro et le gamma à 1 pour voir le mélange FORAXX de base. Les sources restent attribuées.",
      "Reset finishing to zero and gamma to 1 to inspect the basic FORAXX mix. The source assignments are kept.");
   tip(r.gammaLinkCheck,"Lier les trois gammas pour régler les tons moyens ensemble. Délier pour corriger une couleur. Une valeur de 1 laisse le canal inchangé.",
      "Link the three gamma values to adjust midtones together. Unlink to correct a single color. A value of 1 leaves the channel unchanged.");
   tip(r.neutralProtectionControl,"Augmenter pour limiter les dérives de couleur dans les zones proches du gris. Vérifier les étoiles claires et le fond après une correction de gamma par canal.",
      "Increase to reduce color shifts in nearly gray regions. Check bright stars and the sky after changing gamma per channel.");
   tip(r.savePersonalPresetButton,"Enregistrer la recette sous un nom pour réutiliser son dosage, son gamma et sa finition sur une autre cible. Enregistrer séparément les images.",
      "Name the recipe to reuse its weights, gamma and finish on another target. Save the images separately.");
   tip(r.loadPersonalPresetButton,"Appliquer la recette aux couches du projet actuel. Vérifier les sources manquantes, l’état linéaire ou étiré et le fond avant la création.",
      "Apply the recipe to this project’s layers. Check missing sources, linear or stretched state and background before creating the image.");

   tip(m.shoColorList,"Choisir une image SHO dont le rouge correspond à SII, le vert à Hα et le bleu à OIII. Si la palette mélange déjà les raies, utiliser les couches séparées.",
      "Use an SHO image where red is SII, green is Hα and blue is OIII. If the palette already mixes the lines, use the separate layers.");
   tip(m.sourceModeCombo,"Utiliser le même état pour toutes les couches. Une STF d’écran seule laisse les données linéaires. Choisir Non linéaires après un étirement des pixels.",
      "Use inputs in the same state. A screen STF alone leaves the data linear. Select Nonlinear after stretching pixel values.");
   tip(m.combinationCombo,"Moyenne équilibre les raies. Maximum retient la plus forte en chaque point. Écran cumule en douceur. Moyenne puissance favorise les fortes valeurs. Fusion multiscale sépare détails et grandes structures.",
      "Mean balances the lines. Maximum keeps the strongest at each pixel. Screen blends gently. Power mean favors strong values. Multiscale fusion separates detail from large structures.");
   tip(m.fusionBandCombo,"Choisir la famille de structures à doser. Favoriser la raie la plus nette dans les détails fins et la plus profonde dans les grandes structures. Les deux jeux de poids restent actifs.",
      "Choose which structures to adjust. Favor the sharpest line for fine detail and the deepest for large structures. Both sets of weights stay active.");
   tip(m.fusionScaleCombo,"Régler la transition en pixels entre détails fins et grandes structures. Augmenter la valeur inclut des motifs plus larges dans les détails. Contrôler à 1:1.",
      "Set the transition in pixels between detail and large structures. A larger value includes broader features in the detail band. Check at 1:1.");
   tip(m.normalizeCheck,"Cocher pour diviser le mélange par la somme des poids. Ainsi, deux couches à 100 % donnent une moyenne. Décocher pour additionner leurs contributions et surveiller les hautes lumières.",
      "Enable to divide the mix by the weight sum. Two layers at 100% then yield their mean. Disable to add their contributions and monitor highlights.");
   tip(m.presetCombo,"Choisir une répartition adaptée aux raies disponibles puis charger le préréglage. Examiner les poids obtenus avant de les modifier.",
      "Choose weights suited to the available lines, then load the preset. Inspect the resulting weights before adjusting them.");
   tip(m.presetButton,"Reporter les poids du préréglage dans les curseurs. Les sources absentes ne contribuent pas au calcul. Ajuster ensuite les raies actives à la main.",
      "Copy the preset weights into the sliders. Missing sources do not contribute. Adjust the active lines manually afterwards.");
   for(let c of m.weightControls)tip(c,"Doser cette raie dans la combinaison. À 0 elle est exclue. En fusion multiscale, vérifier la bande choisie avant de déplacer le curseur.",
      "Set the weight of this line. Zero excludes it. In multiscale fusion check which band is selected before moving the slider.");
   tip(m.histViewCombo,"Afficher une raie seule pour isoler son fond ou superposer les sources et la luminance pour comparer les pics. Le choix du graphique ne change pas la sortie.",
      "Display a single line to isolate its background or overlay inputs and luminance to compare peaks. The graph selection does not affect output.");
   tip(m.footCheck,"Aligner le pied des histogrammes avant la combinaison pour rapprocher les fonds. Si les fonds sont déjà homogènes, comparer avec cette option désactivée.",
      "Align histogram feet before combining to bring the backgrounds closer. If the backgrounds already match, compare with this disabled.");
   tip(m.separateFeetCheck,"Définir une cible par raie pour corriger des fonds différents. Replier les réglages avancés conserve ces valeurs. Décocher pour reprendre la cible commune.",
      "Set a target for each line when backgrounds differ. Closing advanced settings keeps these values. Uncheck to return to the common target.");
   tip(m.continuumInputCombo,"Avec étoiles permet d’estimer k sur les originaux puis de soustraire sur des copies sans étoiles. Si les entrées sont déjà starless, associer séparément leurs originaux pour la mesure.",
      "With stars lets you estimate k on the originals and subtract on starless copies. For starless inputs, assign the matching originals separately for measurement.");
   tip(m.ctAdvancedButton,"Fixer le nombre maximal d’étoiles et le seuil de rejet des pics. Laisser la correction de flux désactivée sans mesure indépendante de la fuite de la raie dans la référence.",
      "Set the star limit and peak rejection threshold. Leave flux correction disabled unless you independently measured the line’s contribution to the reference.");
   tip(m.ctMethod,"Commencer par Automatique pour comparer les méthodes par raie. Ouverture mesure le flux dans un disque. DynamicPSF ajuste le profil des étoiles. Le composite optimise les poids du vert et du bleu pour OIII.",
      "Start with Automatic to compare methods per line. Aperture measures flux in a disk. DynamicPSF fits stellar profiles. The composite optimizes the green and blue weights for OIII.");
   tip(m.ctAll,"Mesurer k sur les étoiles pour les raies cochées. Vérifier le bilan avant de modifier le dosage. Le bouton Estimer et préparer l’aperçu enchaîne aussi la préparation.",
      "Measure k from stars for checked lines. Review the report before adjusting the amount. Estimate and prepare preview also runs the preparation step.");
   tip(m.ctReportButton,"Comparer la régression, la distribution de k, la carte des étoiles et le modèle spatial. Neuf groupes sur la carte correspondent à la recherche rapide. Cocher Toute l’image et réestimer pour couvrir le champ.",
      "Compare regression, k distribution, the star map and spatial model. Nine clusters on the map reflect quick sampling. Enable Whole image and re-estimate for full-field coverage.");
   tip(m.ctGenButton,"Créer les versions sans étoiles sur des copies monochromes avec StarXTerminator ou StarNet2. Pour OIII et le vert, traiter la raie OIII et la référence verte. Garder les originaux pour k.",
      "Create starless versions on monochrome copies with StarXTerminator or StarNet2. For OIII and green, process the OIII line and green reference. Keep the originals for k.");
   tip(m.ctUseButton,"Associer chaque original à sa version sans étoiles de même cadrage, dimensions et échelle photométrique. Vérifier que les deux sélections sont distinctes.",
      "Pair each original with its starless version at the same registration, size and photometric scale. Verify that the two selections are distinct.");
   tip(m.ctDual,"Afficher deux étapes côte à côte. Commencer par Source / Corrigé pour juger la soustraction puis examiner le signal retiré. Le choix des vues est indépendant de la création.",
      "View two stages side by side. Start with Source / Corrected to judge subtraction, then inspect the removed signal. Comparison views do not select the output.");
   tip(m.ctShared,"Cocher pour comparer les niveaux de deux images avec la même STF. Décocher si une vue paraît trop sombre pour examiner ses détails.",
      "Enable to compare the levels of two images under the same STF. Disable if a view looks too dark to examine its detail.");
   tip(m.continuumSTFCombo,"Adaptative recalcule l’affichage après soustraction. Fixe conserve la référence de départ et peut assombrir le résultat. Ombres ouvertes place le noir à zéro dans la plage affichée.",
      "Adaptive recomputes the display after subtraction. Fixed keeps the original stretch and can darken the result. Open shadows sets black to zero in the display range.");
   tip(m.continuumDisplay,"Corrigé montre le résultat prévu. Examiner le continuum retiré pour détecter les filaments perdus et les zones à risque pour repérer les creux. Cette vue ne change pas la sortie.",
      "Corrected shows the intended result. Inspect the removed continuum for lost filaments and the at-risk view for dark patches. The view does not change output.");
   tip(m.continuumBackgroundCombo,"Libre conserve la soustraction brute. Les modes centrés ajustent le niveau du fond. Négatifs → médiane ne traite que les valeurs négatives. Pour les creux encore positifs, réduire k ou essayer la protection des creux.",
      "Unadjusted retains raw subtraction. Centering modes adjust the background. Negatives to median only affects negative values. For dark but positive patches, reduce k or try dark-patch protection.");
   tip(m.continuumPreserve,"Augmenter pour limiter localement la soustraction dans les ombres. Si le continuum réapparaît, réduire cette valeur puis vérifier le dosage et les étoiles à 1:1.",
      "Increase to limit subtraction locally in shadows. If the continuum reappears, reduce this setting and check the amount and stars at 1:1.");
   for(let [i,c] of m.continuumControls.entries()){
      tip(c.select,"Inclure cette raie dans l’estimation et la création groupée. Cocher uniquement les raies qui disposent d’une référence alignée.",
         "Include this line in estimation and batch output. Check only lines with a registered reference.");
      if(i==2)tip(c.reference,"Choisir V ou B si un canal est nettement plus propre. La moyenne leur donne le même poids. Le mélange optimisé estime les proportions sur les étoiles après une nouvelle mesure.",
         "Choose G or B if one channel is clearly cleaner. Mean gives equal weight. The optimized mix estimates the proportions from stars after a new measurement.");
      else tip(c.reference,"Hα et SII utilisent exclusivement la référence rouge. Vérifier qu’elle est linéaire et alignée sur la raie.",
         "Hα and SII use the red reference only. Check it is linear and registered to the line.");
      tip(c.amount,"Le pourcentage indique la fraction de référence soustraite. Avec 10 %, le calcul de base retire 0,10 fois la référence. Si des filaments disparaissent, diminuer k. En mode variable, le dosage ajuste toute la surface.",
         "The percentage is the fraction of reference subtracted. At 10%, basic subtraction removes 0.10 times the reference. Lower k if filaments disappear. With variable k this scales the whole surface.");
      tip(c.estimate,"Mesurer à nouveau cette raie sur les originaux avec étoiles. Contrôler la dispersion dans le bilan avant d’accepter le dosage.",
         "Measure this line again using the originals with stars. Inspect scatter in the report before accepting the amount.");
      tip(c.restore,"Retrouver le dernier dosage estimé pour cette raie après une retouche manuelle. Si les sources ont changé, relancer la mesure.",
         "Return to the latest estimated amount for this line after a manual edit. If the inputs changed, measure again.");
   }

   tip(o.sensor,"Pour la méthode A, sélectionner le modèle du capteur OSC. La réponse QE est indicative. Cette extraction peut servir de référence si la photométrie Gaia est indisponible.",
      "For method A, choose the OSC sensor model. Its QE response is approximate. This extraction can serve as a reference when Gaia photometry is unavailable.");
   for(let c of o.widthEdits)tip(c,"Pour Gaia, saisir en nm la largeur à mi-hauteur de cette bande indiquée par le fabricant. Vérifier séparément les deux bandes OIII si les filtres diffèrent.",
      "For Gaia, enter this band’s full width at half maximum in nm from the filter specifications. Check the two OIII bands separately when the filters differ.");
   tip(o.starButton,"Créer des copies sans étoiles avec StarXTerminator ou StarNet2. Conserver les originaux avec étoiles pour Gaia et vérifier ensuite la source des couches finales.",
      "Make starless copies with StarXTerminator or StarNet2. Keep the originals with stars for Gaia and check the source for final layers afterwards.");
   tip(o.outputSource,"Ce choix fixe les images utilisées à la création. Comparer les starless à l’écran ne change pas cette sélection. Gaia mesure les étoiles des originaux.",
      "Select the images used for output. Comparing starless previews leaves this setting unchanged. Gaia measures stars in the originals.");
   tip(o.prepare,"Calculer A avec le profil du capteur et tenter B avec les étoiles et le catalogue Gaia local. Si B manque, vérifier la solution astrométrique et les données Gaia/SP.",
      "Compute A with the sensor profile and attempt B using stars and the local Gaia catalog. If B is missing check the astrometric solution and Gaia/SP data.");
   for(let row of o.methods){
      tip(row.compareButton,"Comparer cette raie dans les deux fenêtres. Utiliser A ou B sur sa ligne pour choisir la méthode de création. Chaque raie peut avoir un choix différent.",
         "Compare this line in both panes. Use A or B in its row to select the output method. You can choose differently for each line.");
      for(let c of row.buttons)tip(c,"Cette sélection détermine la couche à créer. A utilise la réponse du capteur, B la photométrie Gaia. Les deux images restent visibles pour la comparaison.",
         "Select which layer to create. A uses the sensor response and B uses Gaia photometry. Both images remain visible for comparison.");
   }
   tip(o.previewStretchMode,"STF indépendantes révèle les détails de chaque fenêtre, même si les fonds diffèrent. STF commune permet de comparer directement la luminosité. L’extraction reste identique.",
      "Independent STFs reveal detail in each pane even when backgrounds differ. A shared STF enables direct brightness comparisons. Extraction stays the same.");
   tip(o.compareMode,"Comparer A et B pour choisir une extraction. Afficher vert et bleu pour examiner le bruit et la présence de signal OIII. La comparaison ne choisit pas le canal du mélange.",
      "Compare A and B to choose an extraction. Display green and blue to inspect noise and OIII signal. Comparing them does not select the mix channel.");
   tip(o.oxygenCheck,"Décocher pour garder l’extraction A ou B de chaque OIII. Cocher pour produire un OIII mélangé. Régler la balance si deux filtres sont présents, puis les poids QE, Gaia et le canal choisi.",
      "Clear to keep each OIII extraction A or B. Enable to produce a mixed OIII. Balance the filters if both are present, then set QE, Gaia and channel weights.");
   tip(o.oxygenRef,"Choisir ce que montre la fenêtre de gauche. À droite, surveiller le résultat du mélange. Changer la référence ne modifie aucun coefficient.",
      "Choose the left comparison view. Inspect the mix on the right. Changing the reference leaves all weights unchanged.");
   tip(o.oxygenFilters,"Moyenne simple conserve les échelles des filtres. Ajustée rapproche le fond et l’amplitude du second filtre de ceux du premier avant pondération. Vérifier les faibles structures.",
      "Simple mean retains the filter scales. Matched mean adjusts the second background and amplitude to the first before weighting. Check faint structures.");
   tip(o.estimateMode,"Bruit favorise le filtre le moins bruité par l’inverse de la variance. Rapport signal/bruit tient aussi compte du contraste commun aux deux OIII. Relancer Estimer la balance après ce choix.",
      "Noise favors the quieter filter by inverse variance. Signal-to-noise also accounts for shared OIII contrast. Run Estimate balance after choosing.");
   tip(o.estimateButton,"Proposer la part de chaque filtre dans OIII à partir des sources finales, avant STF. La balance reste ajustable. Utiliser ensuite Estimer le mixage pour les poids QE, Gaia et canal.",
      "Estimate each filter’s share of OIII from the output sources before STF. Balance remains editable. Then use Estimate mix for QE, Gaia and channel weights.");
   tip(o.oxygenMode,"Moyenne normalise les poids. Éclaircir retient la contribution pondérée la plus forte. Écran combine les signaux en limitant la montée vers le blanc. Contrôler les étoiles brillantes.",
      "Mean normalizes the weights. Lighten takes the strongest weighted contribution. Screen combines signals while limiting the rise toward white. Check bright stars.");
   tip(o.oxygenChannel,"Examiner le vert et le bleu avant de les ajouter. Le vert peut contenir Hα ou SII, le bleu peut être bruité. La moyenne leur attribue des parts égales.",
      "Inspect green and blue before adding them. Green can contain Hα or SII and blue can be noisy. Mean gives them equal shares.");
   tip(o.mixEstimateButton,"Estimer les contributions QE, Gaia et canal selon le contraste OIII et le bruit, même avec un seul filtre. La balance entre filtres reste inchangée. Ajuster ensuite les curseurs à la main.",
      "Estimate QE, Gaia and channel contributions from OIII contrast and noise, even with one filter. Filter balance stays unchanged. Fine-tune the sliders afterwards.");
   for(let c of o.oxygenControls)tip(c,"À zéro, cette composante est exclue. En moyenne, les proportions comptent davantage que la somme. Comparer le résultat à une référence en gardant la même STF.",
      "Zero excludes the component. For mean blending the ratios matter more than the sum. Compare with a reference using the same STF.");
   tip(o.oxygenOnly,"Créer uniquement l’OIII mélangé pour tester le dosage. Vérifier la source finale et la balance des filtres. Les couches Hα et SII ne sont pas recalculées.",
      "Create only the mixed OIII to test the settings. Check the output source and filter balance. Hα and SII are not rebuilt.");
   tip(o.createButton,"Créer à pleine résolution les couches du résumé. Contrôler les choix A/B et la source avec ou sans étoiles, puis enregistrer les résultats dans PixInsight.",
      "Create full-resolution layers listed in the summary. Check the A/B choices and whether the source includes stars, then save the results in PixInsight.");
   tip(n.levels,"Aucun conserve les niveaux. Médiane rapproche les fonds. MAD ajuste aussi la dispersion. Les percentiles rapprochent une plage de valeurs. Comparer le fond et les étoiles avant de doser.",
      "None retains original levels. Median aligns backgrounds. MAD also adjusts spread. Percentiles match a value range. Compare sky and stars before tuning the amounts.");
   tip(n.linearMode,"Addition conserve la base RGB et ajoute le signal pondéré. Moyenne pondérée inclut le RGB dans la moyenne et peut réduire sa luminosité. Examiner l’histogramme avant STF.",
      "Add keeps the RGB base and adds weighted signal. Weighted mean includes RGB in the average and can reduce brightness. Inspect the pre-STF histogram.");
   for(let c of [n.mode,...n.channelMethods])suiteTip(c,n.haModeControls[0].control.toolTip);
   for(let a of n.amounts)tip(a.n,"Doser la raie de cette ligne dans la couleur de la colonne. Zéro coupe sa contribution à ce canal. Le dosage global conserve les rapports entre les neuf valeurs.",
      "Set the row’s contribution to the column color. Zero removes this contribution from that channel. Global strength retains the ratios among all nine values.");
   tip(n.invert,"Inverser le masque pour échanger les zones protégées et les zones à enrichir. Contrôler la carte de contribution sur les étoiles et le fond.",
      "Invert the mask to swap protected and enhanced areas. Check the contribution map over the stars and the sky.");
   tip(n.overlay,"Superposer le RGB initial en pointillés au RGB enrichi en trait plein. Si un pic se déplace fortement ou touche le bord droit, vérifier le dosage et les pixels saturés.",
      "Overlay the input RGB as a dashed line and the blended RGB as a solid line. If a peak moves far or hits the right edge, check the amount and saturated pixels.");
   tip(n.createButton,"Calculer le RGB sur toute l’image avec les réglages actuels. L’aperçu local, la carte de contribution et les vues de contrôle ne sont pas exportés. Enregistrer le résultat dans PixInsight.",
      "Compute full-field RGB using the current settings. The local preview, contribution map and diagnostic views are not exported. Save the result in PixInsight.");
   for(let c of [m.powerExponentControl,m.ctFull,m.ctVariable,m.ctKModel,m.ctMode,m.continuumRangeCombo,r.gammaLinkCheck,
        ...r.gammaControls,...Object.values(r.foraxxControls),n.normalize,n.linearLevels,n.linkModes,n.detailSTF,n.freezeButton])
      if(c&&c.toolTip)suiteTip(c,c.toolTip);
}


function suiteStarTip(key,c,tr){
   const tips={
      ml_version:["Laisser 0 pour le modèle le plus récent. Si une version précise est nécessaire, utiliser un modèle disponible dans le processus ou importer une instance.",
                  "Leave 0 for the latest model. For a specific version, use a model available in the process or import an instance."],
      overlap:["Part commune aux zones traitées. Garder la valeur du processus au départ. En cas de raccord visible, essayer un recouvrement supérieur et contrôler à 1:1.",
               "Overlap between processing tiles. Start with the process default. If seams appear, try more overlap and inspect at 1:1."],
      remove_stars:["Pour obtenir une starless, laisser la suppression des étoiles active. Inspecter les étoiles brillantes et les petits nœuds de nébulosité après traitement.",
                    "Keep star removal on to make a starless image. Inspect bright stars and small knots of nebulosity afterwards."],
      remove_spikes:["Traiter les aigrettes autour des étoiles brillantes. Vérifier que les filaments proches des étoiles restent visibles.",
                     "Treat diffraction spikes around bright stars. Check that nearby filaments remain visible."],
      remove_aureoles:["Traiter les halos autour des étoiles. Comparer les nébulosités diffuses avec les originaux avant d’utiliser les copies.",
                       "Treat halos around stars. Compare diffuse nebulosity with the originals before using the copies."],
      remove_reflections:["Traiter les reflets stellaires. Examiner les grandes structures peu contrastées après génération.",
                          "Treat stellar reflections. Inspect large, low-contrast structures after generation."],
      output_stars:["Produire aussi une image séparée des étoiles. Pour la calibration, conserver l’original avec étoiles.",
                    "Also generate a separate star image. Keep the original with stars for calibration."],
      unscreen:["Choisir cette option si les étoiles générées seront réintégrées avec le mode Écran. Vérifier les réglages de la future recombinaison.",
                "Choose this if the extracted stars will be added back with Screen. Check your intended recombination settings."],
      stride:["Commencer par Standard. Si des raccords subsistent, essayer un pas plus petit et comparer les détails à 1:1.",
              "Start with Standard. If seams remain, try a smaller stride and compare detail at 1:1."],
      upsample:["Essayer le suréchantillonnage si de très petites étoiles subsistent. Contrôler les détails fins et prévoir davantage de mémoire.",
                "Try upsampling if very small stars remain. Check fine detail and allow for higher memory use."],
      highlightProtection:["Activer pour protéger les régions brillantes. Inspecter les cœurs d’étoiles et les zones lumineuses de la nébuleuse après traitement.",
                           "Enable to protect bright regions. Inspect stellar cores and luminous nebulosity after processing."],
      linear:["Utiliser pour les données encore linéaires. La STF de l’écran ne constitue pas un étirement permanent des pixels.",
              "Use for data that is still linear. The screen STF is not a permanent stretch of the pixels."],
      restoreClippedPixels:["Contrôler les zones affectées par l’écrêtage au cours du traitement, surtout autour des étoiles brillantes.",
                            "Inspect regions affected by clipping during processing, especially around bright stars."],
      shadows_clipping:["Seuil des ombres de l’étirement interne en mode linéaire. Commencer par la valeur du processus et contrôler les extensions faibles.",
                        "Shadow threshold for the internal linear-data stretch. Start with the process default and inspect faint extensions."],
      target_background:["Luminosité cible du fond pour l’étirement interne. Garder la valeur du processus pour le premier essai.",
                         "Target background brightness for the internal stretch. Use the process default for your first test."],
      mask:["Créer aussi une image des étoiles pour la contrôler ou la réutiliser. Garder les originaux avec étoiles pour les mesures.",
            "Also create a star image for inspection or reuse. Keep the original exposures with stars for measurements."]
   };
   if(tips[key])suiteTip(c,tr(...tips[key]));
}


function suiteMixerGuide(d,tr,mono){
   let g=new Control(d);
   g.sizer=new VerticalSizer;g.sizer.spacing=3;
   let bar=new HorizontalSizer;bar.spacing=6;g.sizer.add(bar);
   g.steps=[];
   for(let title of [tr("Sources","Sources"),tr("Données","Data"),
         mono?tr("Combinaison","Combination"):tr("Palette","Palette"),
         tr("Aperçu","Preview"),tr("Contrôle DATA","Check DATA"),tr("Création","Output")]){
      let label=new Label(g);label.caption=title;label.useRichText=true;
      label.setScaledFixedHeight(23);label.textAlignment=TextAlignment.HorzCenter|TextAlignment.VertCenter;
      bar.add(label,100);g.steps.push(label);
   }
   let line=new HorizontalSizer;line.spacing=6;g.sizer.add(line);
   g.hint=new Label(g);g.hint.useRichText=true;g.hint.wordWrapping=true;
   g.hint.setScaledFixedHeight(29);line.add(g.hint,100);
   g.button=new PushButton(g);g.button.visible=false;
   g.button.onClick=()=>{if(!d.updating&&!d.sourceIOBusy()&&g.action)g.action();};
   line.add(g.button);
   g.summary=new Label(d);g.summary.wordWrapping=true;g.summary.setScaledFixedHeight(28);
   g.coach=suiteCoach(g,g.steps,mono?1:0,tr,g.sizer);
   g.inputs=null;
   g.restart=()=>{
      g.modeChosen=false;g.mixChosen=false;g.pending="";g.created="";g.reviewed=false;g.error="";g.inProgress=false;
   };
   g.restart();
   g.edit=()=>{g.reviewed=false;g.created="";g.error="";};
   g.choose=()=>{g.edit();g.modeChosen=true;g.mixChosen=true;g.pending="";};
   g.draw=(stage,message,caption,action)=>{
      g.action=action;g.stage=stage;
      g.coach(stage);
      let text=(stage?"<b>"+tr("Étape ","Step ")+stage+"/6</b>   ":"<b>✓</b>   ")+
         String(message).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
      if(g.hint.text!=text)g.hint.text=text;
      if(g.lastCaption!==caption){
         g.button.visible=!!action;
         if(action)g.button.text=caption;
         g.lastCaption=caption;
      }
      g.hint.visible=true;
      if(g.lastStage===stage)return;
      g.lastStage=stage;
      g.steps.forEach((label,i)=>{
         let active=stage==i+1,done=!active&&(!stage||stage>i+1);
         label.text="<b>"+(done?"✓  ":"")+(i+1)+" · "+label.caption+"</b>";
         let style=active?"#185c95;color:#ffffff":done?"#dcf2eb;color:#125b49":"#e6e9ec;color:#4a5260";
         if(style!=label.lastStyle){label.styleSheet="QLabel {background-color:"+style+"; border-radius:3px;}";label.lastStyle=style;}
      });
   };
   return g;
}
function suiteMixerProgress(d,tr,state){
   let g=d.mixGuide;
   if(g.inputs!==state.inputs){
      g.restart();g.inputs=state.inputs;
   }
   g.summary.text=state.summary;
   let start=()=>{g.modeChosen=true;d.updateMixGuide();};
   let review=()=>{g.reviewed=true;d.updateMixGuide();};
   if(!state.loaded)return g.draw(1,state.first);
   if(g.inProgress)return g.draw(g.inProgress,g.inProgress==6?tr("Calcul de l’image à pleine résolution…","Rendering the full-resolution image…"):tr("Préparation de l’aperçu…","Preparing preview…"));
   if(d.dimensionIssue)return g.draw(1,d.dimensionIssue);
   if(g.pending&&state.apply)return g.draw(3,state.pendingText,state.applyText,state.apply);
   if(g.error)return g.draw(4,g.error);
   if(g.created)return g.draw(0,tr("Image créée dans PixInsight · ","Image created in PixInsight · ")+g.created);
   if(!g.modeChosen&&!state.current)return g.draw(2,state.data,tr("Continuer","Continue"),start);
   if(state.problem)return g.draw(3,state.problem,state.suggestText,state.suggest);
   if(!state.current){
      if(!g.mixChosen&&!state.prepared){
         if(state.suggest)return g.draw(3,state.mix,state.suggestText,state.suggest);
         return g.draw(3,state.mix,tr("Préparer l’aperçu","Prepare preview"),()=>d.preparePreview(true));
      }
      if(!state.prepared)return g.draw(4,tr("Cliquer sur « Préparer / rafraîchir » pour lire les sources et afficher le résultat.","Click Prepare / Refresh to read the sources and display the result."));
      return g.draw(4,state.auto?tr("Mise à jour de l’aperçu après le dernier réglage…","Updating the preview after the last edit…"):
         tr("L’aperçu est en attente. Cliquer sur « Actualiser » pour réutiliser les données préparées.","Preview pending. Click Update to reuse the prepared data."));
   }
   if(!g.reviewed)return g.draw(5,state.check,tr("Vérifier la sortie","Review output"),review);
   g.draw(6,state.output);
}
function suiteMixerButton(button,enabled){
   button.styleSheet=enabled?"QPushButton:enabled{background-color:#185c95; color:white; border:1px solid #134f80; border-radius:3px; font-weight:bold;} QPushButton:hover{background-color:#216eaa;} QPushButton:pressed{background-color:#103d66;}":"";
}


// Check only planes used together. Matching pixel dimensions alone do not prove registration.
function suiteDimensions(tr,find,labels,ids,names,groups,required=[],channels=false){
   let rows=labels.map((label,i)=>{
      let v=find(ids[i]),sz=v?v.image.width+" x "+v.image.height:"";
      return {label:label,view:v,size:sz,rank:0,hint:""};
   });
   let issue="";
   function mark(i,rank,hint){
      let row=rows[i];
      if(rank>row.rank){row.rank=rank;row.hint=hint||"";}
      if(rank==3&&!issue)issue=hint;
   }
   function compare(i,j){
      let a=rows[i],b=rows[j];
      if(a.size!=b.size){
         mark(j,3,names[j]+" ("+b.size+") "+tr("incompatible avec ","does not match ")+names[i]+" ("+a.size+").");
      }else if(a.view.id==b.view.id&&!(channels&&a.view.image.isColor)){
         let m=names[i]+" / "+names[j]+tr(" · Même vue, vérifier les attributions."," · Same view, check assignments.");
         mark(i,2,m);mark(j,2,m);
      }
   }
   for(let group of groups){
      let used=group.filter(i=>rows[i].view);
      for(let i of used)mark(i,1);
      if(!used.length)continue;
      let ref=used[0],count=i=>used.filter(j=>rows[j].size==rows[i].size).length;
      for(let i of used)if(count(i)>count(ref))ref=i;
      for(let i of used){
         if(rows[i].size!=rows[ref].size)compare(ref,i);
         for(let j of used)if(j<i&&rows[j].view.id==rows[i].view.id)compare(j,i);
      }
   }
   for(let i of required)if(!rows[i].view)mark(i,2,tr("Source requise · ","Required source · ")+names[i]);
   function linked(i,otherId,otherName,needed){
      let a=rows[i],v=find(otherId);
      if(!a.view)return;
      if(!v){
         if(needed)mark(i,2,otherName+tr(" · Image associée manquante."," · Paired image missing."));
         return;
      }
      let sz=v.image.width+" x "+v.image.height;
      if(sz!=a.size)mark(i,3,otherName+" ("+sz+") "+tr("incompatible avec ","does not match ")+names[i]+" ("+a.size+").");
      else if(v.id==a.view.id)mark(i,2,otherName+tr(" · Vérifier l’association."," · Check the pairing."));
   }
   function paint(){
      for(let r of rows){
         let label=r.label;
         if(!label)continue;
         let value=r.size||(r.rank==2?tr("Manque","Missing"):"");
         if(label.text!=value)label.text=value;
         let colors=["#e5e7eb;color:#58606b","#d8f3e8;color:#07563f","#ffedca;color:#874200","#fde1e1;color:#a01421"];
         let css="QLabel {border-radius:3px;background-color:"+colors[r.rank]+";}";
         if(label.dimRank!==r.rank){label.textAlignment=TextAlignment.HorzCenter|TextAlignment.VertCenter;label.styleSheet=css;label.dimRank=r.rank;}
         let info=r.hint||(r.rank?tr("Dimensions cohérentes. Vérifier aussi l’alignement.","Consistent size. Check registration separately."):
            tr("Source facultative ou inutilisée.","Optional or unused input."));
         let tip=(r.view?r.view.id+" · "+r.size+" px\n":"")+info;
         if(label.toolTip!=tip)label.toolTip=tip;
      }
      return issue;
   }
   return {linked:linked,paint:paint,mark:mark};
}


// A blink only supplies the viewport paint callback with an alternate bitmap.
// The working bitmap, sample buffers, histogram, export recipe and scroll ranges stay put.
function suiteBlinkBadge(g,box){
   let frame=box.blinkFrame;
   if(!frame)return;
   let t=frame.caption,f=box.font,p=box.logicalPixelsToPhysical(6),h=f.height+2*p;
   g.font=f;
   g.fillRect(p,p,3*p+f.width(t),p+h,new Brush(frame.side?0xff075b50:0xff134e84));
   g.pen=new Pen(0xffffffff);
   g.drawText(2*p,2*p+f.ascent,t);
}
function suiteBlink(d,tr,bar,osc=false){
   let b=d.blink={box:null,build:null,frames:null,running:false,held:false};
   let timer=b.timer=new Timer;timer.periodic=true;timer.interval=.5;
   let group=new Control(d),row=group.sizer=new HorizontalSizer;row.spacing=4;
   function button(text,w){
      let x=new PushButton(group);x.text=text;x.setScaledFixedWidth(w);row.add(x);return x;
   }
   let hold=b.hold=button(tr("Réf.","Ref."),50);
   let play=b.play=button("Blink",62);
   let speed=b.speed=new ComboBox(group);
   for(let t of [tr("0,25 s","0.25 s"),tr("0,5 s","0.5 s"),"1 s"])speed.addItem(t);
   speed.currentItem=1;speed.setScaledFixedWidth(74);row.add(speed);
   speed.toolTip=tr("Temps d’affichage de chaque image.","Time per image.");
   let shared=b.shared=new CheckBox(group);
   shared.text=tr("STF commune","Shared STF");shared.checked=true;
   shared.toolTip=tr("Pour Blink uniquement. Décocher pour étirer chaque image séparément.","Blink only. Uncheck to stretch each image independently.");
   row.add(shared);shared.visible=!osc;
   d.projectBar=new Control(d);bar.add(d.projectBar);
   d.regionBar=new Control(d);b.controls=group;
   b.stop=()=>{
      timer.stop();
      if(b.running){play.text="Blink";play.styleSheet="";}
      if(osc&&b.savedTitle){d.panes[1].title=b.savedTitle;b.savedTitle=null;}
      b.running=b.held=false;
      if(b.box&&b.box.blinkFrame){b.box.blinkFrame=null;b.box.viewport.update();}
   };
   b.bind=(box,names,build,stf=true)=>{
      b.stop();b.frames=null;b.box=box;b.build=build;b.names=names;
      let ok=!!build;
      hold.enabled=play.enabled=ok;
      shared.enabled=ok&&stf;
      let tip=ok?(osc?tr("À droite · ","Right pane · "):"")+names.join(" ↔ "):tr("Préparer deux images comparables pour activer Blink.","Prepare a comparable pair to enable Blink.");
      play.toolTip=tip+(ok?tr(" · Cliquer pour démarrer ou arrêter."," · Click to start or stop."):"");
      hold.toolTip=ok?tr("Maintenir pour afficher ","Hold to view ")+names[0]:tip;
   };
   b.clear=()=>{if(b.build||b.box)b.bind(null,null,null);};
   b.pair=(a,c,names)=>{
      let ok=a.bitmap&&c.bitmap&&a.bitmap.width==c.bitmap.width&&a.bitmap.height==c.bitmap.height;
      b.bind(c,names,ok?()=>[a.bitmap,c.bitmap]:null,false);
   };
   b.ready=()=>b.build&&d.host.active===d&&!d.host.switching&&!d.sourceIOBusy()&&!d.previewDirty;
   b.show=i=>{
      b.side=i;
      b.box.blinkFrame={side:i,caption:b.names[i],bitmap:b.frames[i]};
      b.box.viewport.update();
   };
   b.start=manual=>{
      if(!b.ready())return;
      try{
         if(!b.frames){
            let local=d.region&&d.region.local,target=b.box.localBitmap||b.box.bitmap;
            let frames=local?(local.blink?local.blink(shared.checked):local.images):b.build(shared.checked);
            if(frames.length!=2||frames.some(x=>!x||x.width!=target.width||x.height!=target.height))
               throw Error(tr("Dimensions d’aperçu incompatibles.","Incompatible preview dimensions."));
            b.frames=frames;
         }
         if(osc){
            b.savedTitle=d.panes[1].title;
            d.panes[1].title=tr("Blink · comparaison","Blink · comparison");
         }
         b.held=manual;b.running=!manual;b.show(0);
         if(!manual){
            play.text=tr("Arrêter","Stop");
            suiteMixerButton(play,true);timer.start();
         }
      }catch(e){b.stop();new MessageBox(String(e),"Blink",StdIcon.Error,StdButton.Ok).execute();}
   };
   timer.onTimeout=()=>{
      if(!b.running||!b.ready()){b.stop();return;}
      if(!b.held)b.show(1-b.side);
   };
   play.onClick=()=>{if(b.running)b.stop();else b.start(false);};
   hold.onPress=()=>{if(b.running){b.held=true;b.show(0);}else b.start(true);};
   hold.onRelease=()=>{if(!b.held)return;if(b.running){b.held=false;b.show(1);}else b.stop();};
   hold.onLoseFocus=()=>{if(b.held)b.stop();};
   speed.onItemSelected=i=>{
      if(i<0||i>2)return;
      timer.stop();timer.interval=[.25,.5,1][i];if(b.running)timer.start();
   };
   shared.onCheck=()=>{let resume=b.running;b.stop();b.frames=null;if(resume)b.start(false);};
   b.dispose=()=>{b.clear();timer.onTimeout=null;};
   b.bind(null,null,null);
}


// Invoke the same value handlers as a keyboard or slider edit. Do not
// change any native press, drag, wheel or single-click bindings.
function suiteSliderReset(control,value,tr,apply){
   let slider=control.slider||control;
   let reset=function(x,y,button){
      if(button!==undefined&&button!==MouseButton.Left)return;
      if(!slider.enabled||control.enabled===false)return;
      if(apply){apply(value);return;}
      control.setValue(value);
      if(control.onValueUpdated)control.onValueUpdated(value);
   };
   let hint=tr("Double-clic pour rétablir "+String(value).replace(".",","),"Double-click to reset to "+String(value));
   if((value===500||value===50)&&apply)hint=tr("Double-clic pour revenir à 50/50.","Double-click for 50/50.");
   slider.toolTip=(slider.toolTip?slider.toolTip+"\n":"")+hint;
   slider.onMouseDoubleClick=reset;
   if(control.label)control.label.onMouseDoubleClick=reset;
}

function suiteBindResets(h,tr){
   let d=h.rgb,l=h.mono,o=h.osc,reset=(c,v)=>suiteSliderReset(c,v,tr);
   for(let row of d.weightControls)for(let c of row)reset(c,0);
   for(let parts of d.offsetControls)for(let part of [parts.coarse,parts.fine])
      suiteSliderReset(part.slider,0,tr,()=>part.onValueUpdated(0));
   for(let k of Object.keys(d.foraxxControls))reset(d.foraxxControls[k],0);
   for(let c of d.gammaControls)reset(c,1);
   reset(d.neutralProtectionControl,0);reset(d.floorTargetControl,.01);
   reset(d.stfTargetControl,.25);reset(d.stfLinkControl,100);
   suiteSliderReset(d.hooSlider,50,tr,v=>d.setHooBalance(v));
   for(let c of l.weightControls)reset(c,100);
   reset(l.powerExponentControl,2);reset(l.floorTargetControl,.005);
   for(let c of l.sourceFloorControls)reset(c,.005);
   reset(l.stfTargetControl,.25);reset(l.ctRight,.25);
   for(let row of l.continuumControls)reset(row.amount,0);
   reset(l.continuumPreserve,50);reset(l.ctWeights[1],50);reset(l.ctWeights[2],50);
   for(let i=0;i<3;i++)reset(o.oxygenControls[i],i==2?0:100);
   for(let c of o.previewTargets)reset(c,.25);
   suiteSliderReset(o.balanceSlider,500,tr,v=>o.setBalance(v));
}

// The overview bitmap and the histogram stay global. Read native samples only
// after a selection, and display a separate bitmap in the same viewport.
// Limit temporary pixel buffers, never the size or shape of the selection.
// Each worker reads original image coordinates, including its convolution halo.
// Keep only the assembled bitmaps. Allocate an extra Blink frame on demand.
function suiteRegionRead(job,a){
   let total=a.width*a.height;
   if(total<=524288)return job.read(a,total);
   function compose(blink,shared){
      let result=[],pens=[],single=false;
      try{
         for(let y=a.y0;y<a.y1;y+=256)for(let x=a.x0;x<a.x1;x+=2048){
            let t=new Rect(x,y,Math.min(x+2048,a.x1),Math.min(y+256,a.y1));
            let piece=job.read(t,t.width*t.height);
            single=!!piece.blink;
            let tiles=blink?piece.blink(shared):piece.images;
            for(let i=0;i<tiles.length;i++){
               if(!tiles[i]){result[i]=null;continue;}
               if(!pens[i]){
                  result[i]=new Bitmap(a.width,a.height);
                  pens[i]=new Graphics(result[i]);
               }
               pens[i].drawBitmap(x-a.x0,y-a.y0,tiles[i]);
            }
            if(console.abortRequested)throw Error("ROI · "+a.width+" × "+a.height);
         }
      }finally{for(let g of pens)if(g)g.end();}
      return {images:result,blink:single&&!blink?shared=>compose(true,shared).images:null};
   }
   return compose(false,false);
}

function suiteRegion(d,boxes,tr){
   const r=d.region={boxes:boxes,drag:null,rect:null,job:null,saved:null,local:null};
   const bar=r.bar=d.regionBar,row=bar.sizer=new HorizontalSizer;
   const projects=d.projectBar,tools=projects.sizer=new HorizontalSizer;
   row.spacing=5;tools.spacing=5;
   function button(parent,text,action){
      let b=new PushButton(parent);b.text=text;b.onClick=action;parent.sizer.add(b);return b;
   }
   const heading=new Label(bar);heading.text=tr("Zone 1:1","1:1 region");row.add(heading);
   heading.toolTip=tr("Tracer un rectangle dans l’aperçu. Maj + glisser déplace la vue. Clic droit pour revenir à l’image entière.",
      "Drag a rectangle in the preview. Shift-drag to pan. Right-click for the full image.");
   const full=r.full=button(bar,tr("Vue entière","Full view"),()=>r.cancel());full.toolTip=heading.toolTip;
   let info=r.info=new Label(bar);info.setScaledMinWidth(130);info.setScaledFixedHeight(26);
   info.wordWrapping=true;row.add(info,100);row.add(d.blink.controls);
   r.openProject=button(projects,tr("Ouvrir un projet…","Open project…"),()=>suiteProjectDialog(d,true,tr));
   r.saveProject=button(projects,tr("Enregistrer le projet…","Save project…"),()=>suiteProjectDialog(d,false,tr));
   for(let b of [r.openProject,r.saveProject])suiteFitButton(b);
   r.notice=msg=>{info.text=msg;info.toolTip=msg;};
   r.update=()=>{
      let a=r.rect;
      full.enabled=!!a;
      if(d.updateScope)d.updateScope();
      r.notice(a?"X "+a.x0+"   Y "+a.y0+"     "+a.width+" × "+a.height+tr(" px · clic droit pour revenir"," px · right-click to return"):
         tr("Tracer un rectangle · Maj + glisser pour déplacer","Drag a rectangle · Shift-drag to pan"));
   };
   r.detach=(refresh=false)=>{
      if(refresh&&r.saved)r.position=boxes.map(b=>b.localBitmap?{zoom:b.zoom,fit:b.fit,x:b.horizontalScrollPosition,y:b.verticalScrollPosition}:null);
      if(!refresh)r.position=null;
      d.blink.stop();d.blink.frames=null;
      r.local=null;
      if(!r.saved)return;
      let old=r.saved;r.saved=null;
      for(let b of boxes)b.localBitmap=null;
      boxes.forEach((b,i)=>{
         let a=old[i];b.fit=a.fit;b.zoom=a.zoom;
         if(a.fit)b.zoomFit();
         else{b.updateRange();b.horizontalScrollPosition=a.x;b.verticalScrollPosition=a.y;}
      });
   };
   r.cancel=()=>{
      r.detach();r.drag=null;r.rect=null;
      for(let b of boxes)b.viewport.update();
      r.update();
   };
   r.clear=()=>{r.job=null;r.cancel();};
   r.choose=a=>{
      if(!a||!r.job||d.previewDirty)return;
      r.detach();r.rect=a;r.drag=null;r.draw();
   };
   r.draw=()=>{
      try{
         let a=r.rect,res=suiteRegionRead(r.job,a);
         if(!res||!res.images.some(Boolean)||res.images.some(im=>im&&(im.width!=a.width||im.height!=a.height)))
            throw Error(tr("Dimensions locales incorrectes.","Invalid local dimensions."));
         r.saved=boxes.map(b=>({fit:b.fit,zoom:b.zoom,x:b.horizontalScrollPosition,y:b.verticalScrollPosition}));
         r.local=res;
         boxes.forEach((b,i)=>{b.localBitmap=res.images[i]||null;});
         boxes.forEach((b,i)=>{
            if(!b.localBitmap)return;
            let prev=r.position&&r.position[i];
            if(prev&&prev.fit)b.zoomFit();
            else{
               b.fit=false;b.zoom=prev?prev.zoom:1;b.updateRange();
               b.horizontalScrollPosition=prev?prev.x:Math.floor(b.maxHorizontalScrollPosition/2);
               b.verticalScrollPosition=prev?prev.y:Math.floor(b.maxVerticalScrollPosition/2);
            }
            b.viewport.update();
         });
         r.position=null;
         r.update();
      }catch(e){r.cancel();r.notice(tr("Zone indisponible · ","Region unavailable · ")+String(e));}
   };
   r.offer=(key,w,h,step,read)=>{
      if(r.drag)r.cancel();
      if(r.saved)r.detach();
      if(r.job&&(r.job.key!==key||w!=r.job.w||h!=r.job.h))r.cancel();
      r.job={key:key,w:w,h:h,step:step,read:read};
      if(r.rect)r.draw();else r.update();
   };
   r.map=(b,x,y,clip)=>{
      let im=b.bitmap;if(!im||!r.job)return null;
      let w=Math.round(im.width*b.zoom),h=Math.round(im.height*b.zoom);
      if(!w||!h)return null;
      let ox=b.maxHorizontalScrollPosition>0?-b.horizontalScrollPosition:Math.floor((b.viewport.width-w)/2);
      let oy=b.maxVerticalScrollPosition>0?-b.verticalScrollPosition:Math.floor((b.viewport.height-h)/2);
      if(!clip&&(x<ox||x>=ox+w||y<oy||y>=oy+h))return null;
      // The final reduced block can be shorter than the other blocks.
      function coord(p,len,count,full){
         let u=Math.max(0,Math.min(count,p*count/len)),i=Math.min(count-1,Math.floor(u));
         return Math.min(full,i*r.job.step+(u-i)*Math.min(r.job.step,full-i*r.job.step));
      }
      return {x:coord(x-ox,w,im.width,r.job.w),y:coord(y-oy,h,im.height,r.job.h)};
   };
   r.selection=(b,x,y)=>{
      let start=r.drag,p=r.map(b,x,y,true);
      if(!start||!p)return null;
      if(x===start.x||y===start.y)return null;
      let x0=Math.max(0,Math.floor(Math.min(p.x,start.p.x))),y0=Math.max(0,Math.floor(Math.min(p.y,start.p.y)));
      let x1=Math.min(r.job.w,Math.ceil(Math.max(p.x,start.p.x))),y1=Math.min(r.job.h,Math.ceil(Math.max(p.y,start.p.y)));
      if(x1<=x0||y1<=y0)return null;
      return new Rect(x0,y0,x1,y1);
   };
   r.paint=(g,b,ox,oy,bw,bh)=>{
      if(!r.drag||!r.drag.area||!r.job)return;
      let a=r.drag.area,k=r.job.step;
      function at(u,max,n){return u>=max?1:u<=k*(n-1)?u/(k*n):((n-1)+(u-k*(n-1))/(max-k*(n-1)))/n;}
      let x=u=>ox+Math.round(bw*at(u,r.job.w,b.bitmap.width)),y=u=>oy+Math.round(bh*at(u,r.job.h,b.bitmap.height));
      g.fillRect(x(a.x0),y(a.y0),x(a.x1),y(a.y1),new Brush(0x302bd8ff));
      g.pen=new Pen(0xff42e7ff,2);g.drawRect(x(a.x0),y(a.y0),x(a.x1),y(a.y1));
   };
   for(let b of boxes){
      b.regionView=r;
      let v=b.viewport,press=v.onMousePress,move=v.onMouseMove,release=v.onMouseRelease,wheel=v.onMouseWheel;
      v.onMousePress=function(x,y,button,buttons,modifiers){
         if(d.sourceIOBusy())return;
         if(button===MouseButton.Right){
            if(r.drag||r.rect)r.cancel();
            return;
         }
         if(r.local||button===MouseButton.Middle||(modifiers&KeyModifier.Shift))
            return press.call(this,x,y,button,buttons,modifiers);
         if(button!==undefined&&button!==MouseButton.Left)return;
         if(!r.job||!b.bitmap||d.previewDirty){
            r.notice(tr("Préparer ou actualiser l’aperçu.","Prepare or update the preview."));return;
         }
         let p=r.map(b,x,y,false);if(!p)return;
         d.blink.stop();b.dragging=false;
         r.drag={b:b,x:x,y:y,p:p,job:r.job};
         r.drag.area=r.selection(b,x,y);
         for(let panel of boxes)panel.viewport.update();
      };
      v.onMouseMove=function(x,y,...args){
         if(!r.drag)return move.call(this,x,y,...args);
         if(r.drag.b!==b)return;
         let a=r.drag.area=r.selection(b,x,y);
         if(a)r.notice("X "+a.x0+"    Y "+a.y0+"     "+a.width+" × "+a.height+" px");
         for(let panel of boxes)panel.viewport.update();
      };
      v.onMouseRelease=function(x,y,...args){
         if(!r.drag)return release.call(this,x,y,...args);
         if(r.drag.b!==b||r.drag.job!==r.job||d.previewDirty||d.sourceIOBusy()){r.cancel();return;}
         let area=r.selection(b,x,y);
         if(area)r.choose(area);else r.cancel();
      };
      v.onMouseWheel=function(...args){if(!r.drag)wheel.apply(this,args);};
   }
   r.update();
}
// Projects only contain source references and processing parameters. Never
// execute a project or silently bind a same-named view to a different file.
function suiteProjectSnapshot(host){
   host.commitActive();
   let data=JSON.parse(JSON.stringify({
      format:"SHORGB-AIP",schema:1,version:suiteVersion,section:host.section,
      rgb:suiteRGB.state(),mono:suiteMono.state(),osc:suiteMono.osc.state(),nb:suiteMono.nb.state(),
      display:host.mono.continuumDisplay.currentItem,
      blink:[host.rgb,host.mono,host.osc,host.nb].map(d=>({speed:d.blink.speed.currentItem,shared:d.blink.shared.checked}))
   }));
   let m=data.mono,ids=new Set(data.rgb.ids.concat(m.ids,m.rgbIds,data.osc.ids,data.osc.starlessIds,data.nb.ids));
   for(let e of m.ct.links)if(e){ids.add(e.orig);ids.add(e.sl);}
   for(let e of m.ct.extracted)if(e&&ids.has(e.child))ids.add(e.parent);
   data.sources=[];
   for(let id of ids)if(id){
      let v=View.viewById(id);
      if(v&&!v.isNull)data.sources.push({id:id,path:v.window.filePath||"",width:v.image.width,height:v.image.height,
         color:v.image.isColor,revision:v.historyIndex});
   }
   return data;
}
function suiteProjectResolve(data,tr){
   let fail=()=>{throw Error(tr("Projet SHORGB-AIP invalide ou incompatible.","Invalid or incompatible SHORGB-AIP project."));};
   if(!data||data.format!="SHORGB-AIP"||data.schema!==1||!Number.isInteger(data.section)||data.section<0||data.section>4||
      !data.rgb||!data.mono||!data.osc||!data.mono.ct||!Array.isArray(data.sources)||data.sources.length>64)fail();
   let m=data.mono,o=data.osc;
   let groups=[[data.rgb.ids,6],[m.ids,3],[m.rgbIds,3],[o.ids,2],[o.starlessIds,2]];
   if(data.nb)groups.push([data.nb.ids,5]);else if(data.section==4)fail();
   for(let [ids,count] of groups)if(!Array.isArray(ids)||ids.length!=count||ids.some(id=>typeof id!="string"))fail();
   if(!Array.isArray(m.ct.links)||!Array.isArray(m.ct.extracted)||!Array.isArray(m.continuum)||m.continuum.length!=3||
      !Array.isArray(data.rgb.weights)||data.rgb.weights.length!=3||data.rgb.weights.some(row=>!Array.isArray(row)||row.length!=6))fail();
   let linked=Object.create(null),unresolved=new Set(),pending=new Map(),files=new Map();
   for(let a of data.sources){
      if(!a||typeof a.id!="string"||!/^[A-Za-z_][A-Za-z0-9_]*$/.test(a.id)||typeof a.path!="string"||
         !Number.isInteger(a.width)||!Number.isInteger(a.height)||typeof a.color!="boolean")fail();
   }
   for(let a of data.sources){
      let fits=v=>v&&!v.isNull&&v.image.width===a.width&&v.image.height===a.height&&v.image.isColor===a.color;
      let v=View.viewById(a.id);
      if(fits(v)&&(!a.path||v.window.filePath==a.path)){linked[a.id]=v.id;continue;}
      if(a.path&&File.exists(a.path)){
         try{
            if(!files.has(a.path))files.set(a.path,suiteMono.openProjectImage(a.path).windows);
            let candidates=files.get(a.path).map(w=>w.mainView).filter(fits);
            let found=candidates.find(view=>view.id==a.id);
            if(!found&&candidates.length==1)found=candidates[0];
            if(found){linked[a.id]=found.id;continue;}
         }catch(e){console.warningln(a.id+" · "+String(e));}
      }
      pending.set(a.id,a);
   }
   // Re-extract only unedited, unsaved monochrome children of a recovered colour image.
   let extractions=[];
   for(let i=0;i<6;i++){
      let e=m.ct.extracted[i];
      if(!e||!linked[e.parent])continue;
      let parent=View.viewById(linked[e.parent]),a=pending.get(e.child);
      if(!parent.image.isColor)continue;
      if(a&&!a.path&&!a.color&&a.revision===e.revision&&parent.image.width==a.width&&parent.image.height==a.height){
         try{
            let child=suiteMono.extractForProject(parent,i);
            linked[e.child]=child.id;
         }catch(err){console.warningln(String(err));}
      }
      if(linked[e.child]){
         let v=View.viewById(linked[e.child]);
         extractions[i]={parent:parent.id,history:parent.historyIndex,child:v.id,revision:v.historyIndex};
      }
   }
   function resolve(id){
      if(!id)return "";
      if(!linked[id])unresolved.add(id);
      return linked[id]||"";
   }
   for(let [ids,count] of groups)for(let i=0;i<count;i++)ids[i]=resolve(ids[i]);
   m.ct.links=m.ct.links.slice(0,6).map(e=>{
      if(!e)return null;
      let orig=resolve(e.orig),sl=resolve(e.sl);
      return orig&&sl&&orig!=sl?{orig:orig,sl:sl}:null;
   });
   m.ct.extracted=extractions;
   data.missing=[...unresolved];return data;
}
function suiteProjectApply(project){
   let lang=suiteRGB.state().language;
   suiteRGB.clear();suiteMono.clear();
   suiteRGB.load(project.rgb);suiteMono.load(project.mono);suiteMono.osc.load(project.osc);suiteMono.nb.load(project.nb||{});
   suiteRGB.state().language=suiteMono.state().language=lang;
   if(project.section==1||project.section==2)suiteMono.state().operation=project.section-1;
}
function suiteProjectInterface(host,p){
   if(Number.isInteger(p.display)&&p.display>=0&&p.display<8)host.mono.continuumDisplay.currentItem=p.display;
   [host.rgb,host.mono,host.osc,host.nb].forEach((d,i)=>{
      let b=Array.isArray(p.blink)&&p.blink[i];
      if(b&&[0,1,2].includes(b.speed)){d.blink.speed.currentItem=b.speed;d.blink.speed.onItemSelected(b.speed);}
      if(b&&typeof b.shared=="boolean")d.blink.shared.checked=b.shared;
   });
}
function suiteProjectDialog(d,open,tr){
   let h=d.host;
   if(d.sourceIOBusy()||h.switching)return;
   try{
      d.blink.stop();
      let picker=open?new OpenFileDialog:new SaveFileDialog;
      picker.caption=tr(open?"Ouvrir un projet SHORGB-AIP":"Enregistrer le projet SHORGB-AIP",
         open?"Open SHORGB-AIP project":"Save SHORGB-AIP project");
      picker.filters=[["SHORGB-AIP JSON","*.json"]];if(open)picker.multipleSelections=false;
      if(!picker.execute())return;
      let file=picker.filePath||picker.fileName;
      if(open){
         let project=suiteProjectResolve(JSON.parse(File.readTextFile(file)),tr);
         if(project.missing.length)new MessageBox(tr("Sources à réattribuer après ouverture · ","Reassign these missing inputs after opening · ")+
            project.missing.join(", "),"SHORGB-AIP",StdIcon.Warning,StdButton.Ok).execute();
         h.projectPending=project;h.ok();
      }else{
         if(!/\.json$/i.test(file)){
            file+=".json";
            if(File.exists(file)&&new MessageBox(tr("Remplacer le projet existant ?","Replace the existing project?"),"SHORGB-AIP",StdIcon.Warning,StdButton.Yes,StdButton.No).execute()!=StdButton.Yes)return;
         }
         let project=suiteProjectSnapshot(h);
         File.writeTextFile(file,JSON.stringify(project,null,2));
         let count=project.sources.filter(a=>!a.path&&!project.mono.ct.extracted.some(e=>e&&e.child==a.id&&e.revision==a.revision)).length;
         d.region.notice(tr("Projet enregistré.","Project saved.")+(count?"   "+count+tr(" vue(s) sans fichier à garder ouvertes."," unsaved view(s) to keep open."):""));
      }
   }catch(e){new MessageBox(String(e),"SHORGB-AIP",StdIcon.Error,StdButton.Ok).execute();}
}
function suiteRecipe(view,module,details){
   let recipe=JSON.stringify({script:"SHORGB-AIP",version:suiteVersion,module:module,recipe:details});
   try{
      view.setPropertyValue("SHORGBAIP:Recipe",recipe,PropertyType.String,PropertyAttribute.Storable|PropertyAttribute.Permanent);
   }catch(e){console.warningln("SHORGB-AIP · XISF · "+String(e));}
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
   [ [0,1,0,0,0,0], [0,0,1,0,0,0], [1,0,0,0,0,0] ], // HOS
   [ [1,0,0,0,0,0], [0,1,0,0,0,0], [0.5,0.5,0,0,0,0] ], // SII + Ha
   [ [1,0,0,0,0,0], [0.5,0,0.5,0,0,0], [0,0,1,0,0,0] ] // SII + OIII
];
var FIRST_MONO_PRESET=PRESET_MATRICES.length;
for(let s=0;s<6;++s)
   PRESET_MATRICES.push([0,1,2].map(()=>SOURCE_NAMES.map((name,i)=>i==s?1:0)));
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
   hooOxygen: 50, hooGains: null,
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
   restoreHooBalance(o);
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

function loadSettings(project)
{
   P = cloneDefaults();
   P.language = preferredLanguage();
   try
   {
      // A process icon owns its settings; ordinary launches use saved preferences.
      var fromInstance = (Parameters.isGlobalTarget || Parameters.isViewTarget) &&
                         Parameters.has( INSTANCE_KEY );
      var s = project?JSON.stringify(project):fromInstance ? Parameters.getString( INSTANCE_KEY ) :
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
      hooOxygen: P.hooOxygen,
      hooGains: P.hooGains && autoPalette(rgbAvailability())=="HOO" ? P.hooGains.slice() : null,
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

function rgbAvailability()
{
   return P.ids.map(id=>findView(id)!=null);
}

function matrixForCalculation(present=rgbAvailability())
{
   // Keep the stored coefficients intact. Missing inputs contribute zero.
   // RGB coefficients are gains, never normalized by the number of sources.
   return P.weights.map(row=>row.map((w,s)=>present[s]?w:0));
}

function matrixFits(matrix,present)
{
   return present.every((loaded,s)=>loaded || !sourceNeeded(s,matrix));
}

function paletteFits(palette,present)
{
   return P.mode==1 && palette.used.every((required,s)=>!required || present[s]);
}

function rgbMixIssue(matrix,present)
{
   if(!present.some(Boolean))return tr("Sélectionner les sources.","Select sources.");
   if(!P.dynamicPalette && !matrix.some(row=>row.some(w=>w>0)))
      return tr("Charger un preset ou augmenter un coefficient.","Load a preset or increase a coefficient.");
   return "";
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
   if(!palette){
      var problem=rgbMixIssue(matrix,rgbAvailability());
      if(problem)throw new Error(problem);
   }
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
   // An explicit matrix is used by Auto SHO and Auto HOO even while a dynamic palette is active.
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

// An explicit HOO run is safe only when the two narrowband planes stand alone.
// Keep the original three-line action when SII, Ha and OIII are all assigned.
function autoPalette(present)
{
   if(!present[1] || !present[2])return "";
   if(present[0])return "SHO";
   return present.slice(3).some(Boolean) ? "" : "HOO";
}

function autoLineSignal(values,source)
{
   if(values.length<16)
      throw new Error(source+tr(" · trop peu de pixels."," · too few pixels."));
   var p=sampledPercentiles(values,[0.001,0.9]), span=p[1]-p[0];
   if(!(span>1e-10) || !isFinite(span))
      throw new Error(source+tr(" · signal insuffisant au-dessus du pied."," · insufficient signal above the histogram foot."));
   return span;
}

// Keep the measurement separate from the editable red and blue matrix cells.
// Integer hundredths preserve the test7 rounding at the centre and prevent drift.
function hooPercent(value)
{
   return Math.round(clamp(safeNumber(value,50),0,100));
}

function hooGreenWeights(gains,oxygen)
{
   var share=hooPercent(oxygen);
   return gains.map((value,i)=>Math.round(Math.round(100*value)*(i?share:100-share)/100)/100);
}

function restoreHooBalance(o)
{
   P.hooOxygen=hooPercent(o.hooOxygen);
   var a=o.hooGains;
   P.hooGains=Array.isArray(a) && a.length==2 && a.every(v=>typeof v=="number" && v>=0.2 && v<=2.5)
      ? a.map(coefficientValue) : null;
}

function buildHooBalance(d)
{
   var panel=d.hooPanel=new Control(d);
   var row=panel.sizer=new HorizontalSizer;
   row.spacing=5;
   var title=d.hooTitle=new Label(panel);
   title.useRichText=true;
   title.minWidth=d.font.width(tr("Vert synthétique","Synthetic green"))+20;
   row.add(title);
   d.hooEdits=[];
   for(let i=0;i<2;++i)
   {
      let edit=new NumericEdit(panel);
      edit.label.text=(i?"OIII":"Ha")+" (%)";
      edit.setReal(false);
      edit.setRange(0,100);
      edit.onValueUpdated=value=>d.setHooBalance(i?value:100-value);
      d.hooEdits.push(edit);
   }
   row.add(d.hooEdits[0]);
   var slider=d.hooSlider=new HorizontalSlider(panel);
   slider.setRange(0,100);
   slider.stepSize=1;
   slider.pageSize=1;
   slider.setScaledMinWidth(110);
   slider.onValueUpdated=tick=>d.setHooBalance(tick);
   panel.toolTip=slider.toolTip=tr(
      "À gauche, Ha seul. À droite, OIII seul. Les pourcentages s’appliquent aux gains mesurés par Auto HOO. Modifier la balance remplace uniquement les deux coefficients du vert, arrondis au centième.",
      "Left for Ha only, right for OIII only. Percentages apply to the gains measured by Auto HOO. Changing the balance replaces only the two green coefficients, rounded to hundredths.");
   for(let dir of [-1,1])
   {
      let btn=new ToolButton(panel);
      btn.setScaledFixedSize(20,20);
      btn.text=dir<0?"◀":"▶";
      btn.toolTip=tr("Ajouter un point à ","Add one percentage point to ")+(dir<0?"Ha":"OIII");
      btn.onClick=()=>d.setHooBalance(P.hooOxygen+dir);
      row.add(btn);
      if(dir<0){d.hooLeft=btn;row.add(slider,100);}
      else d.hooRight=btn;
   }
   row.add(d.hooEdits[1]);
   var reset=d.hooReset=new PushButton(panel);
   reset.text="50 / 50";
   reset.setScaledFixedWidth(70);
   reset.toolTip=tr("Rétablir le vert à parts égales après équilibrage.","Restore equal contributions after gain balancing.");
   reset.onClick=()=>d.setHooBalance(50);
   row.add(reset);
   panel.visible=false;
}


function calculateAutoPalette(cache,kind)
{
   var planes=kind=="HOO"?[1,2]:[0,1,2], signals=[], gains=[0,0,0], logSum=0;
   for(var s of planes)
   {
      if(!cache.present[s])throw new Error(tr("Source manquante · ","Missing source · ")+SOURCE_NAMES[s]);
      signals[s]=autoLineSignal(cache.data[s],SOURCE_NAMES[s]);
      logSum+=Math.log(signals[s]);
   }
   // The reference is symmetric in the measured spans. Scale each input once
   // before splitting it between outputs according to the existing preset.
   var reference=Math.exp(logSum/planes.length), limited=[];
   for(var s of planes)
   {
      var gain=reference/signals[s];
      if(gain<0.2 || gain>2.5)limited.push(SOURCE_NAMES[s]);
      gains[s]=coefficientValue(clamp(gain,0.2,2.5));
   }
   var base=PRESET_MATRICES[kind=="HOO"?1:0];
   var weights=base.map(row=>row.map((v,s)=>v?Math.round(v*Math.round(100*gains[s]))/100:0));
   var hoo=kind=="HOO"?gains.slice(1,3):null;
   if(hoo)
   {
      var green=hooGreenWeights(hoo,P.hooOxygen);
      weights[1][1]=green[0];
      weights[1][2]=green[1];
   }
   return {weights:weights,coefficients:gains,limited:limited,hooGains:hoo};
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
   return JSON.stringify([matrixForCalculation(),P.backgroundNormalization,P.histFloorTarget,P.offsetsCoarse,P.offsetsFine,gamma,protection]);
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

function previewBitmap( cache, mix, stf=displaySTFParameters(mix) )
{
   var image = new Image( cache.ww, cache.wh, 3, ColorSpace.RGB, 32, PixelSampleType.Float );
   try
   {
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
         var bmp = self.blinkFrame ? self.blinkFrame.bitmap : (self.localBitmap||self.bitmap);
         if ( bmp != null )
         {
            var bw = Math.round( bmp.width * self.zoom );
            var bh = Math.round( bmp.height * self.zoom );
            var ox = ( self.maxHorizontalScrollPosition > 0 ) ? -self.horizontalScrollPosition : Math.floor( ( this.width - bw ) / 2 );
            var oy = ( self.maxVerticalScrollPosition > 0 ) ? -self.verticalScrollPosition : Math.floor( ( this.height - bh ) / 2 );
            g.drawScaledBitmap( new Rect( ox, oy, ox + bw, oy + bh ), bmp );
            if(self.regionView)self.regionView.paint(g,self,ox,oy,bw,bh);
            if(self.blinkFrame)suiteBlinkBadge(g,self);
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
   var bmp = this.localBitmap||this.bitmap;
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
   var bmp = this.localBitmap||this.bitmap;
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
   if(this.regionView&&this.regionView.saved)this.regionView.detach(true);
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
   suiteRecipe(view,"SHORGB",{ids:P.ids,mode:P.mode,matrix:palette?null:matrix,
      palette:P.dynamicPalette,finish:finish,offsets:palette?null:offsets,shifts:correction.shifts,
      gamma:P.midtonesGamma,background:P.backgroundNormalization,foot:P.histFloorTarget,
      transform:transform,stf:outputSTF});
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

function sourceAssignmentProblem( view, index, ids, manual=false )
{
   if ( view == null || view.isNull ) return "";
   var image = view.image;
   if ( image.isComplex ) return tr("Les images complexes ne sont pas prises en charge.","Complex images are not supported.");
   if ( index < 3 && image.isColor )
      return SOURCE_NAMES[index] + tr(" nécessite une image monochrome."," requires a monochrome image.");
   if ( image.isColor && image.numberOfChannels < 3 )
      return tr("L'image couleur doit posséder trois canaux RGB.","A color image must have three RGB channels.");
   if(manual)return "";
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

function rgbSizes(d){
   let palette=dynamicPaletteById(P.dynamicPalette);
   let slots=[0,1,2,3,4,5].filter(i=>!palette||palette.used[i]);
   let ds=suiteDimensions(tr,findView,d.sourceDimensions,P.ids,SOURCE_NAMES,[slots],palette?slots:[],true);
   d.dimensionIssue=ds.paint();
   return d.dimensionIssue;
}


function rgbRegionPlan(mix){
   let palette=dynamicPaletteById(P.dynamicPalette),matrix=matrixForCalculation();
   let plan=palette||makeMixPlan(matrix),sources=collectSources(matrix,palette),offsets=effectiveOffsets();
   let shifts=mix.floorCorrection?mix.floorCorrection.shifts:[0,0,0],transform=mix.transform;
   let finish=palette?Object.assign({},P.foraxxFinishes[palette.id]):null;
   let gamma=activeMidtonesGammaExponents(),neutral=activeNeutralProtection(gamma);
   return (rect,n)=>{
      let input=readMixBlock(sources,plan,rect,n),out;
      if(palette)out=dynamicRGB(input,palette,n,true,finish);
      else{
         out=[new Float32Array(n),new Float32Array(n),new Float32Array(n)];
         for(let c=0;c<3;c++)for(let i=0;i<n;i++)
            out[c][i]=normalizedOutputSample(mixedSample(input,plan,c,i)+shifts[c]+offsets[c],transform,false);
      }
      applyMidtonesGamma(out,n,gamma,neutral);
      return out;
   };
}
function rgbRegion(d,cache,mix,initial){
   let current=rgbRegionPlan(mix);
   if(!initial.local)initial.local=current;
   d.region.offer(JSON.stringify(P.ids),cache.width,cache.height,cache.step,(a,n)=>{
      let size={ww:a.width,wh:a.height},out=current(a,n),stf=displaySTFParameters(mix);
      let bitmap=previewBitmap(size,{out:out},stf);
      return {images:[bitmap],blink:shared=>[
         previewBitmap(size,{out:initial.local(a,n)},shared?stf:displaySTFParameters(initial)),bitmap]};
   });
}


function rgbBlink(d,cache,mix){
   // A reduced mix owns its output arrays. Keep those, never the source cache.
   let key=JSON.stringify([P.ids,cache.ww,cache.wh,P.mode]);
   if(!d.initialRGB||key!=d.initialRGB.key)
      d.initialRGB={key:key,out:mix.out,stfStatistics:mix.stfStatistics};
   let initial=d.initialRGB,box=d.previewBox;
   if(d.region)rgbRegion(d,cache,mix,initial);
   d.blink.bind(box,[tr("Mixage initial","Initial mix"),tr("Mixage actuel","Current mix")],shared=>{
      let stf=displaySTFParameters(shared?mix:initial);
      return [initial.out===mix.out?box.bitmap:previewBitmap(cache,initial,stf),box.bitmap];
   },P.mode==0&&P.linearDisplayMode!=2);
}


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

   this.titleLabel=suiteHeading(this);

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
   suiteBlink(this,tr,headerRow);
   headerRow.add( this.languageCombo );
   this.helpButton=suiteHelpButton(this);
   headerRow.add(this.helpButton);

   this.mixGuide=suiteMixerGuide(this,tr,false);
   // Six explicit inputs, with independent file opening and assignment tools.
   this.sourcesGroup = new GroupBox(this);
   this.sourcesGroup.title = tr("1 · Sources — fichiers et vues","1 · Sources — files and views");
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
   this.optionsGroup.title=tr("2 · Données et affichage","2 · Data and display");
   this.paletteGroup=new GroupBox(this);this.paletteGroup.title=tr("3 · Palette et mixage","3 · Palette and mix");
   this.footGroup=new GroupBox(this);this.footGroup.title=tr("Fond et réglages avancés","Background and advanced settings");

   this.advancedCheck = new CheckBox( this.footGroup );
   this.advancedCheck.text = tr( "Réglages avancés", "Advanced settings" );
   this.advancedCheck.checked = P.showAdvanced;
   this.advancedCheck.toolTip = tr(
      "Afficher les offsets, la qualité du preview et le gamma des tons moyens. Les réglages actifs restent appliqués lorsque les panneaux sont repliés.",
      "Show offsets, preview quality and midtone gamma. Active adjustments are applied when the panels are collapsed." );
   this.advancedGroup = new GroupBox( this );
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
      self.mixGuide.modeChosen=true;self.mixGuide.pending="";
      if ( idx == 0 && P.dynamicPalette != "" )
      {
         self.returnToMatrix();
         return;
      }
      self.refreshRGBInputs();
      self.schedulePreview();
   };

   // Positive histogram-foot alignment --------------------------------------
   this.backgroundCheck = new CheckBox( this.footGroup );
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
   this.floorTargetControl = new NumericControl( this.footGroup );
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
      self.previewDirty = true;self.mixGuide.edit();self.updateMixGuide();
      self.timer.stop();
      self.statusLabel.text = tr( "<b><font color=\"#cc2020\">Qualité modifiée : préparer/rafraîchir le preview.</font></b>", "<b><font color=\"#cc2020\">Quality changed: prepare/refresh the preview.</font></b>" );
   };

   var os = new VerticalSizer;
   os.margin=5;os.spacing=3;
   var modeRow = new HorizontalSizer;
   modeRow.spacing = 5;
   var modeLab = new Label( this.optionsGroup ); modeLab.text = tr( "Données :", "Data:" );
   modeRow.add( modeLab ); modeRow.add( this.modeCombo ); modeRow.addStretch();
   var qRow = new HorizontalSizer;
   qRow.spacing = 5;
   var qLab = new Label( this.advancedGroup ); qLab.text = tr( "Preview :", "Preview:" );
   qRow.add( qLab ); qRow.add( this.previewSizeCombo ); qRow.addStretch();
   os.add( modeRow );
   var feet=new VerticalSizer;feet.margin=5;feet.spacing=3;
   feet.add(this.backgroundCheck);feet.add(this.floorTargetControl);
   os.add( displayRow );
   os.add( this.stfTargetControl );
   os.add( this.stfLinkControl );
   feet.add(this.advancedCheck);this.footGroup.sizer=feet;
   var advancedSizer = new VerticalSizer;
   advancedSizer.margin = 6;
   advancedSizer.spacing = 5;
   for ( var c = 0; c < 3; ++c )
      advancedSizer.add(this.offsetControls[c]);
   advancedSizer.add( qRow );
   this.advancedGroup.sizer = advancedSizer;

   this.optionsGroup.sizer = os;

   // Histogram ---------------------------------------------------------------
   this.histGroup = new GroupBox( this );
   this.histGroup.title = tr("5 · Histogramme DATA de sortie","5 · Output DATA histogram");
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
   this.clipLabel.setMinHeight(this.logicalPixelsToPhysical(43));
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
   this.rgbPresent=rgbAvailability();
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
            if ( self.updating || P.dynamicPalette || !self.rgbPresent[s] ) return;
            value = coefficientValue(value);
            self.mixGuide.choose();
            P.weights[o][s] = value;
            if(o==1 && (s==1 || s==2) && P.hooGains)self.syncHooBalance();
            if ( nc.value != value ) nc.setValue(value);
            self.updateSums();
            self.updatePresetFromMatrix();
            self.schedulePreview();
         };
         // Integer hundredths keep every click exact, including after typing.
         nc.stepCoefficient = function( direction )
         {
            if ( self.updating || self.rendering || self.checkingPreviewRange || P.dynamicPalette || !self.rgbPresent[s] ) return;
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
   buildHooBalance(this);

   // Presets -----------------------------------------------------------------
   this.presetCombo = new ComboBox( this );
   this.rgbPresetIds=[];
   this.presetButton = new PushButton( this );
   this.presetButton.text = tr( "Charger preset", "Load preset" );
   this.presetButton.onClick = function() { self.applyPreset(self.rgbPresetIds[self.presetCombo.currentItem]); };
   this.presetCombo.toolTip = tr(
      "FORAXX SHO (SII, Ha, OIII) et FORAXX HOO (Ha, OIII) utilisent des couches déjà étirées en mode Non-linéaire. Charger preset prépare leur aperçu et applique leur finition réglable. Personnalisé / Matrice retrouve la matrice précédente.",
      "FORAXX SHO (SII, Ha, OIII) and FORAXX HOO (Ha, OIII) use already stretched channels in Nonlinear mode. Load preset prepares their preview and applies the adjustable finish. Custom / Matrix returns to the previous matrix." );
   this.presetCombo.onItemSelected=function(){
      if(self.updating)return;
      self.updatePresetButton();self.mixGuide.pending=self.presetButton.enabled?"preset":"";
      self.updateMixGuide();
   };

   this.autoSHOButton = new PushButton( this );
   this.autoSHOButton.setScaledFixedWidth(82);
   this.autoSHOButton.onClick = function()
   {
      if(!self.autoSHOButton.enabled || self.sourceIOBusy())return;
      self.timer.stop();
      self.syncIds();
      var kind=autoPalette(rgbAvailability());
      if(!kind){self.refreshSourceLists();return;}
      self.mixGuide.choose();self.mixGuide.inProgress=4;self.updateMixGuide();
      self.autoSHOButton.enabled=false;
      var enabled=self.enabled;
      self.enabled=false;
      try
      {
         var cache=buildPreviewCache(self,false,PRESET_MATRICES[kind=="HOO"?1:0]);
         var result=calculateAutoPalette(cache,kind);
         // Only modify the mix once every required plane has been measured.
         P.dynamicPalette="";
         P.backgroundNormalization=true;
         P.histFloorTarget=0.05;
         P.offsetsCoarse=[0,0,0];
         P.offsetsFine=[0,0,0];
         P.linearDisplayMode=0;
         P.stfLink=100;
         self.setMatrix(result.weights,false,result.hooGains);
         self.refreshControlsFromP();
         if(P.previewAuto)
         {
            self.refreshPreview();
            if(self.previewDirty)return;
         }
         else self.schedulePreview();
         var c=result.coefficients;
         var msg="Auto "+kind+" · "+(kind=="SHO"?format("SII %.2f · ",c[0]):"")+format("Ha %.2f · OIII %.2f",c[1],c[2]);
         if(result.limited.length)msg+=tr(" · limite atteinte pour "," · gain limited for ")+result.limited.join(", ");
         if(!P.previewAuto)msg+="<br/>"+self.manualPreviewMessage();
         self.statusLabel.text=msg;
      }
      catch(e)
      {
         var msg="Auto "+kind+" · "+errText(e);self.mixGuide.error=msg;
         self.statusLabel.text='<b><font color="#cc2020">'+sourceHtml(msg)+'</font></b>';
         showError(self,sourceHtml(msg));
      }
      finally
      {
         self.enabled=enabled;
         self.updateAutoButton();self.mixGuide.inProgress=false;self.updateMixGuide();
      }
   };


   // Preview -----------------------------------------------------------------
   this.previewBox = new PreviewBox( this );
   // The preview takes the remaining height after the palette and gamma panels.
   this.previewBox.setMinSize( this.logicalPixelsToPhysical( 700 ), this.logicalPixelsToPhysical( 160 ) );

   this.prepareButton = new PushButton( this );
   this.prepareButton.text=tr("4 · Préparer / rafraîchir","4 · Prepare / refresh");suiteMixerButton(this.prepareButton,true);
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
   this.foraxxFinishGroup.title = tr("3 · Finition FORAXX","3 · FORAXX finish");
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
   presetRow.add( pLab ); presetRow.add( this.presetCombo,100 ); presetRow.add( this.presetButton );
   presetRow.add( this.autoSHOButton );

   var personalRow = new HorizontalSizer;
   personalRow.spacing = 5;
   var personalLabel = new Label(this);
   personalLabel.text = tr("Préréglages perso :","Personal presets:");
   this.personalPresetCombo = new ComboBox(this);
   this.personalPresetCombo.setScaledMinWidth(80);
   this.personalPresetCombo.onItemSelected=function(){
      self.updatePersonalPresetButtons();
      if(!self.updating){self.mixGuide.pending=self.selectedPersonalPresetName()?"personal":"";self.updateMixGuide();}
   };
   this.loadPersonalPresetButton = new PushButton(this);
   this.loadPersonalPresetButton.text = tr("Charger","Load");
   this.loadPersonalPresetButton.onClick = function() { self.applyPersonalPreset(); };
   this.savePersonalPresetButton = new PushButton(this);
   this.savePersonalPresetButton.text = tr("Enregistrer…","Save…");
   this.savePersonalPresetButton.onClick = function() { self.savePersonalPreset(); };
   this.personalPresets = [];
   personalRow.add(personalLabel);
   personalRow.add(this.personalPresetCombo,100);
   suiteFitButton(this.loadPersonalPresetButton);
   suiteFitButton(this.savePersonalPresetButton);
   personalRow.add(this.loadPersonalPresetButton);
   personalRow.add(this.savePersonalPresetButton);

   // Left / right columns ----------------------------------------------------
   this.leftColumn = new Control( this );
   var ls = new VerticalSizer;
   ls.spacing=4;
   ls.add( this.sourcesGroup );
   ls.add( this.optionsGroup );
   this.paletteGroup.sizer=new VerticalSizer;this.paletteGroup.sizer.spacing=4;this.paletteGroup.sizer.margin=5;
   this.paletteGroup.sizer.add(presetRow);this.paletteGroup.sizer.add(personalRow);
   ls.add(this.paletteGroup);ls.add(this.footGroup);ls.add(this.histGroup,100);
   this.leftColumn.sizer = ls;
   this.leftColumn.setMinWidth( this.logicalPixelsToPhysical( 430 ) );

   this.rightColumn = new Control( this );
   var rs = new VerticalSizer;
   rs.spacing = 6;
   rs.add( pr );
   rs.add( this.unlinkedWarningLabel );
   rs.add( this.foraxxFinishGroup );
   rs.add( this.gammaGroup );
   rs.add(this.regionBar);
   rs.add( this.previewBox, 100 );
   rs.add( this.hooPanel );
   rs.add( this.matrixGroup );
   rs.add(this.advancedGroup);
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
      self.mixGuide.restart();self.refreshControlsFromP();self.initialRGB=null;
      if ( wasDynamic ) self.refreshPalettePreview();
      else self.schedulePreview();
   };

   this.applyButton = new PushButton( this );
   this.applyButton.text=tr("6 · Créer l’image finale","6 · Create final image");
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
      self.blink.stop();
      self.rendering = true;
      self.enabled = false;
      try
      {
         self.mixGuide.choose();self.mixGuide.inProgress=6;self.updateMixGuide();
         var output=fullRender(self);self.mixGuide.created=output.mainView.id;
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
         self.rendering = false;self.mixGuide.inProgress=false;self.updateMixGuide();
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
   br.add(this.mixGuide.summary,100);
   br.add( this.applyButton );
   br.add( this.closeButton );

   this.sizer = new VerticalSizer;
   this.sizer.margin = 8;
   this.sizer.spacing = 6;
   this.sizer.add( headerRow );
   this.sizer.add(this.mixGuide);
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

   this.refreshRGBInputs();
   this.advancedExpanded=!!P.showAdvanced;
   this.advancedGroup.visible=this.advancedExpanded;
   this.gammaGroup.visible=this.advancedExpanded&&P.mode==1;
   this.adjustToContents();
   this.compactSize={width:this.width,height:this.height};
   this.updateMixGuide();
}
updateMixGuide(){
   let g=this.mixGuide;
   if(!g||!this.timer||!this.rgbPresent)return;
   if(this.previewDirty)this.blink.clear();
   let present=this.rgbPresent,loaded=present.some(Boolean),auto=autoPalette(present);
   let palette=dynamicPaletteById(P.dynamicPalette),matrix=matrixForCalculation(present);
   let missing=palette?[]:OUTPUT_NAMES.filter((name,i)=>!matrix[i].some(v=>v>0));
   let names=SOURCE_NAMES.filter((name,i)=>present[i]&&(palette?palette.used[i]:sourceNeeded(i,matrix)));
   let data=P.mode?tr("Non-linéaire","Nonlinear"):tr("Linéaire","Linear");
   let label=presetIndexForMatrix(matrix);
   let recipe=palette?tr(palette.french,palette.english):P.hooGains&&auto=="HOO"?"HOO":
      (["SHO","HOO","RGB","SHORGB 80/20","HOORGB 80/20",null,"HαRGB","Hα–OIII–RGB",tr("HOO direct","Direct HOO"),"HSO","HOS"][label]||tr("Matrice","Matrix"));
   let ref=auto?"Auto "+auto:"";
   let suggestion=auto&&missing.length?()=>this.autoSHOButton.onClick():null;
   if(!auto&&missing.length){
      let preset=this.rgbPresetIds.find(id=>id>=0&&id<PRESET_MATRICES.length&&id!=5&&PRESET_MATRICES[id].every(row=>row.some(v=>v>0)));
      if(preset!==undefined){
         ref=tr("Charger ","Load ")+this.presetCombo.itemText(this.rgbPresetIds.indexOf(preset));
         suggestion=()=>this.applyPreset(preset);
      }
   }
   let msg=auto?tr("Choisir un préréglage, régler la matrice ou lancer ","Select a preset, edit the matrix or run ")+ref+".":
      tr("Charger un préréglage adapté aux couches disponibles ou ajuster la matrice.","Load a preset for the available layers or adjust the matrix.");
   let warn=missing.length?tr("Sans contribution · ","No contribution · ")+missing.join(", ")+". ":"";
   let pending=g.pending=="personal"?this.loadPersonalPresetButton:this.presetButton;
   let check=palette?tr("Ajuster la finition FORAXX et vérifier l’histogramme DATA. La matrice et les offsets sont suspendus.","Adjust the FORAXX finish and inspect DATA. Matrix and offsets are suspended."):
      P.hooGains&&auto=="HOO"?tr("Ajuster la balance du vert synthétique et contrôler les trois canaux dans l’histogramme DATA.","Adjust synthetic green balance and inspect the three channels in the DATA histogram."):
      tr("Vérifier le pied et les trois canaux dans l’histogramme DATA. Affiner les coefficients de la matrice.","Check the histogram foot and all three DATA channels. Fine-tune the matrix coefficients.");
   suiteMixerProgress(this,tr,{
      inputs:JSON.stringify(P.ids),loaded:loaded,auto:P.previewAuto,prepared:CACHE!=null,
      current:!this.previewDirty&&!!this.lastMix&&!!this.previewBox.bitmap,
      first:tr("Attribuer les couches alignées SII, Ha, OIII ou RVB. Les préréglages suivent les sources disponibles.",
               "Assign registered SII, Ha, OIII or RGB layers. Presets follow the available sources."),
      data:P.mode?tr("Images déjà étirées · affichage direct. Les palettes FORAXX nécessitent Ha et OIII.","Already stretched images · direct display. FORAXX palettes require Ha and OIII."):
         tr("Vérifier le mode des sources. En linéaire, la STF règle l’affichage. Choisir Non-linéaire pour des images déjà étirées.",
            "Check the source mode. For linear data, STF controls display. Choose Nonlinear for stretched images."),
      problem:this.rgbError?tr("Aucune contribution active. Choisir un préréglage ou augmenter un coefficient de la matrice.","No active contribution. Choose a preset or increase a matrix coefficient."):"",mix:warn+msg,suggestText:ref,suggest:suggestion,
      pendingText:g.pending=="personal"?tr("Charger le préréglage personnel sélectionné pour appliquer ses réglages.","Load the selected personal preset to apply its settings."):
          tr("Le préréglage sélectionné attend son chargement. Les réglages actuels restent actifs.","The selected preset has not been loaded yet. Current settings are still active."),
      apply:pending.enabled?()=>pending.onClick():null,applyText:pending.text,
      check:warn+check,
      output:warn+(P.mode?tr("Vérifier la finition et le gamma puis cliquer sur « Créer l’image finale ».","Check finishing and gamma, then click Create final image."):
         tr("Cliquer sur « Créer l’image finale ». Les pixels restent linéaires, même avec la STF.","Click Create final image. Pixels remain linear even when STF is enabled.")),
      summary:loaded?"6 · RGB   |   "+data+"   ·   "+recipe+"   ·   "+(names.join(" + ")||"—")+(missing.length?"   ·   "+warn:""):""
   });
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
      presetId: this.rgbPresetIds[this.presetCombo.currentItem],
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
   var item=this.rgbPresetIds.indexOf(state.presetId);
   if(item>=0)this.presetCombo.currentItem=item;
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
      if(state.lastMix&&state.lastMix.cacheReference)rgbBlink(this,state.lastMix.cacheReference,state.lastMix);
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
   this.updateMixGuide();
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
   this.mixGuide.edit();this.initialRGB=null;this.blink.clear();if(this.region)this.region.clear();this.updateMixGuide();
   if ( this.previewBox ) this.previewBox.setBitmap(null);
   if ( this.histControl ) this.histControl.setData(zeroHist4());
   if ( this.clipLabel ) this.clipLabel.text = "";
   if ( this.statusLabel ) this.statusLabel.text = this.rgbError || tr(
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
   this.refreshRGBInputs();
   if ( changed ) this.invalidateSourcePreview();
}

setSourceView( index, view )
{
   if ( this.sourceIOBusy() ) return false;
   if ( view != null && !view.isNull && !view.isMainView ) view = view.window.mainView;
   var id = view == null || view.isNull ? "" : view.id;
   var problem = sourceAssignmentProblem(id == "" ? null : view,index,P.ids,true);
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
               var problem = sourceAssignmentProblem(view,targetIndex,P.ids,true);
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

syncHooBalance()
{
   var active=P.hooGains!=null && !P.dynamicPalette && autoPalette(this.rgbPresent)=="HOO";
   this.hooPanel.visible=active;
   if(!active)return;
   var old=this.updating;
   this.updating=true;
   try
   {
      var share=P.hooOxygen, green=hooGreenWeights(P.hooGains,share);
      var manual=green[0]!=P.weights[1][1] || green[1]!=P.weights[1][2];
      this.hooTitle.text="<b>"+(manual?tr("Vert manuel","Manual green"):tr("Vert synthétique","Synthetic green"))+"</b>";
      this.hooTitle.toolTip=manual?tr(
         "Le vert a été ajusté dans la matrice. La prochaine modification de la balance réappliquera les gains Auto HOO au vert.",
         "Green was edited in the matrix. The next balance change will reapply the Auto HOO gains to green."):this.hooPanel.toolTip;
      this.hooSlider.value=share;
      this.hooEdits[0].setValue(100-share);
      this.hooEdits[1].setValue(share);
      this.hooLeft.enabled=share>0;
      this.hooRight.enabled=share<100;
   }
   finally{this.updating=old;}
}

setHooBalance(value)
{
   if(this.updating || this.sourceIOBusy() || !P.hooGains || P.dynamicPalette || autoPalette(this.rgbPresent)!="HOO")return;
   P.hooOxygen=hooPercent(value);
   var green=hooGreenWeights(P.hooGains,P.hooOxygen);
   this.updating=true;
   try
   {
      for(var i=0;i<2;++i)
      {
         P.weights[1][1+i]=green[i];
         this.weightControls[1][1+i].setValue(green[i]);
      }
   }
   finally{this.updating=false;}
   this.mixGuide.choose();this.syncHooBalance();
   this.updateSums();
   this.updatePresetFromMatrix();
   this.schedulePreview();
}


updateAutoButton()
{
   var kind=autoPalette(this.rgbPresent);
   this.autoSHOButton.text="Auto "+(kind||"SHO");
   this.autoSHOButton.enabled=!!kind&&!this.dimensionIssue;
   var tip=kind=="HOO"?
      tr("Ha donne le rouge et OIII le bleu. Après Auto HOO, ajuster le vert synthétique avec la balance Ha/OIII au-dessus de la matrice.",
         "Ha supplies red and OIII supplies blue. After Auto HOO, adjust synthetic green with the Ha/OIII balance above the matrix."):
      tr("SII donne le rouge, Ha le vert et OIII le bleu.","SII supplies red, Ha green and OIII blue.");
   this.autoSHOButton.toolTip=kind?
      "<p>"+tip+"</p>"+tr("<p>Remplace la matrice. Les gains de 0,20 à 2,50 équilibrent le signal entre les centiles 0,1 et 90. Les curseurs restent modifiables.</p><p>Pied protégé à 0,05, offsets à zéro et STF liée en linéaire.</p>",
         "<p>Replaces the matrix. Gains from 0.20 to 2.50 balance signal between the 0.1st and 90th percentiles. Sliders remain editable.</p><p>Protected foot at 0.05, zero offsets and linked STF for linear data.</p>"):
      tr("Charger SII, Ha et OIII pour Auto SHO, ou uniquement Ha et OIII pour Auto HOO.",
         "Load SII, Ha and OIII for Auto SHO, or just Ha and OIII for Auto HOO.");
}


refreshRGBInputs()
{
   var present=rgbAvailability(), count=present.filter(Boolean).length;
   var palette=dynamicPaletteById(P.dynamicPalette);
   if(palette && !paletteFits(palette,present))
   {
      P.dynamicPalette="";
      this.invalidateSourcePreview();
   }
   var old=this.updating;
   this.updating=true;
   try
   {
      this.rgbPresent=present;
      for(var row=0;row<3;++row)
         for(var s=0;s<6;++s)
         {
            var control=this.weightControls[row][s];
            control.enabled=present[s];
            control.setValue(present[s]?P.weights[row][s]:0);
            control.toolTip=present[s]?"":tr("Source absente. Coefficient mémorisé.","No source assigned. Coefficient retained.");
         }
      this.updateAutoButton();
      this.presetCombo.clear();
      this.rgbPresetIds=[];
      var add=(id,name)=>{this.rgbPresetIds.push(id);this.presetCombo.addItem(name);};
      if(count)
      {
         var names=["SHO","HOO","RGB","SHORGB 80/20","HOORGB 80/20",tr("Zéro","Zero"),
            "HαRGB","Hα–OIII–RGB",tr("HOO direct","Direct HOO"),"HSO","HOS",
            tr("SII + Ha · B moyen","SII + Ha · mean B"),tr("SII + OIII · V moyen","SII + OIII · mean G")];
         for(var i=0;i<PRESET_MATRICES.length;++i)
         {
            if(i==5 || !matrixFits(PRESET_MATRICES[i],present))continue;
            if((i==11 && present[2]) || (i==12 && present[1]))continue;
            if(i>=FIRST_MONO_PRESET && count!=1)continue;
            add(i,i<FIRST_MONO_PRESET?names[i]:SOURCE_NAMES[i-FIRST_MONO_PRESET]+tr(" · gris"," · gray"));
         }
         DYNAMIC_PALETTES.forEach((p,i)=>{
            if(paletteFits(p,present))add(FIRST_DYNAMIC_PRESET+i,tr(p.french,p.english));
         });
         add(5,names[5]);
         add(PRESET_CUSTOM,tr("Personnalisé / Matrice","Custom / Matrix"));
      }
      else this.presetCombo.addItem(tr("Aucune source","No sources"));
      this.presetCombo.enabled=count>0;
      try{this.refreshPersonalPresets(this.selectedPersonalPresetName());}
      catch(e){this.statusLabel.text=sourceHtml(errText(e));}
   }
   finally{this.updating=old;}
   this.updatePaletteControls();
   this.updateSums();
   this.updatePresetFromMatrix();this.updateMixGuide();
}

updatePresetFromMatrix()
{
   var palette=dynamicPaletteById(P.dynamicPalette);
   var id=palette?FIRST_DYNAMIC_PRESET+DYNAMIC_PALETTES.indexOf(palette):
      presetIndexForMatrix(matrixForCalculation(this.rgbPresent));
   var item=this.rgbPresetIds.indexOf(id);
   if(item<0)item=this.rgbPresetIds.indexOf(PRESET_CUSTOM);
   if(this.mixGuide.pending=="preset")this.mixGuide.pending="";
   this.presetCombo.currentItem=Math.max(0,item);
   this.updatePresetButton();
}

updatePresetButton()
{
   var id=this.rgbPresetIds[this.presetCombo.currentItem];
   this.presetButton.enabled=id!==undefined && (id!=PRESET_CUSTOM || P.dynamicPalette!="");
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
   suiteTip(this.personalPresetCombo,(name?name+"\n":"")+tr(
      "La liste contient les recettes compatibles avec les sources présentes. Si une recette manque, vérifier les couches attribuées. Sélectionner la recette puis cliquer sur Charger.",
      "Only recipes compatible with the current sources are listed. If a recipe is missing, check the layer assignments. Select it and click Load."));
}

refreshPersonalPresets( selectedName )
{
   var present=this.rgbPresent;
   this.personalPresets=readPersonalPresets().filter(item=>{
      var cfg=item.settings, palette=dynamicPaletteById(cfg.dynamicPalette);
      if(palette)return paletteFits(palette,present);
      return matrixFits(cfg.weights,present) && cfg.weights.some(row=>row.some(v=>v>0));
   });
   this.personalPresetCombo.clear();
   for ( var preset of this.personalPresets ) this.personalPresetCombo.addItem(preset.name);
   this.personalPresetCombo.enabled = this.personalPresets.length > 0;
   if ( this.personalPresets.length )
      this.personalPresetCombo.currentItem = Math.max(0,personalPresetIndex(this.personalPresets,selectedName));
   else
      this.personalPresetCombo.addItem(tr("Aucun compatible","None compatible"));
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
      this.mixGuide.choose();
      var stored=P.weights;
      restoreMixSettings(this.personalPresets[index].settings);
      for(var c=0;c<3;++c)
         for(var s=0;s<6;++s)
            if(!this.rgbPresent[s])P.weights[c][s]=stored[c][s];
      this.refreshControlsFromP();
      if ( P.previewAuto ) this.preparePreview(false);
      else this.schedulePreview();
   }
   catch ( e ) { showError(this,sourceHtml(errText(e))); }
}

updatePaletteControls()
{
   var matrixActive = P.dynamicPalette == "";
   this.matrixGroup.enabled=this.matrixGroup.visible=matrixActive;
   for(let c of this.offsetControls)c.visible=matrixActive;
   this.advancedGroup.title=matrixActive?tr("Offsets RGB et qualité","RGB offsets and quality"):tr("Qualité de l’aperçu","Preview quality");
   this.gammaGroup.visible=!!P.showAdvanced&&P.mode==1;
   this.syncHooBalance();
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
      this.gammaGroup.visible = expanded&&P.mode==1;
      return;
   }
   var host=this.host;
   if(expanded)this.compactSize={width:host.width,height:host.height};
   this.advancedExpanded=expanded;
   this.advancedGroup.visible=expanded;this.gammaGroup.visible=expanded&&P.mode==1;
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
   this.refreshRGBInputs();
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
   var present=this.rgbPresent, matrix=matrixForCalculation(present);
   var count=present.filter(Boolean).length, empty=[];
   for(var o=0;o<3;++o)
   {
      var sum=matrix[o].reduce((x,y)=>x+y,0);
      if(sum==0)empty.push(OUTPUT_NAMES[o]);
      this.sumLabels[o].text="Σ = "+sum.toFixed(2);
   }
   this.matrixGroup.title=tr("3 · Matrice ","3 · Matrix ")+count+" → 3"+
      (!P.dynamicPalette && count && empty.length ? tr(" · Sans contribution — "," · No input — ")+empty.join(", "):"");
   this.rgbError=rgbSizes(this)||rgbMixIssue(matrix,present);
   this.updateAutoButton();
   this.prepareButton.enabled=this.updatePreviewButton.enabled=this.applyButton.enabled=
      this.savePersonalPresetButton.enabled=!this.rgbError;
   if(this.rgbError)
   {
      this.timer.stop();this.previewDirty=true;this.previewPending=false;this.lastMix=null;
      this.previewBox.setBitmap(null);this.histControl.setData(zeroHist4());this.clipLabel.text="";
      this.statusLabel.text=this.rgbError;
   }
   this.updateMixGuide();
}

setMatrix( m, schedule, hooGains=null )
{
   P.hooGains=hooGains;
   this.updating = true;
   try
   {
      for ( var o = 0; o < 3; ++o )
         for ( var s = 0; s < 6; ++s )
         {
            if(!this.rgbPresent[s])continue;
            P.weights[o][s] = coefficientValue(m[o][s]);
            this.weightControls[o][s].setValue(P.weights[o][s]);
         }
   }
   finally
   {
      this.updating = false;
   }
   this.syncHooBalance();
   this.updateSums();
   this.updatePresetFromMatrix();
   if ( schedule !== false )
      this.schedulePreview();
}

applyPreset( index )
{
   if ( this.sourceIOBusy() || this.rgbPresetIds.indexOf(index)<0 ) return;
   this.mixGuide.choose();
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
   this.updateSums();
   this.updatePresetFromMatrix();
   this.updatePaletteControls();
   if ( P.previewAuto ) this.preparePreview(false);
   else this.schedulePreview();
}

returnToMatrix()
{
   if ( P.dynamicPalette == "" ) return;
   P.dynamicPalette = "";
   this.refreshRGBInputs();
   this.refreshPalettePreview();
}

refreshPalettePreview()
{
   if ( P.previewAuto && CACHE != null ) this.preparePreview(false);
   else this.schedulePreview();
}

preparePreview( force )
{
   if ( this.sourceIOBusy() || this.rgbError ) return;
   this.blink.stop();
   this.syncIds();
   this.timer.stop();
   this.mixGuide.edit();this.mixGuide.modeChosen=this.mixGuide.mixChosen=true;this.mixGuide.inProgress=4;this.updateMixGuide();
   this.checkingPreviewRange = true;
   var enabled = this.enabled, failure = null;
   this.enabled = false;
   try { buildPreviewCache(this,force); }
   catch ( e ) { failure = e; this.invalidateSourcePreview(); }
   finally
   {
      this.enabled = enabled;
      this.checkingPreviewRange = false;this.mixGuide.inProgress=false;
   }
   if ( failure == null ) this.refreshPreview();
   else
   {
      this.mixGuide.error=errText(failure);this.updateMixGuide();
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
   if(this.rgbError){this.statusLabel.text=this.rgbError;this.updateMixGuide();return;}
   if ( this.updating )
      return;
   this.previewDirty = true;this.mixGuide.edit();this.updateMixGuide();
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
   if ( CACHE == null || this.rgbError ) return;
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
      rgbBlink(this,CACHE,mix);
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
      this.mixGuide.error=errText(e);
      this.statusLabel.text = tr( "<b>Erreur preview :</b> ", "<b>Preview error:</b> " ) + sourceHtml(errText(e));
   }
   finally
   {
      this.previewRefreshing = false;this.updateMixGuide();
      if ( this.previewPending )
      {
         this.previewPending = false;
         this.schedulePreview();
      }
   }
}
};

return {load:loadSettings, save:saveSettings, state:function(){return P;}, key:INSTANCE_KEY,
         clear:function(){CACHE=null;}, panel:function(host){return new MixerDialog(host);}, render:fullRender,
         transferDisplaySTF:transferDisplaySTF};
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
// Preserve reference identifiers from earlier instances. ID 4 was R+G.
var CONTINUUM_REFS = [[0],[1],[2],[1,2],null,[1,2]];
var OIII_REFS = [1,2,3,5];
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
   continuumFixedSTF: false, continuumOpenShadows: false, continuumMeasuredRange: false, continuumStarless: false, ct:ctDefaults(),
   continuum: [
      {reference:0,percent:0,selected:true,background:4,preserve:50,matchStars:false,c:0,w:null},
      {reference:0,percent:0,selected:true,background:4,preserve:50,matchStars:false,c:0,w:null},
      {reference:3,percent:0,selected:true,background:4,preserve:50,matchStars:false,c:0,w:null}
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

function loadSettings(project)
{
   P = cloneDefaults();
   try
   {
      var language = readMonoSetting(LANGUAGE_KEY);
      if ( language == "fr" || language == "en" ) P.language = language;
      var instance = (Parameters.isGlobalTarget || Parameters.isViewTarget) && Parameters.has(INSTANCE_KEY);
      var text = project?JSON.stringify(project):instance ? Parameters.getString(INSTANCE_KEY) : readMonoSetting(SETTINGS_KEY);
      if ( !text ) return;
      var o = JSON.parse(text);
      P.operation = o.operation === 1 ? 1 : 0;
      if ( [0,1,2].indexOf(o.continuumView) >= 0 ) P.continuumView=o.continuumView;
      P.continuumFixedSTF=o.continuumFixedSTF===true;
      P.continuumOpenShadows=!P.continuumFixedSTF && o.continuumOpenShadows===true;
      P.continuumMeasuredRange=o.continuumMeasuredRange===true;
      P.continuumStarless=o.continuumStarless===true;ctLoad(o);
      for ( var c = 0; c < 3; ++c )
      {
         if ( Array.isArray(o.rgbIds) && typeof o.rgbIds[c]=="string" ) P.rgbIds[c]=o.rgbIds[c];
         var saved = Array.isArray(o.continuum) ? o.continuum[c] : null;
         if ( !saved ) continue;
         if ( Number.isInteger(saved.reference) && (CONTINUUM_REFS[saved.reference] || [4,6,7,8].includes(saved.reference)) )
            P.continuum[c].reference=saved.reference;
         P.continuum[c].percent=continuumTick(saved.percent)/10;
         P.continuum[c].selected=saved.selected!==false;
         if ( [0,CONTINUUM_MEDIAN,CONTINUUM_FOOT,CONTINUUM_PROTECT,4,5].indexOf(saved.background)>=0 )
            P.continuum[c].background=saved.background;
         P.continuum[c].preserve=Math.round(clamp(safeNumber(saved.preserve,50),0,100));
         P.continuum[c].matchStars=saved.matchStars===true;
         P.continuum[c].c=clamp(safeNumber(saved.c,0),0,1);
         var lineState=P.continuum[c];
         if(ctRedOnly(c)){lineState.needRed=saved.needRed===true;ctRedReset(lineState);}
         else{
            lineState.needGB=saved.needGB===true;
            var w=saved.w;
            // Keep a legacy RGB recipe only if the saved red weight is exactly zero.
            if([7,8].includes(lineState.reference)&&Array.isArray(w)&&w[0]===0&&
               Number.isFinite(w[1])&&Number.isFinite(w[2])&&w[1]>=0&&w[2]>=0&&w[1]+w[2]>0)
               lineState.reference=5;
            ctOxygenReset(lineState);
            lineState.w=ctWeights(lineState.reference,w);
         }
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
               if ( i > 0 && (!(self.dottedCurves>0 && k>=self.dottedCurves) || (i%6)<3) ) g.drawLine( px, py, xx, yy );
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
         var bmp = self.blinkFrame ? self.blinkFrame.bitmap : (self.localBitmap||self.bitmap);
         if ( bmp != null )
         {
            var bw = Math.round( bmp.width * self.zoom );
            var bh = Math.round( bmp.height * self.zoom );
            var ox = ( self.maxHorizontalScrollPosition > 0 ) ? -self.horizontalScrollPosition : Math.floor( ( this.width - bw ) / 2 );
            var oy = ( self.maxVerticalScrollPosition > 0 ) ? -self.verticalScrollPosition : Math.floor( ( this.height - bh ) / 2 );
            g.drawScaledBitmap( new Rect( ox, oy, ox + bw, oy + bh ), bmp );
            if(self.regionView)self.regionView.paint(g,self,ox,oy,bw,bh);
            if(self.blinkFrame)suiteBlinkBadge(g,self);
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
   var bmp = this.localBitmap||this.bitmap;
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
   var bmp = this.localBitmap||this.bitmap;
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
   if(this.regionView&&this.regionView.saved)this.regionView.detach(true);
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

// Only project onto available views at calculation time. Keep the saved per-mode
// weights, including those for an unassigned slot, across edits and tab changes.
function monoAvailability()
{
   return P.ids.map(id=>findView(id)!=null);
}

function monoWeights(values,present)
{
   if(!present.some(Boolean))
      throw new Error(tr("Sélectionner au moins une couche SII, Ha ou OIII.","Select at least one SII, Ha or OIII layer."));
   return values.map((value,i)=>present[i]?value:0);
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
      var message = tr("Augmenter le poids d’une couche chargée ou appliquer un préréglage.","Increase a loaded layer’s weight or apply a preset.");
      throw new Error(band ? band + " — " + message : message);
   }
   return sum;
}

function fusionWeights(present=monoAvailability())
{
   var labels=fusionBandLabels();
   var fine=monoWeights(P.detailWeights,present), broad=monoWeights(P.broadWeights,present);
   var fineSum=checkedWeightSum(fine,3,labels[0]), broadSum=checkedWeightSum(broad,3,labels[1]);
   return {fine:fine.map(w=>w/fineSum), broad:broad.map(w=>w/broadSum)};
}

function weightsForCalculation(present=monoAvailability())
{
   if ( P.combination == MULTISCALE )
   {
      var bands = fusionWeights(present);
      return bands.fine.map(function(w,s){return Math.max(w,bands.broad[s]);});
   }
   var values = monoWeights(activeWeights(),present), sum = checkedWeightSum(values,P.combination == 2 ? 1 : 3), w = [];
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
   return JSON.stringify([P.combination,monoAvailability(),mix,P.normalizeWeights,P.powerExponent,
      P.alignHistogramFoot,P.histFloorTarget,P.separateFootTargets,P.footTargets]);
}

function luminanceRangeKey(weights,correction)
{
   var mix = P.combination == MULTISCALE ? [P.detailWeights,P.broadWeights,P.fusionScaleIndex] : weights;
   return JSON.stringify([P.combination,weights,mix,correction.shifts,correction.scale,P.powerExponent]);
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
   if ( peak>P.ct.peak ) return null;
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
   if(indices[0]===2&&(indices.length<2||indices.length>3||indices.slice(1).some(i=>i!=4&&i!=5)))
      throw Error(tr("OIII exige V ou B.","OIII requires G or B."));
   if(ctRedOnly(indices[0])&&(indices.length!=2||indices[1]!=3))throw Error(tr("Hα et SII exigent R.","Hα and SII require R."));
   if(views.some(v=>!ctMono(v)))throw Error(tr("Choisir les vues monochromes.","Choose monochrome views."));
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

// Scan a bounded, padded tile at a time. Only its half-open core owns a
// detection. A sparse index in image coordinates includes neighbours across seams.
function ctSurvey(planes,notify){
   const ref=planes[1],W=ref.image.width,H=ref.image.height;
   if(Math.min(W,H)<64)throw Error(tr("Image trop petite pour la photométrie.","Image too small for photometry."));
   const columns=Math.ceil(W/896),rows=Math.ceil(H/896),total=columns*rows;
   const detector=new StarDetector;
   detector.allowClusteredSources=false;detector.upperLimit=P.ct.peak;detector.minSNR=8;
   let groups=[],cells=new Map(),detected=0;
   function nearby(x,y,dist,self){
      let d2=dist*dist;
      for(let iy=Math.floor((y-dist)/32);iy<=Math.floor((y+dist)/32);iy++)
         for(let ix=Math.floor((x-dist)/32);ix<=Math.floor((x+dist)/32);ix++){
            let cell=cells.get(ix+"/"+iy);if(!cell)continue;
            for(let s of cell)if(s!==self&&(x-s.x)*(x-s.x)+(y-s.y)*(y-s.y)<d2)return true;
         }
      return false;
   }
   function progress(index){
      if(notify)notify(index,total);
      CoreApplication.processEvents();
      if(console.abortRequested)throw Error(tr("Mesure interrompue.","Measurement interrupted."));
   }
   for(let row=0;row<rows;row++)for(let col=0;col<columns;col++){
      let x0=Math.floor(col*W/columns),x1=Math.floor((col+1)*W/columns);
      let y0=Math.floor(row*H/rows),y1=Math.floor((row+1)*H/rows);
      let left=Math.max(0,x0-64),top=Math.max(0,y0-64);
      let area=new Rect(left,top,Math.min(W,x1+64),Math.min(H,y1+64));
      let tile=new Image,group=[];
      try{
         tile.assign(ref.image,area,ref.channel,ref.channel);
         for(let star of detector.stars(tile)){
            let x=left+star.pos.x,y=top+star.pos.y;
            if(x<x0||x>=x1||y<y0||y>=y1||nearby(x,y,1,null))continue;
            let s={x:x,y:y,radius:Math.ceil(.8*Math.max(star.rect.width,star.rect.height))};
            let key=Math.floor(x/32)+"/"+Math.floor(y/32);
            if(!cells.has(key))cells.set(key,[]);
            cells.get(key).push(s);detected++;
            group.push(s);
         }
      }finally{tile.free();}
      if(group.length)groups.push(group);
      progress(row*columns+col+1);
   }
   // Reproducible order independent of the upper-left corner. Take at most
   // one accepted star per nonempty tile per pass. Empty regions give up their quota.
   let seed=8731;
   function shuffle(a){
      for(let j=a.length-1;j>0;j--){
         seed=seed*16807%2147483647;
         let k=Math.floor((j+1)*seed/2147483647),temp=a[k];a[k]=a[j];a[j]=temp;
      }
   }
   shuffle(groups);for(let group of groups)shuffle(group);
   function sample(widths,minimum,info){
      if(info)info.detected=detected;
      let measures=[],open=groups.map(stars=>({stars:stars,pos:0})),seen=0;
      while(open.length&&measures.length<P.ct.limit){
         for(let bucket of open){
            while(bucket.pos<bucket.stars.length){
               if(++seen%128==0){CoreApplication.processEvents();if(console.abortRequested)throw Error(tr("Mesure interrompue.","Measurement interrupted."));}
               let s=bucket.stars[bucket.pos++],r=Math.max(widths?9:6,minimum||0,s.radius),m=r+8;
               if(r>Math.max(21,minimum||0)||s.x<m||s.x>=W-m||s.y<m||s.y>=H-m||nearby(s.x,s.y,2*r+7,s))continue;
               let a=planes.map(p=>continuumStarMeasurement(p,s.x,s.y,r,widths));
               if(a.some(t=>!t||!isFinite(t.flux)))continue;
               if(info){
                  a.x=s.x;a.y=s.y;
                  a.forEach((v,j)=>{let t=continuumStarMeasurement(planes[j],s.x,s.y,r,true);v.fwhm=t?t.fwhm:0;});
               }
               measures.push(a);break;
            }
            if(measures.length>=P.ct.limit)break;
         }
         open=open.filter(b=>b.pos<b.stars.length);
         shuffle(open);
      }
      return measures;
   }
   return {sample:sample};
}

function measureContinuumStars(planes,measureWidth,minimumRadius,info)
{
   var reference=planes[1],width=reference.image.width,height=reference.image.height;
   if ( Math.min(width,height) < 64 )
      throw new Error(tr("Image trop petite pour mesurer les étoiles et leur fond local.",
                         "Image is too small to measure stars and their local background."));
   var detector = new StarDetector;
   detector.allowClusteredSources = false;
   detector.upperLimit = P.ct.peak;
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
         var accepted=0;
         if(info)info.detected=(info.detected||0)+stars.length;
         var cap=Math.ceil(P.ct.limit/(columns*rows));
         for ( var s=0; s<stars.length && accepted<cap && measurements.length<P.ct.limit; ++s )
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
            if(info){
               measured.x=left+x;measured.y=top+y;
               var widths=planes.map(plane=>continuumStarMeasurement(plane,left+x,top+y,radius,true));
               measured.forEach((v,j)=>v.fwhm=widths[j]?widths[j].fwhm:0);
            }
            measurements.push(measured);
            ++accepted;
         }
      }
   return measurements;
}

// Continuum processing. Slots 0..5 describe physical bands, not window order.
// The colour views are import sources only. All other continuum paths operate on mono views.
function ctMono(v){return v&&!v.isNull&&supportedSourceImage(v.image)&&v.image.numberOfNominalChannels==1;}
function ctRedOnly(line){return line==0||line==1;}
function ctRedReset(s){
 if(s.reference!==0){
    // A dosage measured against a composite is not transferable to a red master.
    s.percent=0;s.needRed=true;
 }
 s.reference=0;s.w=[1,0,0];
}
function ctMonoId(view,i,created){
 if(!view||view.isNull)return "";
 var image=view.image;
 if(!supportedSourceImage(image))throw Error(tr("Source réelle mono ou couleur requise.","A real mono or colour source is required."));
 if(ctMono(view))return view.id;
 var band=["SII","Ha","OIII","R","G","B"][i],channel=i%3;
 var entry=P.ct.extracted[i];
 if(entry&&entry.parent===view.id&&entry.history===view.historyIndex){
    var old=findView(entry.child);
    if(ctMono(old)&&old.historyIndex===entry.revision&&old.image.width==image.width&&old.image.height==image.height)return old.id;
 }
 var id=validId(view.id+"_"+band);
 var win=new ImageWindow(image.width,image.height,1,image.isReal&&image.bitsPerSample==64?64:32,true,false,id);
 if(!win||win.isNull)throw Error(tr("Extraction impossible : ","Cannot extract ")+band);
 created.push(win);
 var dst=win.mainView;
 dst.beginProcess(UndoFlag.NoSwapFile);
 try{
    dst.image.assign(image,new Rect(0,0,image.width,image.height),channel,channel);
    win.keywords=view.window.keywords.filter(k=>k.name!="FILTER").concat([new FITSKeyword("FILTER","'"+band+"'","SHORGB-AIP")]);
 }finally{dst.endProcess();}
 if(!ctMono(dst)||dst.image.width!=image.width||dst.image.height!=image.height)throw Error("Extraction "+band);
 if(view.window.hasAstrometricSolution)win.copyAstrometricSolution(view.window);
 P.ct.extracted[i]={parent:view.id,history:view.historyIndex,child:dst.id,revision:dst.historyIndex};
 return dst.id;
}
function ctColorParent(start){
 var a=P.ct.extracted[start];
 if(!a)return null;
 var v=findView(a.parent);
 if(!v||!v.image.isColor)return null;
 for(let j=start;j<start+3;j++){
    var e=P.ct.extracted[j];
    if(!e||e.parent!=a.parent||e.child!=ctPrimary(j))return null;
 }
 return v;
}
function ctImportMono(ids){
 var old=P.ct.extracted.slice(),created=[],next=ids.slice();
 try{
    for(let i=0;i<6;i++){
       var view=findView(ids[i]);
       if(view&&view.image.isColor)next[i]=ctMonoId(view,i,created);
    }
    for(var win of created){win.show();win.zoomToFit();}
 }catch(e){
    P.ct.extracted=old;
    for(let w of created)if(!w.isNull)w.forceClose();
    throw e;
 }
 P.ids=next.slice(0,3);P.rgbIds=next.slice(3);
 for(let i=0;i<6;i++){
    var pair=P.ct.links[i];
    if(pair&&(!next[i]||pair[P.continuumStarless?"sl":"orig"]!=next[i]||
       pair.orig==pair.sl||!ctMono(findView(pair.orig))||!ctMono(findView(pair.sl))))P.ct.links[i]=null;
 }
}
function ctEnsureMono(){
 if(P.operation!=1)return;
 var ids=P.ids.concat(P.rgbIds);
 if(ids.some(id=>{var v=findView(id);return v&&v.image.isColor;}))ctImportMono(ids);
}
function ctAssignMono(i,view,triple){
 var ids=P.ids.concat(P.rgbIds);
 for(let j=i;j<i+(triple?3:1);j++)ids[j]=view&&!view.isNull?view.id:"";
 ctImportMono(ids);
}


function ctDefaults(){
 return {mode:0,links:[],method:3,fullField:false,variable:false,kModel:0,limit:500,peak:.9,fluxCorrection:false,extracted:[],dual:false,pair:0,rightTarget:.25,shared:true};
}
function ctLoad(o){
 var a=o.ct||{},t=P.ct=ctDefaults();
 if(Array.isArray(a.extracted))t.extracted=a.extracted.slice(0,6).map(e=>e&&typeof e.parent=="string"&&typeof e.child=="string"?e:null);
 for(var k of ["dual","shared","fluxCorrection","fullField","variable"])if(typeof a[k]=="boolean")t[k]=a[k];
 if(t.variable)t.fullField=true;
 t.kModel=[0,1,2].includes(a.kModel)?a.kModel:(t.variable?1:0);
 for(var [k,lo,hi] of [["mode",0,2],["method",0,3],["limit",20,2000],["pair",0,8]])
    t[k]=Math.round(clamp(safeNumber(a[k],t[k]),lo,hi));
 t.peak=clamp(safeNumber(a.peak,.9),.1,1);t.rightTarget=stfTargetValue(safeNumber(a.rightTarget,.25));
 if(Array.isArray(a.links))t.links=a.links.slice(0,6).map(e=>e&&typeof e.orig=="string"&&typeof e.sl=="string"?e:null);
}
function ctRefNames(){return [tr("Vert","Green"),tr("Bleu","Blue"),tr("Moyenne V+B","Mean G+B"),tr("V+B optimisé","G+B optimised")];}
function ctOxygenReset(s){
 if(!OIII_REFS.includes(s.reference)){
    s.reference=3;s.w=[0,.5,.5];s.percent=0;s.needGB=true;s.c=0;
 }
}
function ctLineWeights(line,s){
 if(ctRedOnly(line))return [1,0,0];
 if(!OIII_REFS.includes(s.reference))throw Error(tr("Réestimer OIII avec V ou B.","Re-estimate OIII with G or B."));
 return ctWeights(s.reference,s.w);
}
function ctMethods(){return [tr("Ouverture","Aperture"),"DynamicPSF",tr("Composite optimisé","Optimised composite"),tr("Automatique","Automatic")];}
function ctWeights(ref,weights){
 var ids=CONTINUUM_REFS[ref],a=[0,0,0];
 for(var i of ids)a[i]=ref>=5&&weights?clamp(safeNumber(weights[i],0),0,100):1;
 var sum=a[0]+a[1]+a[2];
 if(!sum)return ctWeights(ref,null);
 return a.map(v=>v/sum);
}
function ctPrimary(i){return i<3?P.ids[i]:P.rgbIds[i-3];}
function ctId(i,sl){
 var id=ctPrimary(i),link=P.ct.links[i];
 if(!id)return "";
 if(P.continuumStarless==sl)return id;
 return link&&link[P.continuumStarless?"sl":"orig"]==id?link[sl?"sl":"orig"]:"";
}
function ctPlane(i,sl){
 var view=findView(ctId(i,sl));
 if(view&&!ctMono(view))throw Error(sourceSlotLabel(i)+tr(" · couche monochrome requise."," · monochrome input required."));
 if(!view)throw Error(sourceSlotLabel(i)+" · "+(sl?tr("starless manquante","missing starless"):tr("original avec étoiles manquant","missing original with stars"))+(sl?tr(" — Générer ou utiliser des starless existantes."," — Generate or use existing starless images."):P.continuumStarless?tr(" — Associer les originaux."," — Pair originals."):tr(" — Charger les originaux."," — Load originals.")));
 var other=findView(ctId(i,!sl));
 if(other&&(view.id==other.id||view.image.width!=other.image.width||view.image.height!=other.image.height))
    throw Error(sourceSlotLabel(i)+tr(" · vérifier les dimensions et les associations."," · check geometry and pairings."));
 return {view:view,id:view.id,image:view.image,channel:0};
}
function ctCheck(planes){
 for(let i=1;i<planes.length;i++){
    var a=planes[i];
    if(a.image.width!=planes[0].image.width||a.image.height!=planes[0].image.height)
       throw Error(tr("Aligner et recadrer les sources aux mêmes dimensions.","Register and crop inputs to identical dimensions."));
    if(planes.slice(0,i).some((b,j)=>a.id==b.id&&(j==0||a.channel==b.channel)))
       throw Error(tr("Références identiques ou dupliquées.","Identical or duplicate references."));
 }
}
function ctMode(){return P.continuumStarless?1:P.ct.mode;}
// Keep saved c values when the user turns off the optional gain.
// Separate spatial calibration for each line and each photometric method.
// Fit only stellar ratios. Never derive a correction from diffuse nebular flux.
// Surfaces use normalised coordinates of the original field.
function ctPlaneFit(rows){
   let a=continuumMedian(rows.map(p=>p.k)),b=0,c=0;
   for(let it=0;it<8;++it){
      let e=rows.map(p=>p.k-a-b*(p.x-.5)-c*(p.y-.5));
      let cut=Math.max(1e-10,1.5*ctSpread(e));
      let n=0,x=0,y=0,z=0,xx=0,xy=0,yy=0,xz=0,yz=0;
      for(let j=0;j<rows.length;++j){
         let p=rows[j],u=p.x-.5,v=p.y-.5,w=it?cut/Math.max(cut,Math.abs(e[j])):1;
         n+=w;x+=w*u;y+=w*v;z+=w*p.k;
         xx+=w*u*u;xy+=w*u*v;yy+=w*v*v;xz+=w*u*p.k;yz+=w*v*p.k;
      }
      if(!(n>0))return null;
      xx-=x*x/n;xy-=x*y/n;yy-=y*y/n;xz-=x*z/n;yz-=y*z/n;
      let det=xx*yy-xy*xy;
      if(!(det>.0001*n*n))return null;
      b=(xz*yy-yz*xy)/det;c=(yz*xx-xz*xy)/det;a=(z-b*x-c*y)/n;
   }
   if(![a,b,c].every(Number.isFinite)||a<=0)return null;
   return {a:a,b:b,c:c};
}
// Coordinates are centred in [-.5,.5]. Fit on twice that range, then
// convert coefficients back to the same units as the existing affine model.
function ctQuadFit(rows){
   const f=rows.map(p=>{
      let x=2*p.x-1,y=2*p.y-1;
      return [1,x,y,x*x-1/3,x*y,y*y-1/3];
   });
   let residual=new Array(rows.length),cut=0,coef=new Float64Array(6);
   for(let it=0;it<8;++it){
      let m=Array.from({length:6},()=>new Float64Array(7));
      for(let j=0;j<rows.length;++j){
         let t=f[j],w=it?cut/Math.max(cut,Math.abs(residual[j])):1;
         for(let r=0;r<6;r++){
            let s=w*t[r];
            for(let c=0;c<6;c++)m[r][c]+=s*t[c];
            m[r][6]+=s*rows[j].k;
         }
      }
      // Scaled, pivoted elimination. Reject ill-conditioned stellar layouts.
      let tol=m[0][0]*1e-5;
      for(let c=0;c<6;c++){
         let p=c;
         for(let r=c+1;r<6;r++)if(Math.abs(m[r][c])>Math.abs(m[p][c]))p=r;
         if(!(Math.abs(m[p][c])>tol))return null;
         if(p!=c){let row=m[c];m[c]=m[p];m[p]=row;}
         for(let r=c+1;r<6;r++){
            let a=m[r][c]/m[c][c];
            for(let k=c+1;k<=6;k++)m[r][k]-=a*m[c][k];
         }
      }
      for(let r=5;r>=0;r--){
         let z=m[r][6];
         for(let c=r+1;c<6;c++)z-=m[r][c]*coef[c];
         coef[r]=z/m[r][r];
         if(!Number.isFinite(coef[r]))return null;
      }
      for(let j=0;j<rows.length;j++){
         let z=rows[j].k;
         for(let k=0;k<6;k++)z-=f[j][k]*coef[k];
         residual[j]=z;
      }
      cut=Math.max(1e-10,1.5*ctSpread(residual));
   }
   return {a:coef[0]-(coef[3]+coef[5])/3,b:2*coef[1],c:2*coef[2],
           d:4*coef[3],e:4*coef[4],f:4*coef[5]};
}
function ctPoly(m,x,y){
   return m.a+x*(m.b+x*m.d+y*m.e)+y*(m.c+y*m.f);
}
// Include stationary points on all four edges and in the interior. Corner
// samples alone miss the peak of a dome or the bottom of a radial trough.
function ctPolyRange(m){
   let lo=Infinity,hi=-Infinity;
   function sample(x,y){
      if(!(Math.abs(x)<=.5&&Math.abs(y)<=.5))return;
      let v=ctPoly(m,x,y);lo=Math.min(lo,v);hi=Math.max(hi,v);
   }
   for(let t of [-.5,.5]){
      sample(t,-.5);sample(t,.5);
      if(m.d)sample(-(m.b+t*m.e)/(2*m.d),t);
      if(m.f)sample(t,-(m.c+t*m.e)/(2*m.f));
   }
   let det=4*m.d*m.f-m.e*m.e;
   if(det)sample((m.e*m.c-2*m.f*m.b)/det,(m.e*m.b-2*m.d*m.c)/det);
   return [lo,hi];
}
function ctCandidates(fit){
   let stars=fit.points.filter(p=>p.ok&&p.k>0&&[p.k,p.x,p.y].every(Number.isFinite));
   function unavailable(reason){return {plane:{reason:reason},quad:{reason:reason}};}
   if(stars.length<40||!(fit.k>0))return unavailable("few");
   let q=[0,0,0,0],cells=new Array(9).fill(0),xmin=1,xmax=0,ymin=1,ymax=0;
   for(let p of stars){
      q[(p.x>=.5?1:0)+(p.y>=.5?2:0)]++;
      cells[clamp(Math.floor(p.x*3),0,2)+3*clamp(Math.floor(p.y*3),0,2)]++;
      xmin=Math.min(xmin,p.x);xmax=Math.max(xmax,p.x);
      ymin=Math.min(ymin,p.y);ymax=Math.max(ymax,p.y);
   }
   if(Math.min(...q)<4||xmax-xmin<.70||ymax-ymin<.70)return unavailable("coverage");
   let plane=ctPlaneFit(stars),quadReason=stars.length<80?"few2":Math.min(...cells)<2?"coverage2":"";
   let quad=quadReason?null:ctQuadFit(stars);
   if(!quad&&!quadReason)quadReason="coverage2";
   // Use exactly the same retained stars and the same five validation folds
   // for the constant, plane and quadratic. No stellar detection on switching.
   let fixed=[],linear=[],curved=[],folds=[];
   for(let fold=0;fold<5;fold++){
      let train=stars.filter((p,i)=>i%5!=fold),trial=plane?ctPlaneFit(train):null;
      let trial2=quad?ctQuadFit(train):null;
      if(!trial)plane=null;
      if(!trial2&&quad){quad=null;quadReason="coverage2";}
      let k=continuumMedian(train.map(p=>p.k)),sample=[[],[],[]];
      for(let j=fold;j<stars.length;j+=5){
         let p=stars[j],u=p.x-.5,v=p.y-.5;
         sample[0].push(Math.abs(p.k-k));
         if(trial)sample[1].push(Math.abs(p.k-trial.a-trial.b*u-trial.c*v));
         if(trial2)sample[2].push(Math.abs(p.k-ctPoly(trial2,u,v)));
      }
      fixed.push(...sample[0]);linear.push(...sample[1]);curved.push(...sample[2]);
      folds.push(sample.map(a=>a.length?continuumMedian(a):null));
   }
   let e0=continuumMedian(fixed),e1=plane?continuumMedian(linear):null,e2=quad?continuumMedian(curved):null;
   function candidate(m,degree,error){
      if(!m)return {reason:degree==2?quadReason:"coverage"};
      let range=degree==2?ctPolyRange(m):null;
      let amplitude=range?Math.max(m.a-range[0],range[1]-m.a):.5*(Math.abs(m.b)+Math.abs(m.c));
      if(!(m.a>0)||!Number.isFinite(amplitude)||amplitude>.45*m.a)return {reason:"range"};
      if(amplitude<.01*m.a)return {reason:"flat"};
      if(!(e0>0&&error<=.9*e0))return {reason:"test"};
      let scale=fit.k;
      return {degree:degree,a:m.a/scale,b:m.b/scale,c:m.c/scale,
         d:degree==2?m.d/scale:0,e:degree==2?m.e/scale:0,f:degree==2?m.f/scale:0,
         improvement:1-error/e0,stars:stars.length};
   }
   let p=candidate(plane,1,e1),s=candidate(quad,2,e2);
   let against=p.reason?0:1,baseline=against?e1:e0;
   let prefer2=!s.reason&&baseline>1e-10*fit.k&&e2<=.90*baseline&&
      folds.filter(f=>f[2]<f[against]).length>=3;
   return {plane:p,quad:s,prefer2:prefer2,errors:[e0,e1,e2]};
}
// 0 = automatic selection per line, 1 = legacy plane, 2 = quadratic.
// An unstable fit never supplies coefficients to an output image.
function ctSpatialFit(fit,mode=P.ct.kModel){
   let models=fit.models||(fit.models=ctCandidates(fit)),p=models.plane,q=models.quad;
   if(mode==1)return p;
   if(mode==2){
      if(!q.reason)return q;
      if(!p.reason)return Object.assign({},p,{fallback:q.reason});
      return q;
   }
   if(models.prefer2)return q;
   if(!p.reason)return p;
   if(!q.reason)return {reason:"test"};
   return p;
}
function ctModelName(degree){
   return degree==2?tr("Degré 2","Degree 2"):degree==1?tr("Plan","Plane"):tr("Uniforme","Uniform");
}
function ctModelMode(mode){
   return mode==0?tr("Auto par raie","Auto per line"):mode==1?tr("Plan · degré 1","Plane · degree 1"):tr("Surface · degré 2","Surface · degree 2");
}
function ctModelScores(fit){
   let a=fit.models&&fit.models.errors;
   if(!a)return "";
   let pct=x=>x===null?"—":(x*100).toFixed(3).replace(".",tr(",","."));
   return tr("Écart médian de k en points de %   ","Median k error in percentage points   ")+
     a.map((v,i)=>ctModelName(i)+" "+pct(v)).join("   ·   ");
}
function ctSpatialReason(code){
   switch(code){
      case "few":return tr("moins de 40 étoiles","fewer than 40 stars");
      case "few2":return tr("moins de 80 étoiles","fewer than 80 stars");
      case "coverage2":return tr("couverture insuffisante pour le degré 2","poor coverage for degree 2");
      case "coverage":return tr("couverture insuffisante","poor field coverage");
      case "flat":return tr("gradient faible","weak gradient");
      case "test":return tr("gain insuffisant","little improvement");
      case "range":return tr("variation excessive","excessive variation");
      default:return tr("réestimer sur toute l’image","estimate again on the whole image");
   }
}
function ctScaleSurface(model,percent){
   let scale=.01*percent,center=model.a*scale,dx=model.b*scale,dy=model.c*scale;
   if(model.degree==2){
      let bounds=ctPolyRange(model);
      return {degree:2,center:center,dx:dx,dy:dy,xx:model.d*scale,xy:model.e*scale,yy:model.f*scale,
         low:clamp(bounds[0]*scale,0,1),high:clamp(bounds[1]*scale,0,1)};
   }
   let r=(Math.abs(dx)+Math.abs(dy))*.5;
   return {degree:1,center:center,dx:dx,dy:dy,low:clamp(center-r,0,1),high:clamp(center+r,0,1)};
}
function ctFieldValue(m,x,y){
   let value=m.center+m.dx*x+m.dy*y;
   if(m.degree==2)value+=m.xx*x*x+m.xy*x*y+m.yy*y*y;
   return Math.max(0,Math.min(1,value));
}
function ctSpatialLabel(field){
   return ctModelName(field.degree)+" · k(x,y) "+ctPct(100*field.low)+" – "+ctPct(100*field.high);
}
function ctSpatialState(d,i,option){
   if(!d||!d.ctReports||(d.ctError&&d.ctError[i])||!ctEstimateValid(d,i)||!d.ctReports[i].field)return {reason:"stale"};
   return (option||d.ctReports[i].best).spatial||{reason:"stale"};
}
function ctAttachSurface(pair,d,option,output=false){
   pair.field=null;pair.fallback=null;
   if(!P.ct.variable||!pair.percent)return pair;
   let model=ctSpatialState(d,pair.line,option);
   if(model.reason){
      if(output&&model.reason=="stale")throw Error(SOURCE_NAMES[pair.line]+" · "+ctSpatialReason("stale"));
      pair.fallback=model.reason;return pair;
   }
   let field=ctScaleSurface(model,pair.percent);
   if(field.high*pair.c>.90+1e-10)
      throw Error(SOURCE_NAMES[pair.line]+tr(" · k maximal × c dépasse 0,90. Réduire le dosage ou c."," · maximum k × c exceeds 0.90. Reduce amount or c."));
   pair.field=field;return pair;
}
// Coordinates refer to pixel centres. A reduced pixel represents a block,
// including the short last row and column. The sky sample grid uses single
// pixels at regular intervals. Both native stripes and ROIs use absolute x,y.
function ctSpatialGrid(pair){
   let sx=Math.ceil(pair.width/256),sy=Math.ceil(pair.height/256);
   return {width:Math.ceil(pair.width/sx),sx:sx,sy:sy};
}
function ctLocalK(pair,grid){
   if(!pair.field)return null;
   if(!grid)throw Error("k(x,y) · missing image coordinates");
   let m=pair.field,W=pair.width,H=pair.height,cols=grid.width;
   let x0=grid.x0||0,y0=grid.y0||0,s=grid.step||1,skip=grid.skip||1;
   let sx=grid.sx||s,sy=grid.sy||s;
   if(m.degree==2)return i=>{
      let j=i*skip,y=Math.floor(j/cols),x=x0+(j-y*cols)*sx;
      y=y0+y*sy;
      return ctFieldValue(m,(x+.5*Math.min(s,W-x))/W-.5,(y+.5*Math.min(s,H-y))/H-.5);
   };
   let start=m.center-.5*(m.dx+m.dy),dx=m.dx/W,dy=m.dy/H;
   return i=>{
      let j=i*skip,y=Math.floor(j/cols),x=x0+(j-y*cols)*sx;
      y=y0+y*sy;
      return Math.max(0,Math.min(1,start+dx*(x+.5*Math.min(s,W-x))+dy*(y+.5*Math.min(s,H-y))));
   };
}
function ctReducedGrid(p,skip=1){return {width:p.ww,step:p.step,skip:skip};}

function ctFluxCoefficient(s){return P.ct.fluxCorrection===true ? (s.c||0) : 0;}
function continuumPair(line,override,mode=ctMode()){
 var s=override||P.continuum[line],percent=s.selected?s.percent:0;
 var w=ctLineWeights(line,s),ids=[0,1,2].filter(i=>percent>0&&w[i]>0);
 var planes=[ctPlane(line,mode==1)].concat(ids.map(i=>ctPlane(3+i,mode!=0)));
 ctCheck(planes);
 var c=percent>0?ctFluxCoefficient(s):0;
 if(1-percent*c/100<.10-1e-10)throw Error(tr("Gain excessif. Réduire k ou c (k × c ≤ 0,90).","Excessive gain. Reduce k or c (k × c ≤ 0.90)."));
 return {line:line,width:planes[0].image.width,height:planes[0].image.height,percent:percent,enabled:s.selected,
   matchStars:percent>0&&mode==0&&s.matchStars,background:percent>0?s.background:0,preserve:s.preserve,
   planes:planes,ids:ids,w:ids.map(i=>w[i]),c:c,mode:mode};
}
function ctComposite(planes,pair){
 if(planes.length==2)return planes[1];
 var a=new Float64Array(planes[0].length);
 for(var j=1;j<planes.length;j++)for(var i=0;i<a.length;i++)a[i]+=planes[j][i]*pair.w[j-1];
 return a;
}
function ctPrepareMath(pair,sample){
 var center=pair.background>=4,q=pair.background==5 ? .10 : .5;
 pair.bg=center?sampledPercentiles(ctComposite(sample,pair),[q])[0]:0;
 pair.pivot=pair.c?sampledPercentiles(sample[0],[q])[0]:0;
 pair.gain=1/(1-pair.percent*pair.c/100);
}
function subtractContinuum(planes,pair,grid){
 var original=planes[0],reference=ctComposite(planes,pair),k=pair.percent/100,values=new Float64Array(original.length);
 let local=ctLocalK(pair,grid);
 for(var i=0;i<values.length;i++){
    let coeff=local?local(i):k,gain=local&&pair.c?1/(1-coeff*pair.c):pair.gain;
    var v=pair.pivot+gain*(original[i]-pair.pivot-coeff*(reference[i]-pair.bg));
    if(!isFinite(v))throw Error(tr("Pixel non valide.","Invalid sample."));
    values[i]=v;
 }
 return values;
}
function ctSignature(line){
 var s=P.continuum[line];
 return JSON.stringify([(ctRedOnly(line)?[line,3]:[line,4,5]).map(i=>{var a=findView(ctId(i,false));return a?[a.id,a.historyIndex]:null;}),s.reference,ctLineWeights(line,s).map(v=>Math.round(v*1e8)),s.matchStars,P.ct.limit,P.ct.peak,P.ct.method,P.ct.fullField]);
}
function ctSpread(x){
 var m=continuumMedian(x.slice());
 return 1.4826*continuumMedian(x.map(v=>Math.abs(v-m)));
}
function ctPSF(planes,stars){
 var flux=stars.map(()=>[]),width=stars.map(()=>[]);
 for(let a of planes){
    var ps=new DynamicPSF;
    ps.views=[[a.view.id]];ps.astrometry=false;ps.autoPSF=false;ps.gaussianPSF=true;ps.autoAperture=true;ps.searchRadius=3;
    for(let k of ["moffatPSF","moffat10PSF","moffat8PSF","moffat6PSF","moffat4PSF","moffat25PSF","moffat15PSF","lorentzianPSF","variableShapePSF"])ps[k]=false;
    ps.stars=stars.map(row=>[0,a.channel,DynamicPSF.Star_DetectedOk,row.x-3,row.y-3,row.x+3,row.y+3,row.x,row.y]);
    if(!ps.executeGlobal())throw Error("DynamicPSF · "+a.id);
    var j=planes.indexOf(a);
    for(let fit of ps.psf){
       var i=fit[0],r=stars[i];
       if(!r||fit[3]!=DynamicPSF.PSF_FittedOk||!(fit[16]>0&&isFinite(fit[16]))||Math.hypot(fit[6]-r.x,fit[7]-r.y)>2)continue;
       flux[i][j]=fit[16];width[i][j]=GAUSSIAN_FWHM*Math.sqrt(fit[8]*fit[9]);
    }
    CoreApplication.processEvents();
 }
 return stars.map((r,i)=>planes.every((_,j)=>flux[i][j]>0)?{x:r.x,y:r.y,f:flux[i],width:width[i],id:i}:null).filter(Boolean);
}
function ctDot(w,f){var y=0;for(let i=0;i<w.length;i++)y+=w[i]*f[i+1];return y;}
// Robust regression in relative flux units with non-negative coefficients.
// Solve the small weighted normal equations on every admissible subset.
function ctFit(rows,method,base){
 if(rows.length<8)throw Error(tr("Trop peu d’étoiles.","Too few stars."));
 var coeff=base.slice(),ratios=rows.map(r=>r.f[0]/ctDot(base,r.f)),k=continuumMedian(ratios.slice());
 if(method==0){
   var tolerance=Math.max(.02*k,3.5*ctSpread(ratios));
   k=continuumMedian(ratios.filter(x=>Math.abs(x-k)<=tolerance));
 }else{
   var weights=rows.map(()=>1),b=base.map(x=>x*k);
   for(let iter=0;iter<12;iter++){
      if(method==1){
         var top=0,bot=0;
         rows.forEach((r,i)=>{var x=ctDot(base,r.f);top+=weights[i]*x*r.f[0];bot+=weights[i]*x*x;});
         if(!(bot>0))throw Error("DynamicPSF");
         b=base.map(x=>x*top/bot);
      }else{
         // Active-set enumeration avoids an ill-conditioned unconstrained RGB fit.
         var best=Infinity,solution=null;
         for(let mask=1;mask<(1<<base.length);mask++){
            let ix=base.map((_,j)=>j).filter(j=>mask&(1<<j)),n=ix.length;
            let mat=ix.map(()=>new Float64Array(n+1));
            rows.forEach((r,i)=>{
               let z=ix.map(j=>r.f[j+1]/r.f[0]);
               for(let u=0;u<n;u++){
                  for(let v=0;v<n;v++)mat[u][v]+=weights[i]*z[u]*z[v];
                  mat[u][n]+=weights[i]*z[u];
               }
            });
            let valid=true;
            for(let u=0;u<n;u++){
               let pivot=mat[u][u];
               if(!(pivot>1e-8)){valid=false;break;}
               for(let v=u;v<=n;v++)mat[u][v]/=pivot;
               for(let j=0;j<n;j++)if(j!=u){
                  let factor=mat[j][u];for(let v=u;v<=n;v++)mat[j][v]-=factor*mat[u][v];
               }
            }
            if(!valid)continue;
            let trial=base.map(()=>0);
            ix.forEach((j,u)=>trial[j]=mat[u][n]);
            if(trial.some(v=>v<0))continue;
            let score=rows.reduce((s,r,i)=>s+weights[i]*(ctDot(trial,r.f)/r.f[0]-1)**2,0);
            if(score<best-1e-12){best=score;solution=trial;}
         }
         if(!solution)throw Error(tr("Ajustement instable.","Unstable fit."));
         b=solution;
      }
      var e=rows.map(r=>ctDot(b,r.f)/r.f[0]-1),scale=Math.max(.002,ctSpread(e));
      weights=e.map(x=>Math.abs(x)>=4.685*scale?0:(1-(x/(4.685*scale))**2)**2);
      if(weights.filter(x=>x>0).length<8)break;
   }
   k=b.reduce((s,x)=>s+x,0);coeff=b.map(x=>x/k);
 }
 if(!(k>=.0005&&k<=1))throw Error(tr("k hors plage, vérifier les échelles.","k out of range, check scales."));
 return {k:k,w:coeff};
}
function ctMeasure(line,notify){
 try{return ctMeasureSet(line,false,notify);}
 catch(e){
    // Failure of the extra comparison channel must not prevent a valid single-band fit.
    if(ctRedOnly(line)||P.ct.method!=3||P.continuum[line].reference>=3||console.abortRequested)throw e;
    var result=ctMeasureSet(line,true,notify);
    result.warnings.push(errText(e));return result;
 }
}
function ctMeasureSet(line,onlyFixed,notify){
 var red=ctRedOnly(line),s=P.continuum[line],mode=P.ct.method;
 if(red&&mode==2)mode=3; // Compare aperture and PSF on R only, even in a composite batch.
 var base=ctLineWeights(line,s),ids=red?[0]:CONTINUUM_REFS[s.reference].slice();
 if(!red&&!onlyFixed&&mode>=2&&s.reference<3){
    var extra=s.reference==1?2:1;
    if(findView(ctId(extra+3,false)))ids.push(extra);
 }
 if(s.reference>=5&&mode<2)ids=ids.filter(i=>base[i]>0);
 var planes=[ctPlane(line,false)].concat(ids.map(i=>ctPlane(i+3,false)));
 ctCheck(planes);
 var fixed=ids.map(i=>base[i]),minimum=0;
 let field=P.ct.fullField?ctSurvey(planes,notify):null;
 try{minimum=Math.ceil(1.7*continuumStarWidths(planes,field).target);}
 catch(e){if(console.abortRequested)throw e;}
 var info={},stars=field?field.sample(false,minimum,info):measureContinuumStars(planes,false,minimum,info);
 if(stars.length<10)throw Error(tr("Moins de 10 étoiles utilisables.","Fewer than 10 usable stars."));
 var aperture=stars.map((r,i)=>({x:r.x,y:r.y,f:r.map(s=>s.flux),width:r.map(s=>s.fwhm),id:i}));
 var psf=[],warnings=[];
 if(mode==1||mode==3)try{psf=ctPSF(planes,stars);}catch(e){warnings.push(errText(e));}
 var options=[],K=ctMethods(),w=planes[0].image.width,h=planes[0].image.height;
 // Same independent validation stars and aperture-flux targets for all candidates.
 var held=aperture.filter((r,i)=>i%5==2);
 for(let m of [0,1,2]){
    if(m==2&&ids.length<2)continue;
    var set=m==1?psf:aperture;
    if(set.length<10)continue;
    try{
       var train=set.filter(r=>r.id%5!=2),test=train.length>=8?ctFit(train,m,fixed):null;
       if(!test)continue;
       var errors=held.map(r=>Math.abs(test.k*ctDot(test.w,r.f)/r.f[0]-1));
       var validation=continuumMedian(errors),score=validation+.25*ctSpread(errors)+.005*(1-set.length/aperture.length)+(m==2 ? .001 : 0);
       var fit=ctFit(set,m,fixed),ratios=set.map(r=>r.f[0]/ctDot(fit.w,r.f)),spread=ctSpread(ratios);
       var points=set.map((r,i)=>({x:r.x/w,y:r.y/h,a:ctDot(fit.w,r.f),b:r.f[0],k:ratios[i],ok:Math.abs(ratios[i]-fit.k)<=Math.max(.02*fit.k,3.5*spread)}));
       var kept=points.filter(p=>p.ok).length;
       if(kept<10||spread>.25*fit.k)throw Error(tr("Mesures trop dispersées.","Excessive scatter."));
       var weights=[0,0,0];ids.forEach((id,j)=>weights[id]=fit.w[j]);
       var ref=red?0:m==2?5:s.reference;
       options.push({m:m,ref:ref,w:weights,k:fit.k,score:score,validation:validation,points:points,kept:kept,spread:spread,
           widths:planes.map((_,j)=>{var f=set.map(r=>r.width[j]).filter(v=>v>0);return f.length?continuumMedian(f):0;})});
    }catch(e){warnings.push(K[m]+" · "+errText(e));}
 }
 if(mode==2&&ids.length==1)throw Error(tr("Sélectionner deux ou trois canaux du continuum pour l’optimisation.","Select two or three continuum channels for optimisation."));
 var valid=options.filter(a=>mode==3||a.m==mode);
 if(!valid.length)throw Error(tr("Estimation impossible. Vérifier les références et les étoiles. ","Estimation failed. Check references and stars. ")+warnings.join(" "));
 var chosen=valid.sort((a,b)=>a.score-b.score)[0];
 var divergent=options.some(o=>continuumMedian(aperture.map(row=>{
   var a=0,b=0;ids.forEach((id,j)=>{a+=row.f[j+1]*o.w[id];b+=row.f[j+1]*chosen.w[id];});
   return Math.abs(a*o.k/(b*chosen.k)-1);
 }))>.15);
 var reliable=chosen.kept>=40&&chosen.score<.08&&chosen.spread<.15*chosen.k&&!divergent;
 if(field)for(let fit of options)fit.spatial=ctSpatialFit(fit);
 return {line:line,field:!!field,width:w,height:h,best:chosen,options:options,ids:ids,detected:info.detected,usable:stars.length,held:held.length,
         warnings:warnings,reliable:reliable,divergent:divergent};
}


function ctRow(){var r=new HorizontalSizer;r.spacing=5;return r;}
function ctStack(o){o.sizer=new VerticalSizer;o.sizer.margin=8;o.sizer.spacing=6;}
function ctCheckBox(p,text,v,cb){var c=new CheckBox(p);c.text=text;c.checked=v;if(cb)c.onCheck=cb;return c;}
function ctSetLink(i,other){
 var first=ctPrimary(i);
 if(!first||!other){P.ct.links[i]=null;return;}
 var v=findView(first),o=findView(other),prefix=sourceSlotLabel(i)+" · ";
 if(!ctMono(v)||!ctMono(o))throw Error(prefix+tr("Choisir deux couches monochromes.","Choose two monochrome layers."));
 if(P.ids.concat(P.rgbIds).includes(other))throw Error(prefix+tr("La vue associée doit être distincte des sources.","Choose a companion distinct from the inputs."));
 if(v.image.width!=o.image.width||v.image.height!=o.image.height)
    throw Error(prefix+tr("Dimensions différentes. Vérifier le cadrage.","Different dimensions. Check registration and crop."));
 P.ct.links[i]=P.continuumStarless?{orig:other,sl:first}:{orig:first,sl:other};
}
function ctGenerate(d,slots,request){
 if(P.continuumStarless)throw Error(tr("Choisir les originaux avec étoiles.","Select originals with stars."));
 var cfg=request.settings,engine=cfg.engine;
 if(engine=="StarXTerminator"&&cfg[engine].remove_stars===false)
    throw Error(tr("Activer la suppression des étoiles.","Enable star removal."));
 if(engine=="StarNet2"&&cfg[engine].linear===false)
    throw Error(tr("Sélectionner le mode linéaire de StarNet2.","Select StarNet2 linear mode."));
 var jobs=slots.map(i=>{
    var v=findView(ctPrimary(i));
    if(!ctMono(v))throw Error(sourceSlotLabel(i)+tr(" · source monochrome requise."," · monochrome input required."));
    return {i:i,v:v};
 });
 var outputs=[];oscP.starRemoval=oscStarSettings(cfg);
 try{
    for(var job of jobs){
       d.statusLabel.text=engine+" · "+job.v.id+" · "+(outputs.length+1)+" / "+jobs.length;
       CoreApplication.processEvents();if(console.abortRequested)throw Error(tr("Interrompu","Aborted"));
       var copy=oscRemoveStars(job.v,engine,cfg[engine]);
       outputs.push(copy);
       if(cfg.assign)ctSetLink(job.i,copy.id);
    }
    if(outputs.length&&cfg.assign&&P.ct.mode==0)P.ct.mode=1;
    return outputs;
 }finally{d.refreshSourceLists();d.invalidatePreview();d.updateContinuumActions();}
}
function ctStarDialog(d,generate){
 var box=new Dialog;ctStack(box);
 var sl=P.continuumStarless,rows=box.rows=[];
 box.windowTitle=generate?tr("Générer les starless monochromes","Generate monochrome starless images"):
    sl?tr("Associer les originaux avec étoiles","Pair starred originals"):tr("Utiliser des starless existantes","Use existing starless images");
 var ids=P.ids.concat(P.rgbIds);
 var options=generate?[]:ImageWindow.windows.map(w=>w.mainView).filter(v=>ctMono(v)&&!ids.includes(v.id)).map(v=>v.id).sort();
 box.sizer.add(makeLabel(box,generate?
    tr("Cocher les couches monochromes à traiter. Les originaux restent intacts.","Check the monochrome layers to process. Originals remain intact."):
    sl?tr("Choisir les originaux monochromes pour la mesure de k.","Select the monochrome originals for measuring k."):
       tr("Associer les vues monochromes déjà ouvertes. Aucun traitement ne sera lancé.","Pair open monochrome views. No processing will run.")));
 var header=ctRow();
 function cell(row,text,width){var l=makeLabel(box,text);l.setScaledFixedWidth(width);row.add(l);return l;}
 cell(header,generate?tr("Générer","Generate"):tr("Couche","Layer"),74);
 cell(header,sl?"Starless":tr("Original","Original"),218);
 cell(header,generate?tr("Starless associée","Paired starless image"):sl?tr("Avec étoiles","With stars"):"Starless",260);box.sizer.add(header);
 for(let i=0;i<6;i++){
    let src=findView(ids[i]),old=findView(ctId(i,!sl)),r=ctRow(),c=null,list=null;
    if(generate){
       c=ctCheckBox(box,sourceSlotLabel(i),!!src&&!old);
       suiteTip(c,tr("Cocher les raies et les références à traiter. Les sources déjà associées restent disponibles si vous ne les régénérez pas.",
                     "Select the lines and references to process. Existing pairs remain available if you do not regenerate them."));
       c.enabled=!!ctMono(src);c.setScaledFixedWidth(74);r.add(c);
    }else cell(r,sourceSlotLabel(i),74);
    let id=src?src.id:"—",label=cell(r,id.length>29?id.slice(0,26)+"…":id,218);label.toolTip=id;
    if(generate){
       let name=old?old.id:"—";cell(r,name.length>35?name.slice(0,32)+"…":name,260).toolTip=name;
    }else{
       list=makeCombo(box,[tr("— Non associée —","— Not paired —")].concat(options),old?options.indexOf(old.id)+1:0,()=>{});
       suiteTip(list,sl?tr("Associer la version avec étoiles de cette même couche. Elle sert à mesurer k. Les dimensions et l’échelle doivent correspondre à la starless.",
                               "Assign the original with stars for this line. It is used to measure k. Match dimensions and scale to the starless copy."):
                       tr("Associer la version monochrome sans étoiles de cette couche. Conserver le même cadrage et la même échelle que l’original.",
                          "Pair this layer with its monochrome starless image. Keep the same registration and scale as the original."));
       list.setScaledFixedWidth(260);list.enabled=!!src;r.add(list);
    }
    box.sizer.add(r);rows.push({c:c,list:list});
 }
 if(generate){
    var group=ctRow();
    function pick(neededOnly){
       var needed=new Set;
       for(let line of d.checkedContinuumLines()){
          if(P.ct.mode!=2)needed.add(line);
          var s=P.continuum[line],w=ctLineWeights(line,s);
          w.forEach((v,i)=>{if(v>0)needed.add(3+i);});
       }
       rows.forEach(({c},i)=>c.checked=c.enabled&&(!neededOnly||needed.has(i)&&!findView(ctId(i,true))));
    }
    group.add(makeButton(box,tr("Tout cocher","Select all"),()=>pick(false)));
    group.add(makeButton(box,tr("Sources nécessaires manquantes","Missing required inputs"),()=>pick(true)));
    group.addStretch();box.sizer.add(group);
 }
 var actions=ctRow();actions.addStretch();
 box.applySelection=()=>{
    if(generate){
       var slots=rows.map(({c},i)=>c.enabled&&c.checked?i:-1).filter(i=>i>=0);
       if(!slots.length)throw Error(tr("Cocher au moins une source.","Check at least one source."));
       if(!oscStarEngines().length)throw Error(tr("Installer StarXTerminator ou StarNet2.","Install StarXTerminator or StarNet2."));
       var cfg=new OscStarDialog(slots);
       if(!cfg.execute())return false;
       box.task={slots:slots,request:cfg.request};
    }else{
       var backup=P.ct.links.slice(),used=new Set();
       try{
          rows.forEach(({list},i)=>{
             var other=options[list.currentItem-1]||"";
             if(other&&used.has(other))throw Error(tr("Couche déjà associée : ","Already paired layer: ")+other);
             if(other)used.add(other);
             ctSetLink(i,other);
          });
       }catch(e){P.ct.links=backup;throw e;}
    }
    return true;
 };
 actions.add(makeButton(box,generate?tr("Paramètres et génération…","Settings and generation…"):tr("Associer","Pair images"),()=>{
    try{if(box.applySelection())box.ok();}catch(e){showError(box,errText(e));}
 }));
 actions.add(makeButton(box,tr("Annuler","Cancel"),()=>box.cancel()));box.sizer.add(actions);box.adjustToContents();return box;
}
function ctManager(d,generate){
 if(d.busy||P.operation!=1)return;
 d.timer.stop();
 try{
    if(generate&&P.continuumStarless)return;
    var box=ctStarDialog(d,generate);
    if(!box.execute())return;
    if(generate)d.runBusy(()=>ctGenerate(d,box.task.slots,box.task.request));
    else{
       if(!P.continuumStarless&&P.ct.mode==0&&P.ct.links.some(e=>!!e))P.ct.mode=1;
       d.invalidatePreview();d.updateContinuumActions();
    }
 }catch(e){showError(d,errText(e));}
 finally{if(d.previewDirty)d.schedulePreview();}
}


function ctPlot(g,w,h,tab,fit,report){
 var pts=fit.points,X=56,Y=36,W=w-82,H=h-75;
 var x=u=>Math.round(X+clamp(u,0,1)*W),y=v=>Math.round(Y+(1-clamp(v,0,1))*H);
 var pen=c=>g.pen=new Pen(c),label=(a,b,t)=>g.drawText(Math.round(a),Math.round(b),t);
 g.fillRect(0,0,w,h,new Brush(0xff101923));pen(0xff324357);
 if(tab==3){
    let m=fit.spatial;
    pen(0xffeeeeee);
    if(!m||m.reason){
       label(X,30,tr("k uniforme · ","Uniform k · ")+ctSpatialReason(m?m.reason:"stale"));
       label(X,60,"k = "+ctPct(100*fit.k));return;
    }
    let selected=report&&report.best===fit&&report.key===ctSignature(report.line),applied=selected&&P.ct.variable&&P.continuum[report.line].selected;
    let field=ctScaleSurface(m,applied?P.continuum[report.line].percent:100*fit.k);
    label(X,22,(applied?tr("Modèle appliqué","Applied model"):tr("Modèle estimé","Estimated model"))+" · "+ctModelName(m.degree)+
       tr(" · bleu = k faible, orange = k élevé"," · blue = lower k, orange = higher k"));
    for(let i=0;i<96;i++)for(let j=0;j<52;j++){
       let v=ctFieldValue(field,(i+.5)/96-.5,(j+.5)/52-.5);
       let t=field.high==field.low ? .5 : clamp((v-field.low)/(field.high-field.low),0,1);
       let color=0xff000000+65536*Math.round(33+215*t)+256*Math.round(121+36*t)+Math.round(220-154*t);
       g.fillRect(x(i/96),y(1-j/52),x((i+1)/96),y(1-(j+1)/52),new Brush(color));
    }
    for(let p of pts)if(p.ok){
       let u=x(p.x),v=y(1-p.y);g.fillRect(u-1,v-1,u+1,v+1,new Brush(0xcc162332));
    }
    label(X,h-12,ctSpatialLabel(field)+"    ·    "+tr("Points = étoiles retenues","Dots = retained stars"));
    return;
 }

 let scope="";
 if(tab==2&&report){
    let nx=Math.min(3,Math.ceil(report.width/896)),ny=Math.min(3,Math.ceil(report.height/896));
    let tw=Math.min(896,Math.floor(report.width/nx)),th=Math.min(896,Math.floor(report.height/ny));
    scope=report.field?tr("Toute l’image","Whole image"):tr("Échantillonnage rapide","Quick sampling")+" · "+nx+" × "+ny;
    if(report.field)g.fillRect(X,Y,X+W,Y+H,new Brush(0xff183043));
    else for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
       let u=Math.floor((i+.5)*report.width/nx-tw/2),v=Math.floor((j+.5)*report.height/ny-th/2);
       g.fillRect(x(u/report.width),y(1-v/report.height),x((u+tw)/report.width),y(1-(v+th)/report.height),new Brush(0xff203f54));
    }
 }
 for(var i=0;i<=5;i++){g.drawLine(x(i/5),Y,x(i/5),Y+H);g.drawLine(X,y(i/5),X+W,y(i/5));}
 var k=fit.k,L=Math.max(.001,fit.spread*4),lo=Math.max(0,k-L),hi=k+L;
 var maxA=Math.max(...pts.map(p=>p.a)),maxB=Math.max(maxA*k,...pts.map(p=>p.b));
 pen(0xffeeeeee);
 label(X,22,[tr("Flux NB ↑    ·    Flux du continuum →    ·    rouge = rejet","NB flux ↑    ·    Continuum flux →    ·    red = rejected"),
 tr("Nombre d’étoiles ↑    ·    k (%) →    ·    extrêmes regroupés aux bords","Star count ↑    ·    k (%) →    ·    tails pooled at edges"),
 tr("Carte de k    ·    bleu < estimation < orange    ·    gris = rejet","Map of k    ·    blue < estimate < orange    ·    grey = rejected")][tab]);
 if(tab==1){
   var hist=new Uint32Array(40);
   for(let p of pts)hist[clamp(Math.floor(40*(p.k-lo)/(hi-lo)),0,39)]++;
   var max=Math.max(...hist);
   for(var j=0;j<40;j++)g.fillRect(x(j/40),y(hist[j]/max),x((j+1)/40)-1,y(0),new Brush(0xff55c0e8));
   label(10,Y+12,String(max));label(X,h-14,(100*lo).toFixed(2)+" %");label(X+W-58,h-14,(100*hi).toFixed(2)+" %");
   pen(0xffffb459);var mark=x((k-lo)/(hi-lo));g.drawLine(mark,Y,mark,Y+H);label(mark-26,h-14,(k*100).toFixed(2)+" %");
 }else{
   if(tab==0){
      label(X,h-12,"0");label(X+W-60,h-12,maxA.toPrecision(4));label(2,Y+10,maxB.toPrecision(3));
      pen(0xffffbf63);g.drawLine(X,y(0),x(1),y(maxA*k/maxB));
   }else label(X,h-12,"k = "+(k*100).toFixed(2)+" %    ·    "+scope+"    ·    "+tr("fond clair = champ analysé","lighter area = searched field"));
   for(let p of pts){
      var a=x(tab?p.x:p.a/maxA),b=y(tab?1-p.y:p.b/maxB);
      var color=tab?(p.ok?(p.k>k?0xffffaa53:0xff5eb9ff):0xff757575):(p.ok?0xff67e0d9:0xffff6464);
      g.fillRect(a-2,b-2,a+3,b+3,new Brush(color));
   }
 }
}
function ctReport(d){
 var box=new Dialog;ctStack(box);box.windowTitle=tr("Bilan photométrique","Photometric results");
 var lines=[1,2,0].filter(i=>d.ctReports[i]);
 if(!lines.length)throw Error(tr("Estimer au moins une raie.","Estimate at least one line."));
 var head=ctRow(),info=makeLabel(box,""),graph=new Control(box),index=Math.max(0,lines.indexOf(P.continuumView));
 var line=makeCombo(box,lines.map(i=>SOURCE_NAMES[i]),index,()=>update(true));
 var method=makeCombo(box,[],0,()=>update(false)),tab=makeCombo(box,[tr("Régression","Regression"),tr("Distribution de k","Distribution of k"),tr("Carte de k","Map of k"),tr("Modèle de k","k model")],0,()=>{plotTip();graph.update();});
 suiteTip(line,tr("Choisir une raie déjà mesurée pour examiner ses étoiles et son coefficient k.","Select a measured line to inspect its stars and coefficient k."));
 suiteTip(method,tr("Comparer les résultats pour cette raie. La coche indique la méthode retenue. Changer de graphique ou de méthode ici laisse les dosages intacts.",
     "Compare results for this line. The check marks the chosen method. Changing this graph or method leaves the mix unchanged."));
 suiteTip(tab,tr("Régression montre la pente k. Distribution révèle la dispersion des rapports. Carte situe les étoiles dans le champ. Modèle montre la variation spatiale retenue.",
     "Regression shows slope k. Distribution shows the spread of ratios. Map locates stars in the field. Model shows the selected spatial variation."));
 function plotTip(){
    suiteTip(graph,[
       tr("Une étoile par point. La pente donne k. Un nuage resserré autour de la droite indique un rapport régulier. Les points rouges sont écartés.",
          "Each point is a star. The slope gives k. A tight cloud around the line indicates a consistent ratio. Red points are rejected."),
       tr("Un pic resserré près du trait orange indique des mesures cohérentes. Plusieurs pics invitent à vérifier les étoiles et les références.",
          "A narrow peak near the orange line indicates consistent measurements. For multiple peaks check the stars and references."),
       tr("Bleu indique un k local plus faible, orange un k plus fort, gris une étoile écartée. Les groupes réguliers correspondent aux zones échantillonnées. Choisir Toute l’image et réestimer pour couvrir le champ.",
          "Blue marks a lower local k, orange a higher one, gray a rejected star. Regular clusters reflect sampled regions. Enable Whole image and re-estimate to cover the field."),
       tr("Comparer la surface retenue aux étoiles mesurées. Si le modèle reste uniforme, lire le motif affiché avant de forcer un modèle plus complexe.",
          "Compare the selected surface with the measured stars. If the model remains uniform, read the reason before forcing a more complex model.")
    ][tab.currentItem]);
 }
 plotTip();
 head.add(line);head.add(method,100);head.add(tab);box.sizer.add(head);
 info.setScaledMinSize(660,128);info.wordWrapping=true;box.sizer.add(info);graph.setScaledMinSize(660,300);box.sizer.add(graph,100);
 var active=null,updating=false;
 function update(reset){
    if(updating)return;updating=true;
    var l=lines[line.currentItem],rep=d.ctReports[l],s=P.continuum[l];
    if(reset){
       method.clear();for(var a of rep.options)method.addItem(ctMethods()[a.m]+(a==rep.best?"  ✓":""));
       method.currentItem=rep.options.indexOf(rep.best);
    }
    var a=active=rep.options[method.currentItem],q=a.points.map(p=>p.k).sort((a,b)=>a-b);
    var pc=x=>(x*100).toFixed(2)+" %";
    info.text=tr("Détectées / utilisables / retenues / hors ajustement","Detected / usable / retained / fit outliers")+"    "+[rep.detected,rep.usable,a.kept,a.points.length-a.kept].join(" / ")+
     "    ·    "+tr("Contrôle","Validation")+" "+rep.held+"    ·    "+tr("Erreur k global","Global k error")+" "+pc(a.validation)+
     "\nk = "+pc(a.k)+tr("    ·    Appliqué ","    ·    Applied ")+s.percent.toFixed(1)+" %    ·    σ = "+pc(a.spread)+"    ·    Q1 – Q3    "+pc(q[Math.floor(q.length*.25)])+" – "+pc(q[Math.floor(q.length*.75)])+
     "\n"+(ctRedOnly(l)?[0]:[1,2]).map(i=>rgbLabel(i)+" "+pc(a.w[i])).join("    ")+"    ·    FWHM    "+a.widths.map((v,i)=>(i?rgbLabel(rep.ids[i-1]):SOURCE_NAMES[l])+" "+(v?v.toFixed(2):"—")).join(" / ")+" px"+
     "\n"+(rep.key!=ctSignature(l)?tr("Sources ou réglages modifiés, réestimer.","Changed inputs or settings, estimate again."):rep.reliable?tr("Mesure stable","Stable measurement"):tr("À contrôler","Check measurement"))+
     (rep.divergent?tr(" · Méthodes divergentes"," · Methods disagree"):"")+"    ·    "+rep.options.map(o=>ctMethods()[o.m]+" "+pc(o.k)).join("   ");
    info.text+="\n"+(rep.field?tr("Recherche sur toute l’image","Whole-image search"):tr("Recherche rapide par zones","Quick regional search"));
    if(a.spatial)info.text+=a.spatial.reason?tr(" · k uniforme · "," · uniform k · ")+ctSpatialReason(a.spatial.reason):
       " · "+ctModelName(a.spatial.degree)+tr(" · écart médian −"," · median error −")+ctPct(100*a.spatial.improvement);
    if(a.spatial&&a.spatial.fallback)info.text+=tr(" · degré 2 écarté · "," · degree 2 rejected · ")+ctSpatialReason(a.spatial.fallback);
    let scores=ctModelScores(a);
    if(scores)info.text+="\n"+scores;
    info.toolTip=rep.warnings.join("\n");updating=false;graph.update();
 }
 graph.onPaint=function(){if(!active)return;var g=new Graphics(graph);try{ctPlot(g,graph.width,graph.height,tab.currentItem,active,d.ctReports[lines[line.currentItem]]);}finally{g.end();}};
 var end=ctRow();end.addStretch();end.add(makeButton(box,tr("Fermer","Close"),()=>box.ok()));box.sizer.add(end);
 update(true);box.adjustToContents();box.graph=graph;box.tabs=tab;box.methods=method;return box;
}
function ctAdvanced(d){
 var box=new Dialog;ctStack(box);box.windowTitle=tr("Mesures et correction du flux","Measurement and flux correction");
 function entry(text,min,max,prec,v){
    var c=new NumericControl(box);c.label.text=text;c.setReal(prec>0);c.setRange(min,max);
    if(prec)c.setPrecision(prec);c.slider.setRange(Math.round(min*10**prec),Math.round(max*10**prec));c.setValue(v);box.sizer.add(c);return c;
 }
 var n=entry(tr("Étoiles max.","Max. stars"),20,2000,0,P.ct.limit),peak=entry(tr("Pic maximal","Peak limit"),.1,1,2,P.ct.peak);
 suiteSliderReset(n,500,tr);suiteSliderReset(peak,.9,tr);
 var correction=ctCheckBox(box,tr("Activer la correction de flux","Enable flux correction"),P.ct.fluxCorrection,showCorrection);
 correction.toolTip=tr("Décochée, la soustraction du continuum reste active avec c = 0 pour les trois raies.",
    "When unchecked, continuum subtraction remains active with c = 0 for all three lines.");
 box.sizer.add(correction);
 var help=makeLabel(box,tr("Sans mesure indépendante, laisser c à 0,000.","Without an independent measurement, leave c at 0.000."));
 box.sizer.add(help);
 var cc=P.continuum.map((s,i)=>entry("c · "+SOURCE_NAMES[i],0,1,3,s.c||0));
 for(let control of cc)suiteSliderReset(control,0,tr);
 n.toolTip=tr("Plafond par raie pour mesurer k. Valeur initiale 500.","Maximum per line for estimating k. Default 500.");
 peak.toolTip=tr("Écarte les étoiles dont le pic dépasse ce seuil. Valeur initiale 0,90.","Excludes stars above this peak threshold. Default 0.90.");
 for(let c of cc)c.toolTip=tr("Rapport du signal de la raie dans la référence large bande à celui dans la couche étroite, sur les mêmes échelles que les images traitées.",
    "Line signal in the broadband reference divided by its narrowband signal, on the actual image scales.");
 for(let c of [n,peak,...cc])suiteTip(c,c.toolTip);
 suiteTip(correction,tr("La référence large bande peut contenir un peu de la raie. La correction compense cette perte après soustraction. Sans mesure indépendante de c, laisser décoché. Le retrait du continuum reste actif.",
     "The broadband reference may include some line signal. This compensates for that loss after subtraction. Without an independent measurement of c leave this off. Continuum subtraction still works."));
 var gain=makeLabel(box,tr("Gain de 1 / (1 − k × c) · k en fraction · k × c ≤ 0,90","Gain of 1 / (1 − k × c) · k as a fraction · k × c ≤ 0.90"));
 box.sizer.add(gain);
 function showCorrection(on){
    for(let control of [help,...cc,gain])control.visible=on;
    box.setVariableHeight();
    box.adjustToContents();
    if(!on&&compactHeight)box.setFixedHeight(compactHeight);
    else box.setFixedHeight();
 }
 var row=ctRow();row.addStretch();row.add(makeButton(box,tr("Appliquer","Apply"),()=>{
    n.evaluate();peak.evaluate();
    if(correction.checked)for(let c of cc)c.evaluate();
    if(correction.checked&&cc.some((v,i)=>v.value*P.continuum[i].percent>90)){showError(box,tr("Réduire c ou k.","Reduce c or k."));return;}
    P.ct.limit=n.value;P.ct.peak=peak.value;
    P.ct.fluxCorrection=correction.checked;
    if(correction.checked)cc.forEach((v,i)=>P.continuum[i].c=v.value);
    box.ok();
 }));row.add(makeButton(box,tr("Annuler","Cancel"),()=>box.cancel()));box.sizer.add(row);box.setScaledMinWidth(480);showCorrection(false);var compactHeight=box.height;if(correction.checked)showCorrection(true);
 if(box.execute()){d.updateContinuumActions();d.schedulePreview();}
}

function ctViews(){return [tr("Corrigé","Corrected"),tr("Original","Original"),"Starless",tr("Continuum composite","Composite continuum"),tr("Continuum retiré","Removed signal"),tr("Zones à risque","At-risk pixels"),tr("Surcorrection","Oversubtraction"),tr("Protection des creux","Shadow protection")];}
function ctComparisons(){return [tr("Source / Corrigé","Source / Corrected"),tr("Starless / Corrigé","Starless / Corrected"),tr("Continuum / Retiré","Composite / Removed"),tr("Original / Starless","Original / Starless"),tr("Ouverture / PSF","Aperture / PSF"),tr("Ouverture / Composite","Aperture / Composite"),tr("Corrigé / Risques","Corrected / Risk"),tr("Corrigé / Surcorrection","Corrected / Oversubtraction"),tr("Corrigé / Protection","Corrected / Protection")];}
// UI workflow only. Photometry, image generation, preview and full-size
// processing all use their existing 1.7 implementations.
function ctBuildGuide(d){
   var g=d.ctGuide=new Control(d);
   g.sizer=new VerticalSizer; g.sizer.spacing=3; g.steps=[];
   var strip=ctRow();g.sizer.add(strip);
   for(let title of [tr("Sources","Sources"),tr("Raies","Lines"),tr("Estimation","Estimation"),
                     tr("Étoiles","Stars"),tr("Aperçu","Preview"),tr("Création","Output")]){
      let label=makeLabel(g,"");
      label.caption=title;label.useRichText=true;
      label.textAlignment=TextAlignment.HorzCenter|TextAlignment.VertCenter;
      label.setScaledFixedHeight(23);
      strip.add(label,100);g.steps.push(label);
   }
   g.hint=makeLabel(g,"");g.hint.useRichText=true;
   g.hint.setScaledFixedHeight(19);g.sizer.add(g.hint);
   g.coach=suiteCoach(g,g.steps,2,tr,g.sizer);
   d.ctManual=[];d.ctError=[];d.ctDone="";
}
function ctEstimateValid(d,l){
   var rep=d.ctReports[l];
   return !!rep&&rep.key===ctSignature(l);
}
function ctEstimatedPercent(d,l){return continuumTick(100*d.ctReports[l].best.k)/10;}
function ctPct(v){return (P.language=="fr"?v.toFixed(1).replace(".",","):v.toFixed(1))+" %";}
function ctLayerList(a){return a.map(i=>sourceSlotLabel(i)).join(" / ");}
function ctRequired(lines){
   let layers=new Set(),refs=new Set();
   for(let l of lines){
      layers.add(l);
      ctLineWeights(l,P.continuum[l]).forEach((w,i)=>{
         if(w>0){refs.add(3+i);layers.add(3+i);}
      });
   }
   let sl=ctMode()==1?[...layers]:ctMode()==2?[...refs]:[];
   return {all:[...layers],sl:sl,missing:sl.filter(i=>!findView(ctId(i,true)))};
}
function ctEstimateProblem(lines){
   if(!lines.length)return tr("Cocher une raie chargée.","Check a loaded line.");
   for(let l of lines){
      let s=P.continuum[l],ids=[l].concat(CONTINUUM_REFS[s.reference].filter(i=>
         s.reference!=5||P.ct.method>=2||ctLineWeights(l,s)[i]>0).map(i=>3+i));
      let missing=ids.filter(i=>!findView(ctId(i,false)));
      if(missing.length)return P.continuumStarless?
         tr("Associer les originaux ou régler k à la main. ","Pair originals or set k manually. ")+ctLayerList(missing):
         tr("Charger les originaux pour la mesure. ","Load originals for measurement. ")+ctLayerList(missing);
      try{ctCheck(ids.map(i=>ctPlane(i,false)));}
      catch(e){return errText(e);}
   }
   return "";
}
function ctFlowKey(d){
   return JSON.stringify([P.ids,P.rgbIds,P.ct.links,P.continuum,P.continuumView,ctMode(),P.ct.fluxCorrection,P.ct.variable,P.ct.fullField,P.ct.kModel,d.checkedContinuumLines().map(i=>ctSignature(i))]);
}
function ctFormula(l,d){
   let s=P.continuum[l],mode=ctMode(),w=ctLineWeights(l,s);
   let ref=w.map((v,i)=>!v?"":(v==1?"":ctPct(100*v)+" ")+rgbLabel(i)).filter(Boolean).join(" + ");
   if(ref.indexOf("+")>=0)ref="("+ref+")";
   let sl=tr(" sans étoiles"," starless");
   let label=ctPct(s.percent);
   if(P.ct.variable&&s.percent>0&&!ctSpatialState(d,l).reason)label="k(x,y)";
   return SOURCE_NAMES[l]+(mode==1?sl:"")+" − "+label+" × "+ref+(mode?sl:"");
}
function ctHistogramHeading(d){
   let line=P.continuumView;
   let name=findView(P.ids[line])?SOURCE_NAMES[line]+" · ":"";
   d.histGroup.title=name+tr("Histogramme DATA signé","Signed DATA histogram");
}
function ctRefreshGuide(d){
   if(P.operation!=1||!d.ctGuide||!d.ctSummary)return;
   if(d.previewDirty)d.blink.clear();
   d.blink.shared.visible=!P.ct.dual;
   if(d.lastContinuum&&d.lastContinuum.line!=P.continuumView){
      d.blink.clear();d.lastContinuum=null;d.previewDirty=true;
      d.previewBox.setBitmap(null);d.ctSecond.setBitmap(null);
      d.updateSelectedHistogram();
   }
   ctHistogramHeading(d);
   let g=d.ctGuide,lines=d.checkedContinuumLines(),l=P.continuumView,s=P.continuum[l];
   let assigned=[0,1,2].filter(i=>!!findView(P.ids[i])),req=ctRequired(lines),problem=ctEstimateProblem(lines);
   let missing=req.all.filter(i=>!findView(ctPrimary(i))),bad="",manual=false,review=false;
   for(let i of lines){
      let state=P.continuum[i],valid=ctEstimateValid(d,i),edited=d.ctManual[i]===ctSignature(i);
      if(!valid&&(!edited||P.ct.variable&&state.percent>0)||state.needGB||state.needRed||d.ctError[i])bad=bad||SOURCE_NAMES[i];
      if(edited&&(!valid||state.percent!=ctEstimatedPercent(d,i)))manual=true;
      if(valid&&!d.ctReports[i].reliable)review=true;
   }
   let geom="";
   if(!missing.length)try{
      for(let i of lines){
         ctCheck(ctRequired([i]).all.map(slot=>ctPlane(slot,P.continuumStarless)));
         if(!req.missing.length)ctCheck(ctRequired([i]).all.map(slot=>ctPlane(slot,slot<3?ctMode()==1:ctMode()!=0)));
      }
   }catch(e){geom=errText(e);}
   let ready=!!lines.length&&!missing.length&&!geom;
   let sizeIssue=ctSizes(d,lines,req);
   let current=!!d.lastContinuum&&d.lastContinuum.line==l&&!d.previewDirty&&lines.includes(l);
   let done=!!d.ctDone&&d.ctDone==ctFlowKey(d);
   let states=[assigned.length>0,ready,ready&&!bad,ready&&!req.missing.length,current,done];
   let n=states.findIndex(x=>!x);
   let hint;
   if(!assigned.length)hint=tr("Charger les images linéaires alignées, en couleur ou en monochrome.","Load registered linear colour or monochrome images.");
   else if(!lines.length)hint=tr("Cocher une ou plusieurs raies à traiter.","Check one or more lines to process.");
   else if(missing.length)hint=tr("Ajouter la référence manquante ou modifier le choix. ","Add the missing reference or change the selection. ")+ctLayerList(missing);
   else if(geom)hint=geom;
   else if(bad&&P.ct.variable)hint=problem||bad+tr(" · Cliquer sur « Tout estimer » pour calculer k(x,y), ou décocher « k variable » pour utiliser un dosage uniforme.",
      " · Click Estimate all to calculate k(x,y), or clear Variable k to apply a uniform amount.");
   else if(bad)hint=problem||bad+tr(" · Choisir le traitement des étoiles, puis cliquer sur « Estimer et préparer l’aperçu » ou régler k à la main."," · Choose star processing, then click Estimate and prepare preview or set k manually.");
   else if(req.missing.length)hint=tr("Générer ou associer les starless pour ","Generate or pair starless images for ")+ctLayerList(req.missing)+".";
   else if(!lines.includes(l))hint=tr("Afficher une raie cochée pour contrôler la correction.","Select a checked line to inspect its correction.");
   else if(!current)hint=d.continuumPrepared?tr("Actualiser l’aperçu après les réglages.","Update the preview after editing."):tr("Préparer l’aperçu puis comparer avec « Double ».","Prepare the preview, then compare with Dual.");
   else if(done)hint=tr("Création terminée. Les images sont ouvertes dans PixInsight.","Output created. Images are open in PixInsight.");
   else hint=(review?tr("Contrôler le bilan. ","Check the report. "):"")+tr("Comparer avec « Double », ajuster k et le fond puis créer la couche ou les raies cochées.","Compare with Dual, adjust k and the background, then create the current or checked layers.");
   if(sizeIssue&&geom)hint=sizeIssue;
   if(d.ctRunning){n=d.ctRunning-1;hint=d.ctProgress;}
   g.steps.forEach((a,i)=>{
      let active=n==i,good=states[i]&&!active;
      let text=(good?"✓  ":"")+(i+1)+" · "+a.caption;
      if(i==2&&manual&&!bad)text=tr("3 · k manuel","3 · Manual k");
      if(i==3&&ctMode()==0)text=tr("4 · Originaux","4 · Originals");
      a.text="<b>"+text+"</b>";
      let style=active?"#185c95;color:#ffffff":good?"#dcf2eb;color:#125b49":"#e6e9ec;color:#4a5260";
      if(style!==a.lastStyle){a.styleSheet="QLabel {background-color:"+style+"; border-radius:3px;}";a.lastStyle=style;}
   });
   g.hint.text=(n>=0?"<b>"+tr("Étape ","Step ")+(n+1)+"/6</b>   ":"")+sourceHtml(hint);
   g.hint.toolTip=sourceHtml(hint);
   g.coach(n+1);
   g.hint.visible=true;
   d.ctAll.enabled=d.ctGo.enabled=!!lines.length&&!problem&&!missing.length&&!geom;
   d.ctGo.styleSheet=d.ctGo.enabled?"QPushButton { background-color:#185c95; color:white; border:1px solid #134f80; border-radius:3px; font-weight:bold; } QPushButton:hover {background-color:#216eaa;} QPushButton:pressed {background-color:#103d66;}":"";
   suiteTip(d.ctGo,((problem||geom)?(problem||geom)+"\n":"")+tr(
      "Mesurer k sur les raies cochées, préparer si besoin les starless après confirmation puis afficher l’aperçu. Vérifier le résultat avant de créer les couches.",
      "Measure k on checked lines, prepare any missing starless copies after confirmation, then display the preview. Check the result before creating layers."));
   d.ctStars.text=!lines.length?tr("Choisir les raies.","Select lines."):ctMode()==0?
      tr("Soustraction sur les originaux.","Subtract on originals."):req.missing.length?
      tr("Starless manquantes · ","Missing starless · ")+ctLayerList(req.missing):
      tr("Starless associées · ","Paired starless · ")+ctLayerList(req.sl);
   d.ctStars.toolTip=req.sl.map(i=>sourceSlotLabel(i)+" · "+sourceHtml(ctId(i,true)||"—")).join("<br/>");
   for(let i=0;i<3;i++){
      let row=d.continuumControls[i],v=P.continuum[i],chosen=lines.includes(i),valid=chosen&&ctEstimateValid(d,i);
      let was=valid?ctEstimatedPercent(d,i):null;
      row.restore.enabled=valid&&was!=v.percent;
      row.estimate.enabled=chosen&&!ctEstimateProblem([i]);
      row.restore.toolTip=valid?tr("Revenir à l’estimation de ","Restore estimate of ")+ctPct(was):tr("Estimer cette raie d’abord.","Estimate this line first.");
      row.measured.text=!chosen?"—":d.ctError[i]?tr("Échec","Failed"):valid?ctPct(was)+(was!=v.percent?" *":""):
          d.ctManual[i]===ctSignature(i)?tr("Manuel","Manual"):d.ctReports[i]?tr("À refaire","Stale"):tr("Non mesuré","Not measured");
      row.measured.toolTip=sourceHtml(d.ctError[i]||tr("Estimation de k. * indique un dosage ajusté.","Estimated k. * indicates an adjusted amount."));
      ctDoseHint(d,row,i,valid);
   }
   d.ctSummary.text=lines.includes(l)?tr("6 · Base  ","6 · Base  ")+ctFormula(l,d)+(s.background==CONTINUUM_PROTECT?tr("  ·  Protection ","  ·  Protection ")+s.preserve+" %":"")+
      (ctFluxCoefficient(s)?tr("  ·  Flux corrigé","  ·  Flux corrected"):""):tr("6 · Création","6 · Output");
   d.ctSummary.toolTip=tr("Soustraction de base avant les options de fond et de flux. La STF ne change pas les pixels.","Basic subtraction before background and flux options. STF does not change pixel values.");
}
function ctProgress(d,n,msg){
   d.ctRunning=n;d.ctProgress=msg;
   if(msg)d.statusLabel.text=msg;
   ctRefreshGuide(d);
}
function ctGenerateNeeded(d,slots,guided){
   if(!slots.length)return true;
   if(!oscStarEngines().length)throw Error(tr("Installer StarXTerminator ou StarNet2, ou utiliser des starless existantes.","Install StarXTerminator or StarNet2, or use existing starless images."));
   let opts=new OscStarDialog(slots);
   if(guided){opts.assign.checked=true;opts.assign.enabled=false;}
   d.ctGenerationError=false;
   if(!opts.execute())return false;
   let complete=false;
   d.runBusy(()=>{ctGenerate(d,slots,opts.request);complete=true;});
   d.ctGenerationError=!complete;
   return complete;
}
function ctRunGuided(d){
   if(d.updating||d.sourceIOBusy()||d.ctRunning)return;
   d.timer.stop();
   try{
      d.commitEdits();d.timer.stop();
      let lines=d.checkedContinuumLines(),issue=ctEstimateProblem(lines);
      if(issue)throw Error(issue);
      if(!lines.includes(P.continuumView))P.continuumView=lines[0];
      d.invalidatePreview();
      ctProgress(d,3,tr("Mesure sur les originaux avec étoiles…","Measuring originals with stars…"));
      if(!d.ctEstimate(lines,undefined,true))return;
      // Automatic OIII fitting can change the active set of reference channels.
      let req=ctRequired(lines);
      if(req.missing.length){
         ctProgress(d,4,tr("Starless à générer · ","Starless to generate · ")+ctLayerList(req.missing));
         if(!ctGenerateNeeded(d,req.missing,true)){
            if(!d.ctGenerationError)d.statusLabel.text=tr("Génération interrompue. Les estimations sont conservées.","Generation stopped. Estimates kept.");
            return;
         }
      }
      for(let l of lines)continuumPair(l);
      ctProgress(d,5,tr("Préparation de l’aperçu…","Preparing preview…"));
      // Present the selected correction, even after a comparison of older fits.
      d.continuumDisplay.currentItem=0;
      if(P.ct.dual)P.ct.pair=0;
      d.updateContinuumActions();d.preparePreview(false);
   }catch(e){d.statusLabel.text=errText(e);showError(d,sourceHtml(errText(e)));}
   finally{d.timer.stop();d.ctRunning=0;d.updateContinuumActions();}
}


function ctBuild(d,right){
 ctBuildGuide(d);
 var h=d.ctStarGroup=new GroupBox(d);
 h.title=tr("4 · Traitement des étoiles","4 · Star processing");ctStack(h);
 h.sizer.margin=5;h.sizer.spacing=3;
 var r=ctRow();h.sizer.add(r);
 d.ctMode=makeCombo(h,[tr("Avec étoiles","With stars"),tr("Sur les starless","On starless images"),tr("Garder les étoiles NB","Keep NB stars")],ctMode(),i=>{
    if(d.updating||d.busy)return;P.ct.mode=i;d.updateContinuumActions();d.schedulePreview();
 });
 d.ctMode.toolTip=tr(
    "Ce menu choisit les images utilisées pour la soustraction. Avec étoiles utilise les originaux. Sur les starless utilise les deux images sans étoiles. Garder les étoiles NB soustrait le continuum sans étoiles de la raie originale. L’estimation de k utilise toujours les originaux.",
    "This menu selects the images used for subtraction. With stars uses both originals. On starless images uses both starless images. Keep NB stars subtracts the starless continuum from the original line. Estimating k always uses the originals.");
 r.add(d.ctMode,100);
 d.ctStars=makeLabel(h,"");d.ctStars.wordWrapping=true;d.ctStars.setScaledFixedHeight(28);r.add(d.ctStars,125);
 r=ctRow();h.sizer.add(r);
 d.ctGenButton=makeButton(h,tr("Générer les starless…","Generate starless…"),()=>{
    if(d.busy||d.updating)return;
    d.timer.stop();
    try{
       let lines=d.checkedContinuumLines(),req=ctRequired(lines);
       if(ctMode()!=0&&req.missing.length&&req.all.every(i=>ctMono(findView(ctPrimary(i)))))
          ctGenerateNeeded(d,req.missing,false);
       else ctManager(d,true);
    }catch(e){showError(d,sourceHtml(errText(e)));}
    finally{if(d.previewDirty&&d.continuumPrepared)d.schedulePreview();}
 });
 d.ctUseButton=makeButton(h,tr("Utiliser des starless existantes…","Use existing starless…"),()=>ctManager(d,false));r.add(d.ctGenButton,100);r.add(d.ctUseButton,130);
 d.continuumInputRow.sizer.addStretch();
 d.continuumInputRow.sizer.add(d.ctAdvancedButton=makeButton(d.continuumInputRow,tr("Réglages avancés…","Advanced settings…"),()=>ctAdvanced(d)));
 var group=d.ctEstGroup=new GroupBox(d);ctStack(group);group.title=tr("3 · Estimation photométrique","3 · Photometric estimation");
 group.sizer.margin=4;group.sizer.spacing=2;
 var row=ctRow();d.ctMethod=makeCombo(group,ctMethods().map((n,i)=>i==2?tr("Composite OIII · auto R","OIII composite · auto R"):n),P.ct.method,i=>{if(!d.updating){P.ct.method=i;d.updateContinuumActions();if(P.ct.variable)d.schedulePreview();}});
 row.add(d.ctMethod,100);row.add(d.ctAll=makeButton(group,tr("Tout estimer","Estimate all"),()=>d.ctEstimate(d.checkedContinuumLines())));
 row.add(d.ctReportButton=makeButton(group,tr("Bilan…","Results…"),()=>{try{ctReport(d).execute();}catch(e){showError(d,errText(e));}}));group.sizer.add(row);
 d.ctNote=makeLabel(group,"");d.ctNote.wordWrapping=true;d.ctNote.setScaledFixedHeight(28);
 let coverage=ctRow();
 d.ctFull=ctCheckBox(group,tr("Toute l’image","Whole image"),P.ct.fullField,on=>{
    if(d.updating||d.busy||P.ct.fullField===on)return;
    let changed=P.ct.variable;
    P.ct.fullField=on;if(!on)P.ct.variable=false;
    d.ctDone="";d.ctError=[];d.updateContinuumActions();if(changed)d.schedulePreview();
    d.statusLabel.text=tr("Relancer l’estimation de k. Les dosages actuels sont conservés.","Re-estimate k. Current amounts are unchanged.");
 });
 d.ctFull.toolTip=tr("Décoché, analyse rapide de 9 zones au maximum. Coché, recherche sur tout le champ. Relancer l’estimation. Le plafond d’étoiles reste dans les réglages avancés.",
    "Unchecked, sample up to nine regions. Checked, search the whole field. Estimate again. Advanced settings still limit the number of stars.");
 d.ctVariable=ctCheckBox(group,tr("k variable","Variable k"),P.ct.variable,on=>{
    if(d.updating||d.busy||P.ct.variable===on)return;
    P.ct.variable=on;if(on)P.ct.fullField=true;
    d.ctDone="";d.updateContinuumActions();d.schedulePreview();
    if(on&&!ctEstimateValid(d,P.continuumView))
       d.statusLabel.text=tr("Cliquer sur « Tout estimer » pour mesurer k sur tout le champ.","Click Estimate all to measure k across the field.");
 });
 d.ctVariable.toolTip=tr("Active Toute l’image. Estimer sur les originaux avec étoiles. Le dosage multiplie toute la surface. Le bilan explique le modèle retenu par raie.",
    "Enables Whole image. Estimate on originals with stars. The amount scales the entire surface. See Results for the model used for each line.");
 d.ctKModel=makeCombo(group,[0,1,2].map(ctModelMode),P.ct.kModel,i=>{
    if(d.updating||d.busy||!P.ct.variable||![0,1,2].includes(i)||P.ct.kModel===i)return;
    P.ct.kModel=i;
    for(let report of d.ctReports)if(report&&report.field)
       for(let fit of report.options)fit.spatial=ctSpatialFit(fit,i);
    d.ctDone="";d.updateContinuumActions();d.schedulePreview();
 });
 d.ctKModel.toolTip=tr("Auto par raie compare k uniforme, plan et surface de degré 2 par validation croisée. Il faut au moins 40 étoiles pour le plan et 80 bien réparties pour le degré 2. Un modèle insuffisamment étayé cède la place à un modèle plus simple.",
    "Auto per line compares uniform k, a plane and a quadratic by cross-validation. A plane needs 40 stars and a quadratic 80 well-distributed stars. A simpler model is used when validation fails.");
 coverage.add(d.ctFull);coverage.addStretch();coverage.add(d.ctVariable);coverage.add(d.ctKModel,100);
 group.sizer.add(coverage);group.sizer.add(d.ctNote);
 d.ctGo=makeButton(h,tr("Estimer et préparer l’aperçu","Estimate and prepare preview"),()=>ctRunGuided(d));
 d.ctGo.setScaledFixedHeight(28);h.sizer.add(d.ctGo);
 var p=d.continuumPreviewTools;d.ctDual=ctCheckBox(p,tr("Double","Dual"),P.ct.dual,v=>{if(!d.updating){P.ct.dual=v;d.updateContinuumActions();d.schedulePreview();}});
 p.sizer.add(d.ctDual);
 d.ctPair=makeCombo(p,ctComparisons(),P.ct.pair,i=>{if(!d.updating){P.ct.pair=ctRedOnly(P.continuumView)&&i>=5?i+1:i;d.schedulePreview();}});p.sizer.add(d.ctPair);
 d.ctPair.toolTip=tr("La comparaison seule ne modifie pas les réglages de sortie. L’histogramme représente la source et le résultat sélectionnés.","Comparison does not change the output recipe. The histogram shows the selected input and output.");
 d.ctShared=ctCheckBox(p,tr("STF commune","Shared STF"),P.ct.shared,v=>{if(!d.updating){P.ct.shared=v;d.updateContinuumActions();d.schedulePreview();}});p.sizer.add(d.ctShared);
 var strip=ctRow(),a=d.previewBox,b=d.ctSecond=new PreviewBox(d);
 a.setScaledMinSize(235,185);b.setScaledMinSize(235,185);right.add(d.regionBar);strip.add(a,100);strip.add(b,100);right.add(strip,100);
 d.ctDisplaySlot=new VerticalSizer;right.add(d.ctDisplaySlot);
 for(let [box,other] of [[a,b],[b,a]]){
    function sync(){
       if(d.ctSyncing||P.operation!=1||!P.ct.dual||!other.bitmap||!box.bitmap)return;
       d.ctSyncing=true;
       try{
         other.fit=box.fit;other.zoom=box.zoom;other.updateRange();
         other.horizontalScrollPosition=box.horizontalScrollPosition;other.verticalScrollPosition=box.verticalScrollPosition;
         other.viewport.update();
       }finally{d.ctSyncing=false;}
    }
    for(let ev of ["onMouseWheel","onMouseMove"]){
       let fn=box.viewport[ev];box.viewport[ev]=function(...args){fn.apply(this,args);if(ev=="onMouseWheel"||box.dragging)sync();};
    }
    for(let ev of ["onHorizontalScrollPosUpdated","onVerticalScrollPosUpdated"]){
       box[ev]=function(){this.viewport.update();sync();};
    }
 }
 d.fitButton.onClick=()=>{a.zoomFit();if(b.visible)b.zoomFit();};
 d.oneButton.onClick=()=>{a.zoomOne();if(b.visible)b.zoomOne();};
 var target=d.ctRight=new NumericControl(d);
 suiteTip(target,tr("En affichage double avec deux STF indépendantes, modifier la luminosité de droite sans changer le dosage du continuum.",
      "In dual view with separate STFs, adjust the right pane brightness without changing continuum subtraction."));
 target.label.text=tr("Médiane STF droite","Right STF median");target.setReal(true);target.setRange(.05,.5);target.setPrecision(2);target.enableFixedPrecision(true);
 target.slider.setRange(5,50);target.slider.stepSize=1;target.sliderValueToControl=t=>t/100;target.controlValueToSlider=v=>Math.round(100*v);
 target.onValueUpdated=v=>{if(!d.updating){P.ct.rightTarget=stfTargetValue(v);d.schedulePreview();}};right.add(target);
 right.add(d.continuumGroup);
 var comp=d.ctComp=new Control(d.continuumGroup);comp.sizer=ctRow();d.ctWeights=[];
 for(let i of [1,2]){
    let c=new NumericControl(comp);c.label.text=rgbLabel(i)+" %";c.setReal(true);c.setRange(0,100);c.setPrecision(1);c.enableFixedPrecision(true);
    c.slider.setRange(0,1000);c.slider.stepSize=1;c.sliderValueToControl=v=>v/10;c.controlValueToSlider=continuumTick;
    c.onValueUpdated=v=>{
       if(d.updating||d.busy||P.continuumView!=2)return;
       var s=P.continuum[2];
       if(s.reference!=3&&s.reference!=5)return;
       var ids=CONTINUUM_REFS[s.reference].filter(j=>j!=i);
       if(!ids.length)return;
       var w=ctWeights(s.reference,s.w),rest=1-w[i];w[i]=Math.round(10*v)/1000;
       for(let j of ids)w[j]=(1-w[i])*(rest>1e-8?w[j]/rest:1/ids.length);
       s.w=w;s.reference=5;
       d.updateContinuumActions();d.schedulePreview();
    };comp.sizer.add(c,100);d.ctWeights[i]=c;
    suiteTip(c,tr("Part de ce canal dans la référence OIII. Le second canal complète à 100 %. Le coefficient k règle ensuite la quantité totale à retirer.",
       "This channel’s share of the OIII reference. The other channel makes up the rest to 100%. The coefficient k then sets the total amount subtracted."));
 }
 let optimise=makeButton(comp,tr("Optimiser","Optimise"),()=>d.ctEstimate([P.continuumView],2));comp.sizer.add(optimise);
 suiteTip(optimise,tr("Mesurer les étoiles sur OIII, V et B pour choisir les deux proportions et estimer k. Le résultat reste modifiable.",
    "Measure stars on OIII, G and B to set their proportions and estimate k. You can adjust the result."));
 var equal=makeButton(comp,tr("Poids égaux","Equal weights"),()=>{var s=P.continuum[P.continuumView];s.w=null;d.updateContinuumActions();d.schedulePreview();});comp.sizer.add(equal);
 suiteTip(equal,tr("Redonner le même poids au vert et au bleu. Vérifier ensuite le dosage k avec la nouvelle référence.",
    "Give green and blue equal weights. Review k with the new reference afterwards."));
 d.continuumGroup.sizer.add(comp);
}
function ctSync(d){
 var t=P.ct,l=P.continuumView,s=P.continuum[l],enabled=!!findView(P.ids[l])&&s.selected,active=P.operation==1;
 d.ctLineGroup.visible=d.ctStarGroup.visible=active;d.ctEstGroup.visible=active;d.ctSecond.visible=active&&t.dual;
 d.ctRight.visible=active&&t.dual&&!t.shared;
 if(!active)return;
 d.ctGenButton.visible=!P.continuumStarless;
 d.ctGenButton.enabled=d.ctUseButton.enabled=P.ids.concat(P.rgbIds).some(id=>ctMono(findView(id)));
 d.ctUseButton.text=P.continuumStarless?tr("Associer les originaux…","Pair originals…"):tr("Utiliser des starless existantes…","Use existing starless…");
 d.ctMode.currentItem=ctMode();d.ctMode.enabled=!P.continuumStarless;
 d.ctFull.checked=t.fullField;d.ctVariable.checked=t.variable;
 d.ctKModel.enabled=t.variable;d.ctKModel.currentItem=t.kModel;
 d.ctMethod.currentItem=t.method;d.ctDual.checked=t.dual;d.ctPair.visible=d.ctShared.visible=t.dual;
 if(ctRedOnly(l)&&t.pair==5)t.pair=4;
 if(d.ctPair.redLocked!==ctRedOnly(l)){
    d.ctPair.redLocked=ctRedOnly(l);d.ctPair.clear();
    ctComparisons().forEach((label,i)=>{if(!ctRedOnly(l)||i!=5)d.ctPair.addItem(label);});
 }
 d.ctPair.currentItem=ctRedOnly(l)&&t.pair>=6?t.pair-1:t.pair;d.ctShared.checked=t.shared;d.ctRight.setValue(t.rightTarget);
 d.continuumDisplay.visible=!t.dual;
 d.ctComp.visible=!ctRedOnly(l)&&s.reference>=3;d.ctComp.enabled=enabled;
 var w=ctLineWeights(l,s);
 d.ctWeights.forEach((c,i)=>{c.enabled=enabled&&CONTINUUM_REFS[s.reference].includes(i);c.setValue(w[i]*100);});
 var rep=d.ctReports[l];
 d.ctNote.toolTip=rep?rep.warnings.join("\n"):"";
 d.ctNote.text=s.needRed?SOURCE_NAMES[l]+tr(" · ancien composite écarté. Réestimer k sur R."," · previous composite discarded. Estimate k on R again."):rep?SOURCE_NAMES[l]+" · "+ctMethods()[rep.best.m]+" · "+(rep.best.k*100).toFixed(2)+" % · "+rep.best.kept+tr(" étoiles"," stars")+"\n"+
    (rep.key!=ctSignature(l)?tr("Paramètres modifiés · réestimer k","Settings changed · re-estimate k"):rep.divergent?tr("Méthodes divergentes · voir le bilan","Methods disagree · check results"):s.percent!=continuumTick(100*rep.best.k)/10?tr("Dosage manuel","Manual amount"):rep.reliable?tr("Mesure stable","Stable measurement"):tr("À contrôler · voir le bilan","Check results")):
    tr("Mesurer k sur les originaux avec étoiles. Le dosage reste modifiable.","Measure k on originals with stars. The amount stays editable.");
 if(!enabled)d.ctNote.text=tr("Cocher une raie et sélectionner sa référence.","Check a line and select its reference.");
 else if(d.ctError[l])d.ctNote.text=SOURCE_NAMES[l]+" · "+d.ctError[l];
 else if(!rep&&d.ctManual[l]===ctSignature(l))d.ctNote.text=SOURCE_NAMES[l]+" · "+tr("Dosage manuel","Manual amount")+" · "+ctPct(s.percent);
 else if(!rep&&P.continuumStarless&&!findView(ctId(l,false)))d.ctNote.text=tr("Associer les originaux avec étoiles pour mesurer k ou régler k manuellement.","Pair originals with stars for estimation or set k manually.");
 if(t.variable&&enabled&&!d.ctError[l]){
    let m=ctSpatialState(d,l);
    d.ctNote.toolTip=d.ctNote.text;
    d.ctNote.text=SOURCE_NAMES[l]+" · "+(m.reason=="stale"?tr("Cliquer sur « Tout estimer »","Click Estimate all"):
       m.reason?tr("k uniforme · ","Uniform k · ")+ctSpatialReason(m.reason):
       ctSpatialLabel(ctScaleSurface(m,s.percent))+"\n"+(m.fallback?
          tr("Degré 2 écarté · ","Degree 2 rejected · ")+ctSpatialReason(m.fallback):
          tr("Écart médian sur les étoiles −","Median stellar error −")+ctPct(100*m.improvement)));
 }
 ctRefreshGuide(d);
}
// The maps describe the signed residual BEFORE any floor or shadow correction.
// White = negative, grey = unusually low positive residual with excess removal.
function ctMapLimits(p){
   if(p.mapLimits)return p.mapLimits;
   let a=p.reduced[0],sam=[],diff=[],lo=p.corrected;
   let stride=Math.max(1,Math.floor(a.length/32000));
   let grid=p.reduced.map(data=>{
      let samples=[];for(let i=0;i<a.length;i+=stride)samples.push(data[i]);
      return samples;
   });
   let raw=p.math.percent?subtractContinuum(grid,p.math,ctReducedGrid(p,stride)):grid[0];
   for(let j=0;j<raw.length;j++){sam.push(raw[j]);diff.push(grid[0][j]-raw[j]);}
   let q=sampledPercentiles(sam,[.1,.5]),k=sampledPercentiles(diff,[.5,.9]);
   return p.mapLimits={floor:q[1]-2.34*(q[1]-q[0]),excess:k[0]+2.34*(k[1]-k[0]),
      low:sampledPercentiles(lo,[.001,.01])};
}
function ctDiagnostic(i,p,block){
   let map=new Float32Array(block.corrected.length);
   if(i==11){
      if(p.background.mode==CONTINUUM_PROTECT&&block.limited)
         for(let j=0;j<map.length;j++)map[j]=block.limited[j]?1:0;
      return map;
   }
   let m=ctMapLimits(p);
   if(i==10){
      let raw=block.raw||(p.math.percent?subtractContinuum(block.reduced,p.math,ctReducedGrid(p)):block.reduced[0]);
      for(let j=0;j<map.length;j++){
         let loss=block.reduced[0][j]-raw[j];
         map[j]=raw[j]<0?1:raw[j]<m.floor&&loss>Math.max(0,m.excess) ? .55 : 0;
      }
   }else{
      for(let j=0;j<map.length;j++){
         let v=block.corrected[j];
         map[j]=v<0?1:block.limited&&block.limited[j] ? .8 : v<=m.low[0] ? .55 : v<=m.low[1] ? .28 : 0;
      }
   }
   return map;
}
function ctNative(p,a,n){
   let pair=p.math,read=(plane,kernel)=>{
      let buf=new Float64Array(n);readContinuumSamples(plane.image,plane.channel,a,buf,kernel);return buf;
   };
   let reduced=pair.planes.map((plane,i)=>read(plane,p.match?p.match.kernels[i]:null));
   let original=p.match?read(pair.planes[0],null):reduced[0];
   let raw=pair.percent?subtractContinuum(reduced,pair,a):original;
   let localK=ctLocalK(pair,a);
   let corrected=new Float64Array(n),limited=new Uint8Array(n);
   for(let j=0;j<n;j++){
      corrected[j]=adjustedContinuumValue(raw[j],p.background,reduced[0][j],localK,j);
      if(corrected[j]!=raw[j]&&p.background.mode!=CONTINUUM_FOOT)limited[j]=1;
   }
   return {original:original,reduced:reduced,raw:raw,corrected:corrected,limited:limited};
}
function ctRegion(d,p,indexes,displays,alts){
   let pair=p.math,l=p.line;
   d.region.offer("C"+JSON.stringify([P.ids,P.rgbIds]),pair.width,pair.height,p.step,(a,n)=>{
      let active=alts.starless||p,buffer=ctNative(active,a,n);
      function plane(i){
         if(i==0)return buffer.corrected;
         if(i==6||i==2&&alts.starless)return buffer.original;
         if(i==1||i==2){
            let v=ctPlane(l,i==2),out=new Float64Array(n);
            v.image.getSamples(out,a,v.channel);return out;
         }
         if(i==3)return ctComposite(buffer.reduced,pair);
         if(i==4)return Float64Array.from(buffer.corrected,(v,j)=>buffer.reduced[0][j]-v);
         if(i==5||i>=10)return ctDiagnostic(i,p,buffer);
         return ctNative(alts[i],a,n).corrected;
      }
      let images=indexes.map((i,j)=>renderMonoBitmap(a.width,a.height,plane(i),displays[j].stf,displays[j].transform));
      return {images:images,blink:indexes.length>1?null:shared=>{
         let first=p.source.display,second=shared?first:continuumDisplayData(p.corrected,p.correctedMin,p.correctedMax);
         let frame=(buf,disp)=>renderMonoBitmap(a.width,a.height,buf,monoDisplaySTF(disp.values,disp,P.continuumOpenShadows),disp.transform);
         return [frame(buffer.original,first),frame(buffer.corrected,second)];
      }};
   });
}
function ctDoseHint(d,row,i,valid){
   let label=row.measured,s=P.continuum[i],flag="",extra="";
   if(valid){
      let rep=d.ctReports[i],k=rep.best.k,spread=rep.best.spread;
      let delta=s.percent/100-k;
      let over=delta>Math.max(2*spread,.1*k,.0005);
      let check=over||!rep.reliable||Math.abs(delta)>Math.max(2*spread,.1*k,.0005);
      let p=d.lastContinuum;
      let risk=p&&p.line==i&&!d.previewDirty&&p.key&&p.math.percent==s.percent;
      let pct=risk?100*p.rawNegative/p.corrected.length:0;
      let limited=risk&&p.background.mode==CONTINUUM_PROTECT?p.background.limitedPercent:0;
      check=check||pct>=1||limited>=10;
      let relative=k>0?100*delta/k:0;
      let rounded=Math.round(relative*10)/10;
      let short=(rounded>0?"+":"")+ctPct(rounded);
      label.text=ctPct(ctEstimatedPercent(d,i))+"   "+short;
      if(P.ct.variable){
         let model=ctSpatialState(d,i);
         if(model.reason!="stale")
            label.text=ctPct(ctEstimatedPercent(d,i))+" · "+ctModelName(model.degree)+(s.percent!=ctEstimatedPercent(d,i)?" *":"");
      }
      extra=tr("Écart relatif à k ","Relative deviation from k ")+short+" · "+
         tr("dispersion de k ","k scatter ")+(100*spread).toFixed(2)+" pt";
      if(risk)extra+=tr(" · négatifs bruts "," · raw negatives ")+pct.toFixed(2)+" %"+
         tr(" · protection "," · protection ")+limited.toFixed(2)+" %";
      extra+="\n"+(check?tr("À vérifier avec les cartes de surcorrection et de protection.","Inspect the oversubtraction and protection maps."):
         tr("Dosage proche de l’estimation.","Amount near the estimate."));
      if(P.ct.variable){
         let m=ctSpatialState(d,i);
         extra+="\n"+(m.reason?ctSpatialReason(m.reason):ctSpatialLabel(ctScaleSurface(m,s.percent)));
      }
      flag=over?"#fbe1df;color:#99221d":check?"#ffedca;color:#874200":"#d8f3e8;color:#07563f";
   }
   if(flag!==label.doseFlag){label.styleSheet=flag?"QLabel {background-color:"+flag+";border-radius:3px;}":"";label.doseFlag=flag;}
   if(extra)label.toolTip=extra;
}


function ctDisplay(d,pair,preview){
 var t=P.ct,l=pair.line,labels=ctViews(),dual=t.dual&&pair.enabled;
 let extra=labels.splice(6),alts={},displays=[],sel=d.continuumDisplay.currentItem;
 var indexes=dual?[[6,0],[2,0],[3,4],[1,2],[7,8],[7,9],[0,5],[0,10],[0,11]][t.pair]:[pair.enabled?(sel>=6?sel+4:sel):6];
 labels.push(tr("Source","Source"),...ctMethods().slice(0,3),...extra);
 function isMap(i){return i==5||i==10||i==11;}
 function plane(i){
    if(i==6)return preview.source.data;
    if(i==0)return preview.corrected;
    if(i==1||i==2){
       var a=ctPlane(l,i==2),key=JSON.stringify([a.id,a.channel,a.view.historyIndex,preview.step,0]);
       if(!d.continuumCache[key]){
          var e={};e.data=blockAverageView(a.view,a.channel,preview.step,preview.ww,preview.wh,e,null);d.continuumCache[key]=e;
       }
       return d.continuumCache[key].data;
    }
    if(i==3){
       if(!pair.percent)throw Error(tr("Régler k pour voir le continuum.","Set k to see the continuum."));
       return ctComposite(preview.reduced,pair);
    }
    if(i==4)return Float64Array.from(preview.corrected,(v,j)=>preview.reduced[0][j]-v);
    if(isMap(i))return ctDiagnostic(i,preview,preview);
    var rep=d.ctReports[l],option=rep&&rep.options.find(a=>a.m==i-7);
    if(!option||rep.key!=ctSignature(l))throw Error(tr("Réestimer cette raie en mode Automatique pour comparer ces méthodes.","Estimate this line in Automatic mode to compare these methods."));
    var alt=continuumPair(l,Object.assign({},P.continuum[l],{percent:continuumTick(100*option.k)/10,reference:option.ref,w:option.w}));
    try{alts[i]=continuumPreview(d,alt,option);return alts[i].corrected;}finally{d.lastContinuum=preview;}
 }
 var data;
 if(dual&&t.pair==1&&pair.mode!=1){
    var slPair=continuumPair(l,null,1);
    try{var slPreview=continuumPreview(d,slPair);alts.starless=slPreview;data=[slPreview.source.data,slPreview.corrected];}
    finally{d.lastContinuum=preview;}
 }else data=indexes.map(plane);
 function stretch(values,target){
    var lo=Infinity,hi=-Infinity;
    for(let v of values){if(v<lo)lo=v;if(v>hi)hi=v;}
    var o=continuumDisplayData(values,lo,hi),old=P.stfTargetMedian;
    try{P.stfTargetMedian=target;o.stf=monoDisplaySTF(o.values,o,P.continuumOpenShadows);}
    finally{P.stfTargetMedian=old;}
    return o;
 }
 var first=stretch(P.continuumFixedSTF?preview.source.data:data[0],P.stfTargetMedian);
 for(let i=0;i<data.length;i++){
    let disp=displays[i]=isMap(indexes[i])?{}:i==0||t.shared?first:stretch(P.continuumFixedSTF?preview.source.data:data[i],t.rightTarget);
    (i?d.ctSecond:d.previewBox).setBitmap(renderMonoBitmap(preview.ww,preview.wh,data[i],disp.stf,disp.transform));
 }
 if(!dual)d.ctSecond.setBitmap(null);
 else if(!d.previewBox.fit){
    d.ctSecond.fit=false;d.ctSecond.zoom=d.previewBox.zoom;d.ctSecond.updateRange();
    d.ctSecond.horizontalScrollPosition=d.previewBox.horizontalScrollPosition;d.ctSecond.verticalScrollPosition=d.previewBox.verticalScrollPosition;
 }
 if(d.region)ctRegion(d,preview,indexes,displays,alts);
 ctBlink(d,preview,dual,indexes.map(i=>labels[i]));
 d.statusLabel.text=SOURCE_NAMES[l]+" · "+indexes.map(i=>labels[i]).join("    |    ")+" · "+(pair.field?ctSpatialLabel(pair.field):"k = "+pair.percent.toFixed(1)+" %"+(pair.fallback?tr(" uniforme"," uniform"):""))+" · "+preview.ww+" × "+preview.wh+
    (indexes.includes(5)?tr(" · blanc = négatifs, gris = pixels limités ou bas 1 %"," · white = negative, grey = limited or lowest 1%"):"");
 if(indexes.includes(10))d.statusLabel.text+=tr(" · blanc = résidu négatif, gris = creux suspect avant protection"," · white = negative, grey = suspect dip before protection");
 if(indexes.includes(11))d.statusLabel.text+=preview.background.mode==CONTINUUM_PROTECT?
    tr(" · blanc = soustraction limitée"," · white = limited subtraction"):
    tr(" · protection des creux inactive"," · shadow protection off");
}

function continuumStarWidths(planes,field=null)
{
   var stars=field?field.sample(true,0,null):measureContinuumStars(planes,true);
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
   var key=JSON.stringify(pair.planes.map(function(plane){return [plane.view.id,plane.channel,plane.view.historyIndex];}));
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
   var names=[SOURCE_NAMES[pair.line]].concat(pair.ids.map(rgbLabel));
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
      var reference=ctComposite(sampled,pair);
      // Permit a shared background offset. Limit only the extra removal
      // above the broadband background so a uniform pedestal stays uniform.
      background.sky=sampledPercentiles(reference,[0.10])[0];
      background.baseline=background.sky*pair.percent/100;
      background.preserve=pair.preserve/100;
      return background;
   }
   if(pair.background>=4){background.bg=pair.bg;return background;}
   var corrected=subtractContinuum(sampled,pair,ctSpatialGrid(pair));
   if ( pair.background==CONTINUUM_MEDIAN && (correctedMin<0||pair.field) )
   {
      var nonnegative=corrected.filter(function(value){return value>=0;});
      if ( !nonnegative.length && correctedMin>=0 ) return background;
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

function adjustedContinuumValue(value,background,original,localK,index)
{
   if ( background.mode==CONTINUUM_PROTECT )
   {
      var base=original-(localK?background.sky*localK(index):background.baseline);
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
   if(background.mode>=4)return (background.mode==4?tr("Médiane ","Median "):tr("Fond P10 ","P10 sky "))+background.bg.toFixed(6);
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

function continuumPreview(dialog,pair,option=null)
{
   ctAttachSurface(pair,dialog,option);
   var step=Math.max(1,Math.ceil(Math.max(pair.width,pair.height)/PREVIEW_SIZES[P.previewSizeIndex]));
   var ww=Math.ceil(pair.width/step),wh=Math.ceil(pair.height/step);
   var match=measureContinuumPSF(pair,dialog);
   var key=JSON.stringify([pair.planes.map(function(plane){return [plane.view.id,plane.channel,plane.view.historyIndex];}),step,
                           pair.percent,pair.enabled,pair.background,pair.preserve,pair.w,pair.c,pair.mode,pair.field,pair.fallback,match?match.widths:null]);
   if ( dialog.lastContinuum && dialog.lastContinuum.key==key ) return dialog.lastContinuum;
   function preparedPlane(plane,kernel)
   {
      var k=JSON.stringify([plane.view.id,plane.channel,plane.view.historyIndex,step,kernel?kernel.sigma:0]);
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
   var sampled=pair.background||pair.c?pair.planes.map(function(plane,index){
      var entry=reduced[index];
      if(!entry.sample)entry.sample=continuumSamplePlane(plane,match?match.kernels[index]:null);
      return entry.sample;
   }):null;
   ctPrepareMath(pair,sampled);
   var buffers=reduced.map(entry=>entry.data);
   var corrected=pair.percent>0?subtractContinuum(buffers,pair,{width:ww,step:step}):original;
   var risk=null;
   var originalMin=Infinity,originalMax=-Infinity,correctedMin=Infinity,correctedMax=-Infinity,negative=0;
   for ( var i=0; i<corrected.length; ++i )
   {
      originalMin=Math.min(originalMin,original[i]);originalMax=Math.max(originalMax,original[i]);
      correctedMin=Math.min(correctedMin,corrected[i]);correctedMax=Math.max(correctedMax,corrected[i]);
      if ( corrected[i]<0 ) ++negative;
   }
   let floorMinimum=correctedMin;
   if(pair.field&&pair.background==CONTINUUM_FOOT){
      floorMinimum=Infinity;
      for(let y=0;y<pair.height;y+=BLOCK_ROWS){
         let area=new Rect(0,y,pair.width,Math.min(pair.height,y+BLOCK_ROWS));
         let block=continuumBlock(pair,area,area.width*area.height,match);
         for(let j=0;j<block.corrected.length;j++)floorMinimum=Math.min(floorMinimum,block.corrected[j]);
         if(console.abortRequested)throw Error(tr("Calcul du pied interrompu.","Foot calculation interrupted."));
      }
   }
   var background=continuumBackground(pair,sampled,reduced[0].minimum,floorMinimum);
   var rawNegative=negative;
   if ( background.addition>0 || background.replacement!==null || pair.background==CONTINUUM_PROTECT )
   {
      correctedMin=Infinity;correctedMax=-Infinity;negative=0;
      let localK=ctLocalK(pair,{width:ww,step:step});
      var limited=0;risk=new Uint8Array(corrected.length);
      for ( var i=0; i<corrected.length; ++i )
      {
         var value=adjustedContinuumValue(corrected[i],background,reduced[0].data[i],localK,i);
         if ( value!==corrected[i] ){++limited;if(pair.background!=CONTINUUM_FOOT)risk[i]=1;}
         corrected[i]=value;
         correctedMin=Math.min(correctedMin,value);correctedMax=Math.max(correctedMax,value);
         if ( value<0 ) ++negative;
      }
      background.limitedPercent=100*limited/corrected.length;
   }
   if ( !source.display ) source.display=continuumDisplayData(original,originalMin,originalMax);
   dialog.lastContinuum={math:pair,reduced:buffers,limited:risk,key:key,line:pair.line,ww:ww,wh:wh,step:step,source:source,corrected:corrected,enabled:pair.enabled,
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
   return {original:planes[0],corrected:subtractContinuum(planes,pair,rect),localK:ctLocalK(pair,rect)};
}

function renderContinuumLayers(dialog,lines,prepareOnly=false)
{
   if ( lines.length==0 )
      throw new Error(tr("Cocher une couche attribuée à créer.","Check an assigned layer to create."));
   if ( lines.some(function(line){return !P.continuum[line].selected;}) )
      throw new Error(tr("Activer la soustraction sur les couches à créer.","Enable subtraction for the layers to create."));
   if(lines.includes(2)&&P.continuum[2].needGB)throw Error(tr("Réestimer k pour OIII sur V+B ou régler le dosage.","Re-estimate OIII k with G+B or set the amount."));
   for(let i of lines)if(ctRedOnly(i)&&P.continuum[i].needRed)throw Error(SOURCE_NAMES[i]+tr(" · réestimer k avec R ou régler le dosage manuellement."," · estimate k with R or adjust it manually."));
   var pairs=lines.map(line=>ctAttachSurface(continuumPair(line),dialog,null,true)), results=[], windows=[];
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
         var grid=(pair.background||pair.c)?pair.planes.map(samplePlane):null;
         ctPrepareMath(pair,grid);
         var background=protect?continuumBackground(pair,grid):null;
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
                  value=adjustedContinuumValue(value,background,block.original[i],block.localK,i);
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
            var sampled=grid;
            background=continuumBackground(pair,sampled,originalMinimum,minimum);
         }
         if ( background.replacement!==null )
         {
            minimum=Math.min(nonnegativeMinimum,background.replacement);
            maximum=Math.max(maximum,background.replacement);
         }
         minimum+=background.addition;maximum+=background.addition;
         var transform=continuumExportTransform(minimum,maximum,background);
         // RGB + NB shares the same first pass. Return the calibrated recipe
         // and read its pixels by strips instead of materialising a new window.
         if(prepareOnly){
            results.push({pair:pair,match:match,background:background,transform:transform});
            continue;
         }
         var id=validId(name+"_CS"+(pair.mode==1?"_starless":pair.mode==2?"_NBstars":"")), window=new ImageWindow(width,height,1,32,true,false,id);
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
                  var value=Math.fround((adjustedContinuumValue(values[i],background,block.original[i],block.localK,i)+transform.addition)*transform.scale);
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
         var origin=pair.planes[0].view.window;
         window.keywords=origin.keywords;
         if(origin.hasAstrometricSolution)window.copyAstrometricSolution(origin);
         transferMonoSTF(view,monoDisplaySTF(display,{},P.continuumOpenShadows));
         suiteRecipe(view,"Continuum",{line:name,ids:pair.planes.map(p=>p.id),k:pair.percent/100,weights:pair.w,
            spatialMode:P.ct.variable?["auto","affine","quadratic"][P.ct.kModel]:"uniform",
            spatialK:pair.field?{model:pair.field.degree==2?"quadratic":"affine",
               coordinates:"x=(col+0.5)/W-0.5, y=(row+0.5)/H-0.5",
               formula:pair.field.degree==2?"clamp(center+dx*x+dy*y+xx*x*x+xy*x*y+yy*y*y,0,1)":"clamp(center+dx*x+dy*y,0,1)",
               coefficients:pair.field}:null,
            uniformReason:pair.fallback,
            channels:pair.ids.map(i=>["R","G","B"][i]),c:pair.c,mode:pair.mode,background:background,
            selectedMethod:ctEstimateValid(dialog,pair.line)?ctMethods()[dialog.ctReports[pair.line].best.m]:null,
            kSearch:ctEstimateValid(dialog,pair.line)?(dialog.ctReports[pair.line].field?"full":"quick"):null,
            starMatching:pair.matchStars,transform:transform});
         var detail=id+format(tr(" — dosage %.1f %% | brut sous 0 : %.2f %% | normalisation : ajout %.8f, facteur %.8f",
                                  " — amount %.1f%% | raw below zero: %.2f%% | normalization: addition %.8f, scale %.8f"),
                              pair.percent,100*negative/(width*height),transform.addition,transform.scale);
         detail+=" | "+pair.ids.map((v,i)=>rgbLabel(v)+" "+(pair.w[i]*100).toFixed(2)+" %").join(" + ")+" | c = "+pair.c.toFixed(3);
         if(pair.field)detail+=" | "+ctSpatialLabel(pair.field);
         if(pair.fallback)detail+=tr(" | k uniforme · "," | Uniform k · ")+ctSpatialReason(pair.fallback);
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
   if(prepareOnly)return results;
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
   suiteRecipe(view,"Luminance",{ids:P.ids,combination:combination,weights:weights,bands:bands,
      power:P.powerExponent,normalise:P.normalizeWeights,sourceMode:P.sourceMode,foot:correction,
      transform:transform,stf:outputSTF});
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

function sourceAssignmentProblem( view, index, ids, manual=false )
{
   if ( view == null || view.isNull ) return "";
   var image = view.image;
   if ( image.isComplex ) return tr("Les images complexes ne sont pas prises en charge.","Complex images are not supported.");
   if ( !supportedSourceImage(image) )
      return SOURCE_NAMES[index]+tr(" nécessite une couche mono ou une image SHO couleur."," requires a mono layer or a color SHO image.");
   if ( P.operation==1 || manual ) return "";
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


// OSC dual-band extraction, SHORGB-AIP 1.7 (2026-12-15).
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
   return [0,1,2,3].map(mode=>{
      var prefs=saved&&saved[mode]||{};
      return {shared:prefs.shared===true,commonTarget:target(prefs.commonTarget),
         targets:[0,1].map(side=>target(prefs.targets&&prefs.targets[side]))};
   });
}
function oscLoad(project){
   var raw={};
   try{
      var icon=(Parameters.isGlobalTarget||Parameters.isViewTarget)&&Parameters.has(oscKey);
      raw=project||JSON.parse((icon?Parameters.getString(oscKey):suiteRead("osc"))||"{}")||{};
   }catch(e){}
   function index(x,n){return Number.isInteger(x)&&x>=0&&x<n?x:0;}
   oscP={ids:[0,1].map(i=>typeof (raw.ids||[])[i]=="string"?raw.ids[i]:""),
      // Integer tenths of one percentage point assigned to the SII + OIII filter.
      balanceMetric:raw.balanceMetric===1?1:0,
      filterBalance:clamp(Math.round(safeNumber(raw.filterBalance,500)),0,1000),
      sensor:index(raw.sensor,oscSensors.length),line:index(raw.line,4),
      starlessIds:[0,1].map(i=>typeof (raw.starlessIds||[])[i]=="string"?raw.starlessIds[i]:""),
      starRemoval:oscStarSettings(raw.starRemoval),
      exportStarless:raw.exportStarless===true,
      previewSTF:readOscPreviewSTF(raw.previewSTF),oxygen:oxygenSettings(raw.oxygen),
      inspectStarless:raw.inspectStarless===true,comparison:index(raw.comparison,2),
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
// A registered starless copy may have lost its WCS during star removal.
function oscAstrometricView(item){
   if(item.view.window.hasAstrometricSolution||!item.calibrationView)return item.view;
   return item.calibrationView;
}
// Endpoints bypass matching, geometry comparisons and calibration of the
// excluded filter. A single loaded filter always has 100% weight.
function oscOxygenSlot(items){
   if(!items[0])return 1;
   if(!items[1])return 0;
   return oscP.filterBalance==0?0:oscP.filterBalance==1000?1:-1;
}
function oscOxygenActive(items){
   var slot=oscOxygenSlot(items);
   return slot<0?items:items.map((it,i)=>i==slot?it:null);
}
function oscRatioLabel(){
   var os=oscP.filterBalance;
   return "Ha + OIII "+((1000-os)/10).toFixed(1)+" %  ·  SII + OIII "+(os/10).toFixed(1)+" %";
}
function oscFilterMapping(a,b,mode){
   oscCheckGeometry(oscAstrometricView(a.item),oscAstrometricView(b.item),tr("Aligner les images pour combiner les OIII ou choisir deux sorties séparées.","Register the images to combine OIII or choose separate outputs."));
   var ratio=1,shift=0;
   if(mode==0){
      var x=a.stats.high-a.stats.mid,y=b.stats.high-b.stats.mid;
      if(!(x>1e-9&&y>1e-9&&x/y<20&&y/x<20))throw Error(tr("Échelles OIII incompatibles. Choisir la moyenne simple ou les deux OIII.","Incompatible OIII scales. Choose simple average or separate outputs."));
      ratio=x/y;shift=a.stats.mid-ratio*b.stats.mid;
   }
   return {ratio:ratio,shift:shift};
}
function oscCombine(a,b,mode){
   var map=oscFilterMapping(a,b,mode),ratio=map.ratio,shift=map.shift;
   // The entire adjusted signal (including its pedestal) gets the OS weight.
   var os=oscP.filterBalance/1000;
   return [(1000-oscP.filterBalance)/1000,ratio*os,shift*os];
}
// Final oxygen mixer. First combine the filters per component. Never feed an
// already dosed layer back into this mix. Raw arrays remain immutable.
function oxygenSettings(raw){
   var p=raw||{};
   function weights(key,max){
      return [100,100,0].map((v,i)=>Math.round(10*clamp(safeNumber((p[key]||[])[i],v),0,max))/10);
   }
   return {enabled:p.enabled===true,mode:[1,2].includes(p.mode)?p.mode:0,channel:[1,2].includes(p.channel)?p.channel:0,
      match:p.match===true,reference:[1,2].includes(p.reference)?p.reference:0,
      weights:weights("weights",300),opacity:weights("opacity",100)};
}
function oxygenChannels(){return [tr("Vert","Green"),tr("Bleu","Blue"),tr("Moyenne (V+B)/2","Mean (G+B)/2")];}
function oxygenNames(){return ["OIII QE","OIII Gaia",oscP.oxygen.channel==2?tr("(V+B)/2","(G+B)/2"):oxygenChannels()[oscP.oxygen.channel]];}
function oxygenAverage(g,b){
   var a=new Float64Array(g.length);
   for(var k=0;k<a.length;k++)a[k]=(g[k]+b[k])*.5;
   return a;
}
function oxygenChannelPlane(item,channel){
   if(channel<2)return item.channels[channel];
   if(!item.greenBlue){
      var a=oxygenAverage(item.channels[0].data,item.channels[1].data);
      item.greenBlue={data:a,stats:oscSummary(a)};
   }
   return item.greenBlue;
}
function oxygenModes(){return [tr("Moyenne","Mean"),tr("Éclaircir","Lighten"),tr("Écran (Screen)","Screen")];}
function oxygenRaw(){var p=oscP.oxygen;return p.mode==2?p.opacity:p.weights;}
function oxygenHasGaia(items){
   return items.some(Boolean)&&oscOxygenActive(items).every(a=>!a||!!a.results[1][1]);
}
function oxygenWeights(items,requireBoth=false){
   var weights=oxygenRaw().slice();
   var gaia=requireBoth?items.every(a=>a&&a.results[1][1]):oxygenHasGaia(items);
   if(!gaia)weights[1]=0;
   var sum=oscTotal(weights);
   if(!(sum>0))throw Error(tr("Augmenter au moins un coefficient disponible.","Increase at least one available coefficient."));
   return weights.map(w=>w/(oscP.oxygen.mode==0?sum:100));
}
function oxygenSummary(items){
   var names=oxygenNames(),w=oxygenWeights(items);
   return oxygenModes()[oscP.oxygen.mode]+" · "+w.map((v,i)=>v>0?names[i].replace("OIII ","")+" "+(100*v).toFixed(1)+" %":"").filter(Boolean).join(" + ");
}
function oxygenInputs(items){
   var inputs=oscOxygenActive(items).filter(Boolean);
   if(!inputs.length)throw Error(tr("Préparer les images OSC.","Prepare the OSC inputs."));
   if(inputs.length==2)oscCheckGeometry(oscAstrometricView(inputs[0]),oscAstrometricView(inputs[1]),
      tr("Le mixage OIII exige deux filtres alignés de mêmes dimensions.","The OIII mix requires registered filters of equal size."));
   return inputs;
}
function oxygenComponent(inputs,i,channel,match){
   var entries=inputs.map(item=>{
      if(i<2)return item.results[1][i];
      var plane=oxygenChannelPlane(item,channel);
      return {data:plane.data,stats:plane.stats,item:item};
   });
   if(entries.some(x=>!x))throw Error(tr("Gaia indisponible sur un filtre.","Gaia unavailable for one filter."));
   if(entries.length==1)return {data:entries[0].data,stats:entries[0].stats,coeff:null};
   var coeff=oscCombine(entries[0],entries[1],match?0:1);
   var data=oscMerge(new Float64Array(entries[0].data),entries[1].data,coeff);
   return {data:data,stats:oscSummary(data),coeff:coeff};
}
function oxygenPlan(items,cache){
   var inputs=oxygenInputs(items),p=oscP.oxygen,weights=oxygenWeights(items);
   function component(i){
      var key=i+"/"+(i==2?p.channel:0)+"/"+p.match;
      if(!cache[key])cache[key]=oxygenComponent(inputs,i,p.channel,p.match);
      return cache[key];
   }
   var parts=weights.map((w,i)=>w>0?component(i):null);
   var id=inputs.length==2?"OIII_combine":oscNames[2*inputs[0].slot+1];
   var mix={inputs:inputs,channel:p.channel,mode:p.mode,weights:weights,parts:parts,
            label:oxygenSummary(items)+(inputs.length==2?" · "+oscRatioLabel():""),reference:component};
   var reduced=parts.map(part=>part&&part.data);
   var range=p.mode==2?oxygenRange(reduced,[0,1]):[0,1];
   mix.screen=normalizationForExport(range[0],range[1]);
   var data=oxygenBlend(mix,reduced);
   return {id:id+"_Mix_"+["Mean","Lighten","Screen"][p.mode],source:{item:inputs[0],data:data},oxygen:mix};
}
function oxygenRange(planes,range){
   for(var a of planes)if(a)for(var j=0;j<a.length;++j){
      range[0]=Math.min(range[0],a[j]);range[1]=Math.max(range[1],a[j]);
   }
   return range;
}
function oxygenBlend(mix,planes){
   var out=new Float64Array(planes.find(Boolean).length);
   if(mix.mode==1)out.fill(-Infinity);
   if(mix.mode==2)out.fill(1);
   for(var k=0;k<3;++k)if(mix.weights[k]>0)
      combineInto(out,planes[k],mix.weights[k],mix.mode,mix.screen.addition,mix.screen.scale);
   if(mix.mode==2)for(var j=0;j<out.length;j++)out[j]=1-out[j];
   return out;
}
// Read each needed plane once per block, even with both methods enabled.
function oxygenPlanes(mix,rect,n){
   var parts=[null,null,null];
   for(var item of mix.inputs){
      var rgb=[];
      for(var c=0;c<3;c++)if(mix.parts[0]||mix.parts[1]||(mix.channel==2?c>0:c==mix.channel+1)){
         rgb[c]=new Float64Array(n);item.view.image.getSamples(rgb[c],rect,c);
      }
      for(var i=0;i<3;i++)if(mix.parts[i]){
         var a=i<2?oscPixels(rgb,item.sky,item.models[i],1):mix.channel==2?oxygenAverage(rgb[1],rgb[2]):rgb[1+mix.channel];
         parts[i]=parts[i]?oscMerge(parts[i],a,mix.parts[i].coeff):a;
      }
   }
   return parts;
}
// Sample the output inputs at native resolution. Do not feed the current
// balance into this measurement, even when one slider endpoint is selected.
function oscBalanceRecipe(items){
   var p=oscP.oxygen;
   var weights=oxygenWeights(items,true);
   var maps=weights.map((w,i)=>{
      if(!w)return null;
      var pair=items.map(it=>i<2?it.results[1][i]:{item:it,stats:oxygenChannelPlane(it,p.channel).stats});
      return oscFilterMapping(pair[0],pair[1],p.match?0:1);
   });
   var mix={mode:p.mode,weights:weights,channel:p.channel,parts:maps,screen:{addition:0,scale:1}};
   return {screen:p.mode==2,read:(slot,r,n)=>{
      mix.inputs=[items[slot]];
      var planes=oxygenPlanes(mix,r,n);
      if(slot)for(var i=0;i<3;i++)if(planes[i])oscApplyMapping(planes[i],maps[i]);
      return planes;
   },combine:(planes,scale)=>{
      mix.screen=scale;
      return oxygenBlend(mix,planes);
   }};
}
function oscApplyMapping(a,map){
   if(map.ratio!=1||map.shift!=0)
      for(var i=0;i<a.length;i++)a[i]=a[i]*map.ratio+map.shift;
}
// Second differences cancel constants and linear gradients. For independent
// noise, MAD of the [1,-2,1] response is 0.67448975 * sqrt(6) * sigma.
function oscPatchSigma(a,side){
   var d=[];
   for(var y=1;y<side-1;y++)for(var x=1;x<side-1;x++){
      var i=y*side+x;
      if(!isFinite(a[i]))return NaN;
      d.push(a[i-1]+a[i+1]-2*a[i],a[i-side]+a[i+side]-2*a[i]);
   }
   var center=continuumMedian(d);
   for(var i=0;i<d.length;i++)d[i]=Math.abs(d[i]-center);
   return continuumMedian(d)/(0.6744897501960817*Math.sqrt(6));
}
// Sample the same areas in both filters. Split small cells into checkerboard
// halves, so selecting bright structures does not directly measure the noise
// peaks used to select them. No preview stretch or current balance is involved.
function oscSignalCells(cells,planes,side,ix,iy,nx,ny,width,height){
   var count=side>=24?4:2,span=Math.floor(side/count);
   for(var cy=0;cy<count;cy++)for(var cx=0;cx<count;cx++){
      var sets=[[],[],[],[]],peak=[-Infinity,-Infinity];
      for(var y=0;y<span;y++)for(var x=0;x<span;x++){
         var k=(cy*span+y)*side+cx*span+x;
         for(var f=0;f<2;f++){
            var v=planes[f][k];
            peak[f]=Math.max(peak[f],v);
            sets[2*f+((y+x)%2)].push(v);
         }
      }
      var m=sets.map(values=>continuumMedian(values));
      if(!m.every(isFinite)||!peak.every(isFinite))continue;
      cells.push({x:(ix+.5+(cx+.5-count/2)*span*nx/width)/nx-.5,
                  y:(iy+.5+(cy+.5-count/2)*span*ny/height)/ny-.5,
                  tile:iy*nx+ix,levels:m,peak:peak,n:Math.floor(span*span/2)});
   }
}
// Resistant planar background, using clipped residuals. Coefficients are
// fitted separately to the two images, not imposed across different filters.
function oscFlattenSignal(cells,col,sigma){
   var slopeX=0,slopeY=0,base=0;
   for(var pass=0;pass<5;pass++){
      var residuals=cells.map(c=>c.levels[col]-slopeX*c.x-slopeY*c.y);
      base=continuumMedian(residuals);
      if(pass==4)break;
      var mad=continuumMedian(residuals.map(v=>Math.abs(v-base)));
      var clip=2.8*Math.max(1.4826*mad,sigma);
      var n=0,sx=0,sy=0,sz=0,xx=0,yy=0,xy=0,xz=0,yz=0;
      for(var c of cells){
         var x=c.x,y=c.y,z=c.levels[col]-base;
         if(Math.abs(z-slopeX*x-slopeY*y)>clip)continue;
         n++;sx+=x;sy+=y;sz+=z;xx+=x*x;xy+=x*y;yy+=y*y;xz+=x*z;yz+=y*z;
      }
      if(n<12)break;
      xx-=sx*sx/n;yy-=sy*sy/n;xy-=sx*sy/n;xz-=sx*sz/n;yz-=sy*sz/n;
      var det=xx*yy-xy*xy;
      if(!(det>1e-10))break;
      slopeX=(xz*yy-yz*xy)/det;slopeY=(yz*xx-xz*xy)/det;
   }
   for(var c of cells)c.levels[col]=(c.levels[col]-base-slopeX*c.x-slopeY*c.y);
}
function oscRelativeSignal(cells,noise){
   var fail=tr("Signal commun trop faible ou insuffisant. Essayer les starless ou le mode Bruit.",
      "Insufficient shared signal. Try starless images or Noise mode.");
   if(cells.length<48)throw Error(fail);
   // Suppress sharp stellar cores and isolated bright defects in either image.
   var keep=cells.filter(c=>[0,1].every(f=>{
      var level=.5*(c.levels[2*f]+c.levels[2*f+1]);
      return c.peak[f]-level<9*noise[f]&&c.peak[f]<.99999;
   }));
   if(keep.length<Math.max(48,.30*cells.length))throw Error(fail);
   var error=1.2533/Math.sqrt(keep[0].n);
   for(var col=0;col<4;col++)oscFlattenSignal(keep,col,noise[col>>1]*error);
   var signal=[0,0],counts=[];
   for(var part=0;part<2;part++){
      function score(c){return Math.min(c.levels[part]/noise[0],c.levels[2+part]/noise[1]);}
      var best=keep.filter(c=>score(c)>error).sort((a,b)=>score(b)-score(a))
         .slice(0,Math.max(12,Math.ceil(keep.length*.10)));
      if(best.length<10||new Set(best.map(c=>c.tile)).size<4)throw Error(fail);
      counts.push(best.length);
      for(var f=0;f<2;f++){
         var values=best.map(c=>c.levels[2*f+1-part]);
         var contrast=continuumMedian(values);
         if(!(contrast>noise[f]*error*Math.max(.65,3.8/Math.sqrt(values.length)))||
            values.filter(v=>v>0).length<.70*values.length)throw Error(fail);
         signal[f]+=contrast/2;
      }
   }
   var snr=signal.map((s,i)=>s/noise[i]);
   if(!snr.every(v=>v>0&&isFinite(v)))throw Error(fail);
   return {signal:signal,snr:snr,cells:Math.min(...counts)};
}

function oscEstimateNoiseBalance(items){
   var message=tr("Bruit non mesurable sur suffisamment de zones communes.","Not enough common patches with measurable noise.");
   var width=items[0].W,height=items[0].H;
   oscCheckGeometry(oscAstrometricView(items[0]),oscAstrometricView(items[1]),
      tr("Vérifier l’alignement et les dimensions des deux filtres.","Check filter registration and dimensions."));
   var side=Math.min(32,Math.floor(Math.min(width,height)/4));
   if(side<12)throw Error(message);
   var nx=Math.min(9,Math.floor(width/side)),ny=Math.min(9,Math.floor(height/side));
   var recipe=oscBalanceRecipe(items),samples=[],range=[0,1];
   for(var y=0;y<ny;y++){
      for(var x=0;x<nx;x++){
         var x0=Math.floor((x+.5)*width/nx-side/2),y0=Math.floor((y+.5)*height/ny-side/2);
         var rect=new Rect(x0,y0,x0+side,y0+side);
         var pair=[recipe.read(0,rect,side*side),recipe.read(1,rect,side*side)];
         if(recipe.screen)for(var planes of pair)oxygenRange(planes,range);
         samples.push(pair);
      }
      CoreApplication.processEvents();
      if(console.abortRequested)throw Error(tr("Interrompu.","Aborted."));
   }
   var scale=normalizationForExport(range[0],range[1]),first=[],second=[],cells=[];
   for(var i=0;i<samples.length;i++){
      var planes=samples[i].map(entry=>recipe.combine(entry,scale));
      var a=oscPatchSigma(planes[0],side),b=oscPatchSigma(planes[1],side);
      if(a>0&&b>0&&isFinite(a)&&isFinite(b)){
         first.push(a);second.push(b);
         if(oscP.balanceMetric==1)oscSignalCells(cells,planes,side,i%nx,Math.floor(i/nx),nx,ny,width,height);
      }
   }
   if(first.length<Math.max(8,Math.ceil(samples.length/3)))throw Error(message);
   var s0=continuumMedian(first),s1=continuumMedian(second);
   if(oscP.balanceMetric==1){
      var measurement=oscRelativeSignal(cells,[s0,s1]);
      // Relative SNR squared is invariant under separate multiplicative gains.
      // It is a quality heuristic, not a photometric flux calibration.
      var relative=measurement.snr[0]/measurement.snr[1];
      measurement.tick=clamp(Math.round(1000/(1+relative*relative)),1,999);
      measurement.noise=[s0,s1];measurement.patches=first.length;
      return measurement;
   }
   // Inverse variance for two independent estimates on a common scale.
   // Keep both filters active after estimation. Endpoints remain user-selectable.
   var ratio=s1/s0,tick=clamp(Math.round(1000/(1+ratio*ratio)),1,999);
   return {noise:[s0,s1],tick:tick,patches:first.length};
}

// Sample all candidates on the same pixels, AFTER filter fusion. Noise must
// be measured jointly: QE, Gaia and G/B share the underlying RGB samples.
function oxygenEstimateSamples(items){
   var p=oscP.oxygen,inputs=oxygenInputs(items),gaia=oxygenHasGaia(items);
   var mix={mode:p.mode,channel:p.channel,inputs:inputs,parts:[],weights:[0,0,0]};
   for(var k=0;k<3;k++){
      if(k==1&&!gaia){mix.parts.push(null);continue;}
      var coeff=null;
      if(inputs.length==2){
         var entries=inputs.map(it=>k==2?{item:it,stats:oxygenChannelPlane(it,p.channel).stats}:it.results[1][k]);
         coeff=oscCombine(entries[0],entries[1],p.match?0:1);
      }
      mix.parts.push({coeff:coeff});
   }
   var W=inputs[0].W,H=inputs[0].H,side=Math.min(32,Math.floor(Math.min(W,H)/4));
   if(side<12)throw Error(tr("Image trop petite pour estimer le mixage.","Image too small to estimate the mix."));
   var nx=Math.min(9,Math.floor(W/side)),ny=Math.min(9,Math.floor(H/side));
   var samples=[],sigmas=[[],[],[]],range=[0,1];
   for(var y=0;y<ny;y++){
      for(var x=0;x<nx;x++){
         var x0=Math.floor((x+.5)*W/nx-side/2),y0=Math.floor((y+.5)*H/ny-side/2);
         var planes=oxygenPlanes(mix,new Rect(x0,y0,x0+side,y0+side),side*side);
         if(!gaia)planes[1]=planes[0]; // dummy plane, weight forced to zero
         if(planes.some(a=>!a.every(isFinite)))continue;
         var n=planes.map(a=>oscPatchSigma(a,side));
         if(!(n[0]>0))continue;
         for(var k=0;k<3;k++)sigmas[k].push(n[k]);
         if(p.mode==2)oxygenRange(planes,range);
         samples.push({planes:planes,x:x0,y:y0});
      }
      CoreApplication.processEvents();
      if(console.abortRequested)throw Error(tr("Interrompu.","Aborted."));
   }
   var fail=tr("Pas assez de signal OIII mesurable. Essayer les starless ou régler les coefficients manuellement.",
               "Insufficient measurable OIII signal. Try starless images or adjust the coefficients manually.");
   if(samples.length<8)throw Error(fail);
   var noise=sigmas.map(v=>continuumMedian(v));
   if(gaia&&!(noise[1]>0))throw Error(fail);
   var cells=[],triples=[],span=Math.floor(side/(side>=24?4:2));
   for(var tile=0;tile<samples.length;tile++){
      var sample=samples[tile],planes=sample.planes;
      // Co-located triples for a robust noise estimate after each trial blend.
      for(var y=1;y<side-1;y+=4)for(var x=1;x<side-1;x+=4){
         var center=y*side+x,step=((x+y+tile)%8<4)?1:side;
         for(var delta of [-step,0,step])for(var k=0;k<3;k++)triples.push(planes[k][center+delta]);
      }
      for(var cy=0;cy+span<=side;cy+=span)for(var cx=0;cx+span<=side;cx+=span){
         var levels=[],peak=0;
         for(var k=0;k<3;k++){
            var groups=[[],[]],high=-Infinity;
            for(var j=0;j<span;j++)for(var i=0;i<span;i++){
               var v=planes[k][(cy+j)*side+cx+i];
               groups[(i+j)%2].push(v);high=Math.max(high,v);
            }
            var a=continuumMedian(groups[0]),b=continuumMedian(groups[1]);
            if(k<2)peak=Math.max(peak,(high-.5*(a+b))/noise[k]);
            levels.push(a,b);
         }
         if(peak<10)cells.push({tile:tile,x:(sample.x+cx+span/2)/W-.5,y:(sample.y+cy+span/2)/H-.5,levels:levels,raw:levels.slice()});
      }
   }
   if(cells.length<48)throw Error(fail);
   // Select extended OIII structure without asking the raw colour channel
   // which areas should count as signal. Validate on the other half of pixels.
   var error=1.2533/Math.sqrt(Math.floor(span*span/2));
   for(var col=0;col<6;col++)oscFlattenSignal(cells,col,noise[col>>1]*error);
   var data=[],strength=0;
   for(var c of cells){
      var reference=0;
      for(var half=0;half<2;half++)
         reference+=.25*(c.levels[half]/noise[0]+c.levels[2+half]/noise[1]);
      c.ref=reference;
   }
   for(var half=0;half<2;half++){
      var selected=cells.filter(c=>Math.min(c.levels[half]/noise[0],c.levels[2+half]/noise[1])>error);
      // The order of the held-out values must not select the test pixels.
      selected.sort((a,b)=>(b.levels[half]/noise[0]+b.levels[2+half]/noise[1])-
         (a.levels[half]/noise[0]+a.levels[2+half]/noise[1]));
      selected=selected.slice(0,Math.max(12,Math.ceil(cells.length*.12)));
      if(selected.length<10||new Set(selected.map(c=>c.tile)).size<4)throw Error(fail);
      var contrast=continuumMedian(selected.map(c=>.5*(c.levels[1-half]/noise[0]+c.levels[3-half]/noise[1])));
      if(!(contrast>error*Math.max(.65,3.8/Math.sqrt(selected.length))))throw Error(fail);
      strength+=contrast*.5;
   }
   // Each cell is compared to its estimated local baseline. This also
   // penalizes structures appearing only in the raw colour channel.
   for(var c of cells){
      var signal=[],base=[];
      for(var k=0;k<3;k++){
         var v=.5*(c.raw[2*k]+c.raw[2*k+1]);
         signal.push(v);base.push(v-.5*(c.levels[2*k]+c.levels[2*k+1]));
      }
      data.push({values:signal,base:base,ref:clamp(c.ref,-strength,2*strength)});
   }
   return {gaia:gaia,raw:noise[2]>0,mode:p.mode,triples:triples,cells:data,noise:noise,
           scale:normalizationForExport(range[0],range[1]),count:samples.length,contrast:strength};
}
function oxygenEstimateMix(items){
   var samples=oxygenEstimateSamples(items),mode=samples.mode,triples=samples.triples;
   var best=null,visited=new Set,candidates=[];
   function trial(q,g,b){
      if(q<0||g<0||b<0||(!samples.gaia&&g)||(!samples.raw&&b)||q+g==0)return;
      var key=q*1001+g;
      if(visited.has(key))return;
      visited.add(key);
      // Unit sum for a mean or Screen starting point. For Lighten the
      // dominant gain is 100%, since a common gain does not change contrast.
      var norm=mode==1?Math.max(q,g,b):1000;
      var u=q/norm,v=g/norm,w=b/norm;
      var shift=samples.scale.addition,scale=samples.scale.scale;
      function blend(a,i){
         var x=a[i],y=a[i+1],z=a[i+2];
         if(mode==0)return u*x+v*y+w*z;
         if(mode==1)return Math.max(u?u*x:-Infinity,v?v*y:-Infinity,w?w*z:-Infinity);
         return 1-(1-u*(x+shift)*scale)*(1-v*(y+shift)*scale)*(1-w*(z+shift)*scale);
      }
      var residuals=[];
      for(var j=0;j<triples.length;j+=9)
         residuals.push(blend(triples,j)+blend(triples,j+6)-2*blend(triples,j+3));
      var mid=continuumMedian(residuals);
      for(var i=0;i<residuals.length;i++)residuals[i]=Math.abs(residuals[i]-mid);
      var sigma=continuumMedian(residuals)/(0.6744897501960817*Math.sqrt(6));
      if(!(sigma>0&&isFinite(sigma)))return;
      var covariance=0,power=0,variance=0;
      for(var c of samples.cells){
         var signal=blend(c.values,0)-blend(c.base,0);
         // Winsorize rare cores before projection on the extracted OIII map.
         signal=clamp(signal/sigma,-3*samples.contrast,4*samples.contrast);
         covariance+=c.ref*signal;power+=c.ref*c.ref;variance+=signal*signal;
      }
      if(!(covariance>0&&power>0&&variance>0))return;
      var coherence=Math.min(1,covariance*covariance/(variance*power));
      var score=(covariance/power)*coherence;
      var candidate={raw:[q,g,b],score:score,coherence:coherence,sigma:sigma};
      candidates.push(candidate);
      if(!best||score>best.score+1e-8||Math.abs(score-best.score)<1e-8&&
         (b<best.raw[2]||b==best.raw[2]&&Math.abs(q-g)<Math.abs(best.raw[0]-best.raw[1])))
         best=candidate;
   }
   // Joint search, then refine around the best measured mixture.
   for(var step of [100,20,5]){
      var center=best?best.raw.slice():[500,500,0],radius=step==100?1000:step*5;
      for(var b=Math.max(0,center[2]-radius);b<=Math.min(1000,center[2]+radius);b+=step){
         if(!samples.gaia)trial(1000-b,0,b);
         else for(var q=Math.max(0,center[0]-radius);q<=Math.min(1000-b,center[0]+radius);q+=step)
            trial(q,1000-b-q,b);
      }
      CoreApplication.processEvents();
      if(console.abortRequested)throw Error(tr("Interrompu.","Aborted."));
   }
   if(!best)throw Error(tr("Mixage indéterminé. Vérifier les sources.","No reliable mix. Check the inputs."));
   // If the apparent improvement is comparable to the sampling uncertainty
   // of a MAD noise estimate, prefer less raw colour (possible red-line leak).
   var threshold=best.score*(1-Math.min(.05,1.17/Math.sqrt(triples.length/9)));
   for(var candidate of candidates)if(candidate.score>=threshold&&
      (candidate.raw[2]<best.raw[2]||candidate.raw[2]==best.raw[2]&&candidate.score>best.score+1e-8))
      best=candidate;
   var norm=mode==1?Math.max(...best.raw):1000;
   best.values=best.raw.map(z=>Math.round(z*1000/norm)/10);
   best.count=samples.count;best.gaia=samples.gaia;
   return best;
}

function oxygenPrepareScreen(plan,W,H,notify){
   var mix=plan.oxygen,range=[0,1];
   // Screen requires [0,1]. Determine one global affine correction on active
   // inputs at full resolution. No per-tile clipping, no per-source stretch.
   for(var y=0;y<H;y+=64){
      var last=Math.min(H,y+64);
      oxygenRange(oxygenPlanes(mix,new Rect(0,y,W,last),W*(last-y)),range);
      if(y%512==0)notify(tr("Écran · contrôle des niveaux ","Screen · checking levels ")+Math.round(100*last/H)+" %");
   }
   mix.screen=normalizationForExport(range[0],range[1]);
   plan.source.data=oxygenBlend(mix,mix.parts.map(a=>a&&a.data));
   if(mix.screen.applied)console.writeln("OIII Screen · ["+range+"] · offset "+mix.screen.addition+" × "+mix.screen.scale);
}
function oscPlanBlock(plan,rect,n){
   if(plan.oxygen)return oxygenBlend(plan.oxygen,oxygenPlanes(plan.oxygen,rect,n));
   return oscBlock(plan.source,rect,n);
}
function oscPlans(items,choices,useFinal){
   var plans=[];
   function add(j){
      var src=items[j>>1].results[j%2][choices[j]];
      if(!src)throw Error(oscLineName(j)+tr(" · Gaia indisponible. Choisir A."," · Gaia unavailable. Select A."));
      plans.push({source:src,id:oscNames[j]+(choices[j]?"_Gaia":"_QE")});
   }
   if(items[0])add(0);
   if(items[1])add(2);
   if(useFinal)plans.push(oxygenPlan(items,{}));
   else{
      // Pure A/B mode always exports one unblended OIII per loaded filter.
      if(items[0])add(1);
      if(items[1])add(3);
   }
   return plans;
}
function oscBlock(source,rect,n){
   var rgb=[];
   for(var c=0;c<3;c++){
      var a=new Float64Array(n);
      source.item.view.image.getSamples(a,rect,c);rgb.push(a);
   }
   return oscPixels(rgb,source.item.sky,source.model,source.line);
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
         if(plan.oxygen&&plan.oxygen.mode==2)oxygenPrepareScreen(plan,W,H,notify);
         if(plan.oxygen)console.writeln(id+" · "+plan.oxygen.inputs.map(a=>a.view.id).join(" + ")+" · "+plan.oxygen.label);
         var out=new ImageWindow(W,H,1,32,true,false,id);
         if(!out||out.isNull)throw Error("ImageWindow: "+id);
         created.push(out);
         var v=out.mainView;
         v.beginProcess(UndoFlag.NoSwapFile);
         try{
            for(var y=0;y<H;y+=64){
               var last=Math.min(H,y+64),rect=new Rect(0,y,W,last),n=W*(last-y);
               var buf=oscPlanBlock(plan,rect,n);
               for(var k=0;k<n;k++){var x=Math.fround(buf[k]);if(!isFinite(x))throw Error(tr("Pixel OSC non valide.","Non-finite OSC sample."));lo=Math.min(x,lo);hi=Math.max(x,hi);}
               if(lo>=0&&hi<=1)v.image.setSamples(buf,rect,0);
               if(y%512==0)notify(id+" · "+Math.round(100*last/H)+" %");
            }
            var t=normalizationForExport(lo,hi);
            if(t.applied)for(var y=0;y<H;y+=64){
               // Re-evaluate the signed signal, independent of temporary image range handling.
               var last=Math.min(H,y+64),rect=new Rect(0,y,W,last),n=W*(last-y);
               var buf=oscPlanBlock(plan,rect,n);
               if(y%512==0)notify(id+tr(" · Mise à l’échelle "," · Rescaling ")+Math.round(100*last/H)+" %");
               for(var k=0;k<buf.length;k++)buf[k]=(Math.fround(buf[k])+t.addition)*t.scale;
               v.image.setSamples(buf,rect,0);
            }
            v.image.resetSelections();
         }finally{v.endProcess();}
         var geometry=oscAstrometricView(item).window;
         if(geometry.hasAstrometricSolution)out.copyAstrometricSolution(geometry);
         var reduced=src.data;
         var stats=oscSummary(t.applied?reduced.map(x=>(x+t.addition)*t.scale):reduced);
         transferMonoSTF(v,oscSTF([stats]));
         let inputs=plan.oxygen?plan.oxygen.inputs:[item];
         suiteRecipe(v,"OSC",{layer:plan.id,starless:!!item.calibrationView,sensor:"IMX"+oscSensors[oscP.sensor][0],
            sources:inputs.map(it=>({id:it.view.id,filter:oscFilter(it.slot),sky:it.sky,
               calibration:it.calibrationView?it.calibrationView.id:it.view.id,
               gaia:it.models[1]?it.models[1].release:null})),bandwidths:oscP.widths,
            mix:plan.oxygen?{mode:oxygenModes()[plan.oxygen.mode],weights:plan.oxygen.weights,
               channel:oxygenChannels()[plan.oxygen.channel],screen:plan.oxygen.screen,
               mapping:plan.oxygen.parts.map(part=>part?part.coeff:null),
               filterOS:inputs.length==2?oscP.filterBalance/1000:item.slot}:null,transform:t});
         console.writeln(id+" · "+item.view.id+" · ["+lo+", "+hi+"] · offset "+t.addition+" × "+t.scale);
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
constructor(ctSlots=null){
   super();
   var d=this;
   this.windowTitle=tr("Générer les images starless","Generate starless images");
   this.engines=oscStarEngines();this.ctSlots=ctSlots;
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
   suiteTip(this.engineCombo,tr("Choisir un processus installé pour créer les images sans étoiles sur des copies. Les options proposées dépendent de la version installée.",
      "Choose an installed process to make starless copies. Available options depend on the installed version."));
   engineRow.add(this.engineCombo,100);
   this.sizer.add(engineRow);
   if(this.engines.length==1){
      var missingName=this.engines[0]=="StarNet2"?"StarXTerminator":"StarNet2";
      this.sizer.add(makeLabel(this,missingName+tr(" · module indisponible"," · module unavailable")));
   }
   if(ctSlots){
      this.sizer.add(makeLabel(this,tr("Copies · ","Copies · ")+ctSlots.map(sourceSlotLabel).join(" / ")));
   }else{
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
   }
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
               if(process[key]!==undefined)suiteSliderReset(c,process[key]*(factor||1),tr);
               c.slider.stepSize=1;
            }
            box.sizer.add(c);
         }else{
            c=check(box,label,false);c.onCheck=()=>d.sync();
         }
         if(process[key]===undefined){
            c.enabled=false;c.toolTip=tr("Paramètre absent de cette version.","Unavailable in this version.");
         }else{fields.controls[key]=c;suiteStarTip(key,c,tr);}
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
   suiteTip(this.icons,tr("Choisir une icône du processus sur le bureau PixInsight, puis importer ses réglages. Vérifier les valeurs avant de lancer la génération.",
      "Select a matching process icon on the PixInsight desktop and import its settings. Review the values before generating images."));
   this.importButton.toolTip=this.icons.toolTip;
   iconRow.add(this.importButton);this.sizer.add(iconRow);
   var options=group(tr("Après la création","After generation"));
   this.assign=check(options,tr("Attribuer les nouvelles starless","Assign new starless images"),this.settings.assign);
   this.inspect=check(options,tr("Contrôler sur la starless","Inspect starless image"),true);
   this.exportStarless=check(options,tr("Utiliser les starless pour les couches finales","Use starless images for final layers"),oscP.exportStarless);
   suiteTip(this.assign,tr("Associer les copies créées à leurs originaux. Décocher pour vérifier d’abord les copies puis les attribuer à la main.",
      "Pair the generated copies with the originals. Uncheck to inspect the copies first, then assign them manually."));
   suiteTip(this.inspect,tr("Utiliser les copies pour la comparaison à l’écran. La sortie se choisit séparément.",
      "Use the copies for on-screen comparison. The output source is chosen separately."));
   suiteTip(this.exportStarless,tr("Créer les raies à partir des copies sans étoiles. Gaia conserve les originaux avec étoiles pour les mesures.",
      "Create the lines from the starless copies. Gaia still measures the originals with stars."));
   this.assign.onCheck=()=>d.sync();if(ctSlots){this.inspect.visible=this.exportStarless.visible=false;}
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
   if(this.ctSlots){
      this.generate.enabled=true;
      this.message.text=tr("Les originaux avec étoiles servent à mesurer k. Les copies restent ouvertes.","The originals with stars are used to measure k. Copies stay open.");return;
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
   var color=image.isColor,nch=image.numberOfNominalChannels;
   var id=validId(original.id+(name=="StarNet2"?"_SN2":"_SXT"));
   var work=new ImageWindow(image.width,image.height,nch,image.isReal&&image.bitsPerSample==64?64:32,true,color,id);
   if(!work||work.isNull)throw Error(tr("Création impossible : ","Cannot create ")+id);
   try{
      var copy=work.mainView;
      copy.beginProcess(UndoFlag.NoSwapFile);
      try{
         copy.image.assign(image,new Rect(0,0,image.width,image.height),0,nch-1);
         work.keywords=original.window.keywords;
         if(color)work.rgbWorkingSpace=original.window.rgbWorkingSpace;
      }finally{copy.endProcess();}
      if(original.window.hasAstrometricSolution)work.copyAstrometricSolution(original.window);
      copy.stf=original.stf;
      var existing=new Set(ImageWindow.windows.map(w=>w.mainView.id));
      if(!process.executeOn(copy,false))throw Error(name+tr(" a échoué sur "," failed on ")+original.id);
      if(copy.image.numberOfNominalChannels!=nch||copy.image.width!=image.width||copy.image.height!=image.height)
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


// Keep the name column flexible and reserve the size column even on empty rows.
function sourceColumn(parent,text,width){
   var label=makeLabel(parent,text);
   label.setFixedWidth(width);
   label.textAlignment=TextAlignment.Right | TextAlignment.VertCenter;
   return label;
}
function sourceSizeColumn(parent,list){
   list.setScaledMinWidth(125);
   list.emptySourceTip=list.toolTip;
   return sourceColumn(parent,"",parent.font.width("99999 x 99999")+parent.logicalPixelsToPhysical(3));
}
function refreshImageRow(list,size,view){
   list.getMainViews();
   list.currentView=view;
   if(!view||view.isNull){
      size.text="";size.toolTip="";list.toolTip=list.emptySourceTip;
      return;
   }
   var image=view.image;
   size.text=image.width+" x "+image.height;
   size.toolTip="<b>"+sourceHtml(view.id)+"</b><br/>"+size.text+" px<br/>"+
      sourceHtml(view.window.filePath||tr("Image non enregistrée","Unsaved image"));
   list.toolTip=size.toolTip+(list.emptySourceTip?"<br/>"+list.emptySourceTip:"");
}

function sourceParentId(list){
   let v=list.currentView;
   return v&&!v.isNull?v.id:"";
}
function monoSizes(d){
   let used=[0,1,2].filter(i=>P.combination==MULTISCALE?
      P.detailWeights[i]>0||P.broadWeights[i]>0:activeWeights()[i]>0);
   let ds=suiteDimensions(tr,findView,[...d.sourceDimensions,d.shoDimensions],
      [...P.ids,sourceParentId(d.shoColorList)],[...SOURCE_NAMES,"SHO"],[used,[3]],[],true);
   d.dimensionIssue=ds.paint();
   return d.dimensionIssue;
}
function ctSizes(d,lines,req){
   let labels=d.sourceDimensions.concat(d.rgbDimensions.slice(0,3),[d.shoDimensions,d.rgbDimensions[3]]);
   let ids=P.ids.concat(P.rgbIds,[sourceParentId(d.shoColorList),sourceParentId(d.rgbLists[3])]);
   let names=[0,1,2,3,4,5,7,6].map(sourceSlotLabel);
   // Each selected line has its own output grid. Do not compare unrelated pairs.
   let groups=lines.map(i=>ctRequired([i]).all);
   let ds=suiteDimensions(tr,findView,labels,ids,names,groups.concat([[6],[7]]),req.all);
   for(let i of req.all)
      ds.linked(i,ctId(i,!P.continuumStarless),names[i]+(P.continuumStarless?tr(" avec étoiles"," with stars"):" starless"),
         !P.continuumStarless&&req.missing.includes(i));
   d.dimensionIssue=ds.paint();
   return d.dimensionIssue;
}
function oscSizes(d){
   let ids=oscP.ids.concat(oscP.starlessIds),groups=[[0,2],[1,3]],needed=[];
   let names=[oscFilter(0),oscFilter(1),"Starless · "+oscFilter(0),"Starless · "+oscFilter(1)];
   let combine=oscP.oxygen.enabled&&oscOxygenSlot(oscP.ids)<0;
   if(combine)groups.push([0,1]);
   for(let i=0;i<2;i++){
      if(ids[i]&&oscP.exportStarless)needed.push(i+2);
      if(ids[i+2]&&!ids[i])needed.push(i);
   }
   let ds=suiteDimensions(tr,findView,d.oscDimensions,ids,names,groups,needed);
   for(let i=0;i<4;i++)if(ids[i]&&ids.indexOf(ids[i])!=ids.lastIndexOf(ids[i]))
      ds.mark(i,2,tr("Vérifier cette attribution en double.","Check this duplicate assignment."));
   d.dimensionIssue=ds.paint();
   return d.dimensionIssue;
}


// Include the complete convolution support in both axes before cropping.
function nativeMonoSamples(sources,mix,a,n){
   if(P.combination!=MULTISCALE)
      return readMixedBlock(sources,mix.weights,a,n,mix.floorCorrection);
   let filter=fusionFilter(fusionWeights(),1),r=filter.halo;
   let pad=new Rect(Math.max(0,a.x0-r),Math.max(0,a.y0-r),Math.min(sources.width,a.x1+r),Math.min(sources.height,a.y1+r));
   let total=pad.width*pad.height;
   let full=fuseMultiscale(pad.width,pad.height,0,total,filter,mix.floorCorrection,i=>{
      let v=sources.views[i],samples=new Float64Array(total);
      v.image.getSamples(samples,pad,sourcePlaneChannel(v,i));return samples;
   });
   let out=new Float64Array(n);
   for(let y=0;y<a.height;y++){
      let i=(a.y0-pad.y0+y)*pad.width+a.x0-pad.x0;
      out.set(full.subarray(i,i+a.width),y*a.width);
   }
   return out;
}
function monoRegion(d,cache,mix,index){
   let sources=collectSources(mix.weights),display=mix.displayData;
   let stf=monoDisplaySTF(display.values,display);
   d.region.offer("L"+JSON.stringify(P.ids),cache.width,cache.height,cache.step,(a,n)=>{
      let data=nativeMonoSamples(sources,mix,a,n);
      let bitmap=renderMonoBitmap(a.width,a.height,data,stf,display.transform);
      return {images:[bitmap],blink:shared=>{
         let plane=new Float64Array(n),v=sources.views[index];
         v.image.getSamples(plane,a,sourcePlaneChannel(v,index));
         let t=shared?display.transform:normalizationForExport(cache.minima[index],cache.maxima[index]);
         let stretch=shared?stf:monoDisplaySTF(Float32Array.from(cache.data[index],x=>clamp01((x+t.addition)*t.scale)),{});
         return [renderMonoBitmap(a.width,a.height,plane,stretch,t),bitmap];
      }};
   });
}
function oscRegion(d,source,pair,stretches,mode,plan,scale,refIndex){
   let key=plan?plan.oxygen.inputs.map(x=>x.view.id).join("/"):source.view.id;
   d.region.offer("OSC"+key,source.W,source.H,Math.max(1,Math.ceil(Math.max(source.W,source.H)/1400)),(a,n)=>{
      let data=pair.map((entry,i)=>{
         if(!entry)return null;
         if(plan){
            if(i==1)return oscPlanBlock(plan,a,n);
            let ref=Object.assign({},plan.oxygen,{parts:[null,null,null]});
            ref.parts[refIndex]=entry;
            return oxygenPlanes(ref,a,n)[refIndex];
         }
         if(mode==0)return oscBlock(entry,a,n);
         let samples=new Float64Array(n);
         source.view.image.getSamples(samples,a,i+1);return samples;
      });
      return {images:data.map((buf,i)=>buf?renderMonoBitmap(a.width,a.height,buf,stretches[i],i==1?scale:null):null)};
   });
}


function monoBlink(d,cache,mix){
   let i=[1,2,0].find(i=>cache.present[i]);
   if(i===undefined){d.blink.clear();return;}
   if(d.region)monoRegion(d,cache,mix,i);
   let box=d.previewBox;
   d.blink.bind(box,[SOURCE_NAMES[i],tr("Luminance","Luminance")],shared=>{
      let current=mix.displayData;
      let transform=shared?current.transform:normalizationForExport(cache.minima[i],cache.maxima[i]);
      let values=Float32Array.from(cache.data[i],x=>clamp01((x+transform.addition)*transform.scale));
      let stf=shared?monoDisplaySTF(current.values,current):monoDisplaySTF(values,{});
      return [renderMonoBitmap(cache.ww,cache.wh,values,stf),box.bitmap];
   },displaySTFEnabled());
}
function ctBlink(d,preview,dual,titles){
   if(!preview.enabled){d.blink.clear();return;}
   if(dual){d.blink.pair(d.previewBox,d.ctSecond,titles);return;}
   let label=SOURCE_NAMES[preview.line]+" · ";
   d.blink.bind(d.previewBox,[label+tr("Source","Source"),label+tr("Corrigé","Corrected")],shared=>{
      let first=preview.source.display;
      let second=shared?first:continuumDisplayData(preview.corrected,preview.correctedMin,preview.correctedMax);
      function frame(values,display){
         let stf=monoDisplaySTF(display.values,display,P.continuumOpenShadows);
         return renderMonoBitmap(preview.ww,preview.wh,values,stf,display.transform);
      }
      return [frame(preview.source.data,first),frame(preview.corrected,second)];
   });
}



// RGB + NB. The RGB input is never modified. The continuum is computed
// from the originals and optional starless layers of the existing AIP panel.
const nbKey="SHORGB_AIP_NB",nbLines=["SII","Hα","OIII"],nbSizes=[800,1200,1800,2400];
function nbDefaults(){
   return {ids:["","","","",""],enabled:[false,false,false],kind:[0,0,0],
      histMode:0,histScale:1,histZoom:0,histLeft:0,overlay:false,
      stfMode:1,frozen:null,
      linearRGB:false,linearMean:false,linearMatch:0,normalize:true,stf:true,stfMedian:.25,stfLink:100,
      haDisplay:{stf:true,stfMode:0,stfMedian:.25,stfLink:100,frozen:null},
      naturalEnabled:null,oiiiGreen:50,redMode:0,redSII:null,redHbBase:null,
      siiAmount:100,siiCurve:true,siiFloor:.015,siiFine:0,siiSmooth:0,
      oiiiAmount:100,oiiiCurve:true,oiiiFloor:.015,oiiiFine:0,oiiiSmooth:0,
      natural:false,haAmount:200,haBeta:0,haCurve:true,haFloor:.015,haFine:0,haSmooth:0,haGlobal:100,redGlobal:100,oiiiGlobal:100,
      customized:false,individual:false,sigmas:[0,0,0],linkModes:true,modes:[1,1,1],haModes:[1,1,0],
      globalNB:100,weights:[[25,0,0],[35,0,0],[0,15,30]],mode:1,match:0,protect:80,
      gate:true,threshold:2,soft:50,smooth:0,target:70,invert:false,delay:0.3,size:1};
}
var nbP=nbDefaults();
function nbLoad(project){
   let saved=project;
   if(!saved)try{
      let instance=Parameters.isGlobalTarget||Parameters.isViewTarget;
      saved=JSON.parse((instance?(Parameters.has(nbKey)?Parameters.getString(nbKey):null):suiteRead("nb"))||"{}");
   }catch(e){}
   let q=nbP=nbDefaults(),o=saved||{};
   for(let i=0;i<5;i++){
      let id=(o.ids||[])[i];if(typeof id=="string")q.ids[i]=id;
   }
   for(let i=0;i<3;i++){
      q.enabled[i]=(o.enabled||[])[i]===true;
      let kind=(o.kind||[])[i];if([0,1,2].includes(kind))q.kind[i]=kind;
      for(let c=0;c<3;c++){
         let v=((o.weights||[])[i]||[])[c];
         q.weights[i][c]=Math.round(10*clamp(safeNumber(v,q.weights[i][c]),0,200))/10;
      }
   }
   for(let [key,hi] of [["histMode",4],["histScale",3],["histZoom",HIST_ZOOMS.length-1],["mode",4],["linearMatch",3],["match",3],["size",3]])if(Number.isInteger(o[key])&&o[key]>=0&&o[key]<=hi)q[key]=o[key];
   for(let k of ["linearRGB","linearMean","normalize","stf","gate","invert"])if(typeof o[k]=="boolean")q[k]=o[k];
   for(let [k,min,max,scale] of [["globalNB",0,200,10],["stfMedian",.05,.5,100],["stfLink",0,100,1],["threshold",0,5,10],["smooth",0,5,10],["soft",0,100,1],["target",5,95,1],["protect",0,100,1]])
      q[k]=Math.round(scale*clamp(safeNumber(o[k],q[k]),min,max))/scale;
   q.histLeft=clamp(safeNumber(o.histLeft,0),0,1-1/HIST_ZOOMS[q.histZoom]);
   if([.1,.3,.5,-1].includes(o.delay))q.delay=o.delay;
   q.overlay=o.overlay===true;
   for(let k of ["natural","haCurve","individual","linkModes","customized"])if(typeof o[k]=="boolean")q[k]=o[k];
   for(let [k,min,max,scale] of [["haAmount",0,1000,10],["haBeta",0,50,100],["haFloor",0,2,1000],
       ["haFine",-.01,.01,1000000],["haSmooth",0,4,100],["haGlobal",0,200,10],["redGlobal",0,200,10],["oiiiGlobal",0,200,10]])
      q[k]=Math.round(scale*clamp(safeNumber(o[k],q[k]),min,max))/scale;
   for(let i=0;i<3;i++){
      q.sigmas[i]=Math.round(10*clamp(safeNumber((o.sigmas||[])[i],q.smooth),0,5))/10;
      for(let k of ["modes","haModes"]){
         let v=(o[k]||[])[i];
         if(Number.isInteger(v)&&v>=0&&v<=4)q[k][i]=v;
         else if(k=="modes")q.modes[i]=q.mode;
      }
   }
   // test10 could retain a dormant natural preset with linear data.
   // Preserve the actual matrix operation of those projects on first load.
   if(q.linearRGB&&!o.haDisplay)q.natural=false;
   // An old natural recipe only processed Ha even when the matrix had
   // several assignments. Keep that result until the other lines are checked.
   if(Array.isArray(o.naturalEnabled)&&o.naturalEnabled.length===3)
      q.naturalEnabled=o.naturalEnabled.map(v=>v===true);
   else if(q.natural)q.naturalEnabled=[false,true,false];
   if([0,1,2].includes(o.redMode))q.redMode=o.redMode;
   if(Number.isFinite(o.redSII))q.redSII=nbRedTick(o.redSII);
   if(Number.isFinite(o.redHbBase))q.redHbBase=clamp(o.redHbBase,0,1000);
   q.oiiiGreen=Math.round(10*clamp(safeNumber(o.oiiiGreen,50),0,100))/10;
   for(let id of ["sii","oiii"]){
      if(typeof o[id+"Curve"]==="boolean")q[id+"Curve"]=o[id+"Curve"];
      for(let [suffix,lo,hi,scale] of [["Amount",0,1000,10],["Floor",0,2,1000],["Fine",-.01,.01,1e6],["Smooth",0,4,100]]){
         let k=id+suffix;
         q[k]=Math.round(scale*clamp(safeNumber(o[k],q[k]),lo,hi))/scale;
      }
   }
   let ha=o.haDisplay||{},screen=q.haDisplay;
   if(typeof ha.stf==="boolean")screen.stf=ha.stf;
   screen.stfMedian=Math.round(100*clamp(safeNumber(ha.stfMedian,.25),.05,.50))/100;
   screen.stfLink=Math.round(clamp(safeNumber(ha.stfLink,100),0,100));
   screen.stfMode=ha.stfMode===1?1:0;
   if(q.ids[0]&&ha.stfMode===2&&Array.isArray(ha.frozen)&&ha.frozen.length===3&&
      ha.frozen.every(v=>v&&Number.isFinite(v.m)&&v.m>0&&v.m<1&&Number.isFinite(v.c0)&&v.c0>=0&&v.c0<1)){
      screen.frozen=ha.frozen.map(({m,c0})=>({m,c0}));screen.stfMode=2;
   }
   q.stfMode=o.stfMode===0?0:1;
   if(o.stfMode===2&&q.ids[0]&&Array.isArray(o.frozen)&&o.frozen.length===3&&
      o.frozen.every(v=>v&&Number.isFinite(v.m)&&Number.isFinite(v.c0)&&v.m>0&&v.m<1&&v.c0>=0&&v.c0<1)){
      q.frozen=o.frozen.map(v=>({m:v.m,c0:v.c0}));q.stfMode=2;
   }
}
function nbSave(){Settings.write(suiteRoot+"nb",DataType.String,JSON.stringify(nbP));}
function nbModes(){return [tr("Addition","Add"),tr("Écran (Screen)","Screen"),tr("Éclaircir (Lighten)","Lighten"),
   tr("Moyenne pondérée","Weighted mean"),tr("Addition protégée","Protected add")];}
function nbKinds(){return [tr("Linéaire","Linear"),tr("Étirée","Stretched"),"Continuum AIP"];}
function nbMatches(){return [tr("Aucun","None"),tr("Médiane","Median"),tr("Médiane + MAD","Median + MAD"),tr("Percentiles 10 – 99,5","Percentiles 10 – 99.5")];}
// The two workspaces retain their own gains, merges and source selection.
// Source type controls display and input checks. The signed linear path
// belongs to the matrix only. Natural Ha retains its own Screen/blue mix.
// Keep plain-text tooltips on screen, including on smaller displays.
function nbHint(t){return suiteHelpWrap(t);}
function nbNatural(p){return p.natural===true;}
function nbLinearMatrix(p){return p.linearRGB&&!nbNatural(p);}
function nbDisplayPrefs(p){return p.linearRGB&&nbNatural(p)?p.haDisplay:p;}
function nbControlState(key){
   return key==="stfLink"||key==="stfMedian"?nbDisplayPrefs(nbP):nbP;
}
function nbForgetScreen(){
   if(nbP.stfMode===2){nbP.stfMode=1;nbP.frozen=null;}
   if(nbP.haDisplay.stfMode===2){nbP.haDisplay.stfMode=0;nbP.haDisplay.frozen=null;}
}
const nbLineKey=["sii","ha","oiii"];
function nbLineSwitches(){return nbNatural(nbP)&&nbP.naturalEnabled?nbP.naturalEnabled:nbP.enabled;}
function nbAssigned(i){return nbLinked(i)||!!nbP.ids[i+1];}
function nbLinesUsed(){
   let enabled=nbLineSwitches();
   return [0,1,2].filter(i=>enabled[i]&&(!nbNatural(nbP)||nbAssigned(i)));
}
function nbLineNames(lines){return [1,2,0].filter(i=>lines.includes(i)).map(i=>nbLines[i]).join(" + ");}
function nbSigma(p,i){return nbNatural(p)?p[nbLineKey[i]+"Smooth"]:p.individual?p.sigmas[i]:p.smooth;}
function nbBlends(p){return nbNatural(p)?p.haModes:p.linkModes?[p.mode,p.mode,p.mode]:p.modes;}
function nbFloor(p,i){
   let id=nbLineKey[i];
   return p[id+"Curve"]?clamp(Math.round((p[id+"Floor"]+p[id+"Fine"])*1e6)/1e6,0,2):0;
}
// The balance controls only the red gains of a natural Hα + SII pair.
// Retain the single-line gains and the Hβ reference when moving the balance.
// null = use the individual amounts verbatim (also all test12 projects).
function nbRedPair(p){
   let on=p.naturalEnabled||p.enabled;
   return p.natural&&on[0]&&on[1]&&(p.kind[0]===2||!!p.ids[1])&&(p.kind[1]===2||!!p.ids[2]);
}
function nbRedGains(p){
   let total=p.haAmount+p.siiAmount;
   let pair=nbRedPair(p);
   let split=pair&&p.redMode===1?50:pair?p.redSII:null;
   if(split==null)return {ha:p.haAmount,sii:p.siiAmount,
      share:total?100*p.siiAmount/total:50,total:total};
   // Keep the sum constant, including above 1000% where a single
   // intensity cannot absorb all of it. Do not quantize the applied weights.
   let lo=total>1000?100*(total-1000)/total:0;
   let share=clamp(split,lo,100-lo);
   return {ha:total*(100-share)/100,sii:total*share/100,share:share,total:total};
}
function nbHbBase(p){
   return nbRedPair(p)&&Number.isFinite(p.redHbBase)?p.redHbBase:p.haAmount;
}
function nbRedDisplay(p,key){
   let a=nbRedGains(p);
   return Math.round(10*(key==="haAmount"?a.ha:a.sii))/10;
}
function nbRedTick(v){return Math.round(10*clamp(v,0,100))/10;}
function nbRedProposal(p,h,s){
   if(p.redMode===1)return 50;
   let sum=h+s;
   if(!(sum>0))return null;
   // Bias the estimated gain ratio by 3:1. Even a very faint SII
   // cannot take more than a quarter of the gain in this starting point.
   return nbRedTick(p.redMode===2?Math.min(25,100*s/(3*h+s)):100*s/sum);
}
// Estimate a ratio even when an absolute RGB target cannot be reached,
// for example when a weighted mean would darken one of the inputs.
// q^2 / signal is the relative part of the test12 red gain formula.
// Work after the current sky curves and before RGB blending or clipping.
function nbRedRatio(p,r){
   let h=r.rows.find(t=>t.id===1),s=r.rows.find(t=>t.id===0);
   if(!h||!s||![h,s].every(t=>t.quality>0&&t.signal>0)){
      r.redIssue=tr("Une raie au moins est trop faible. Balance inchangée.",
                    "Both lines need measurable signal. Balance unchanged.");
      return r;
   }
   for(let t of [h,s]){
      t.ok=true;delete t.reason;
      t.relative=t.quality*t.quality/t.signal;
   }
   r.values={redSII:nbRedProposal(p,h.relative,s.relative)};
   r.count=2;return r;
}
function nbRedResult(p,r,keepPair=false){
   let h=r.rows.find(t=>t.id===1),s=r.rows.find(t=>t.id===0);
   if(!h||!s)return r;
   // A missing measurement must not silently change the other line by
   // redistributing a previous manual split. Independent OIII can proceed.
   if(!h.ok||!s.ok){
      if(!keepPair&&p.redMode===0&&p.redSII==null)return r;
      for(let t of [s,h])if(t.ok){
         t.ok=false;t.reason=tr("paire incomplète","incomplete pair");r.count--;
         for(let key of ["Amount","Floor","Fine"])delete r.values[nbLineKey[t.id]+key];
      }
      r.redIssue=tr("Gains rouges conservés. Vérifier le signal, le fond et la méthode de fusion.",
                    "Red gains kept. Check the signal, sky settings and blend mode.");
      return r;
   }
   let split=nbRedProposal(p,h.gain,s.gain);

   r.values.redSII=null;
   if(p.redMode===0)return r; // identical to the automatic test12 estimate
   let f=split/100;
   // Hold the sum of representative injected signals at the test12 target,
   // keeping both per-line noise and highlight ceilings.
   let total=(h.gain*h.signal+s.gain*s.signal)/((1-f)*h.signal+f*s.signal);
   total=Math.min(total,h.ceiling/(1-f),f>0?s.ceiling/f:Infinity);
   function set(t,gain){
      t.amount=Math.floor(1000*gain+1e-8)/10;
      r.values[nbLineKey[t.id]+"Amount"]=t.amount;
   }
   set(h,total*(1-f));set(s,total*f);
   if(h.amount<=0||s.amount<=0){
      r.redIssue=tr("Gain trop faible. Réglages rouges conservés.","Gain too low. Red settings retained.");
      delete r.values.redSII;
      for(let t of [s,h]){
         t.ok=false;t.reason=tr("gain trop faible","gain too low");r.count--;
         for(let key of ["Amount","Floor","Fine"])delete r.values[nbLineKey[t.id]+key];
      }
   }
   return r;
}


function nbNaturalFactors(p,i){
   if(i===2)return [0,p.oiiiGreen/100,(100-p.oiiiGreen)/100];
   return i===1?[1,0,p.haBeta/100]:[1,0,0];
}
function nbViewLine(i){return i>=2&&i<=4?i-2:i>=9&&i<=11?i-9:i>=12&&i<=14?i-12:-1;}
function nbChannelWeights(p,i){
   if(nbNatural(p)){
      if(i===0||i===1){
         // Scale the two red weights only, after the split. Keep the estimator,
         // the individual sliders, Hβ in blue and the input RGB independent.
         let red=nbRedGains(p);
         let r=(i===1?red.ha:red.sii)*p.haGlobal/10000;
         let b=i===1?nbHbBase(p)*p.haBeta/100*p.haGlobal/10000:0;
         return [r*(p.redGlobal/100),0,b];
      }
      // Scale only the OIII line, never the RGB channels themselves. Hβ
      // reaches blue through the Hα branch above. Keep test14 precision at 100%.
      const oxygen=p.oiiiGlobal/100;
      return nbNaturalFactors(p,i).map(f=>f*p.oiiiAmount*p.haGlobal/10000*oxygen);
   }
   return p.weights[i].map(x=>(x/100)*(p.globalNB/100));
}
// The descending side of the toe is below the median and contributes zero.
// Between the floor and the fixed pivot the Akima tangents are
// q²/(2q-1) and 1, with q = pivot/span. Above it the curve is identity.
// This closed form avoids running an image process for each slider movement.
function nbHaTransfer(src,p,level=nbFloor(p,src.line)){
   const sky=src.originalMedian,pivot=Math.min(2*sky,.5),floor=Math.min(pivot,sky*level);
   const span=pivot-floor,q=span>0?pivot/span:1;
   return {natural:true,sky:sky,pivot:pivot,floor:floor,span:span,slope:q/(2-1/q)};
}
function nbHaSignal(x,t){
   x=clamp01(x);
   if(x<=t.sky||x<=t.floor)return 0;
   if(x<t.pivot&&t.span>0){
      const u=(x-t.floor)/t.span,v=1-u;
      x=Math.fround(t.pivot*u*u*(3-2*u)+t.span*u*v*(v*t.slope-u));
   }
   return Math.max(0,x-t.sky);
}
function nbLinked(i){return nbP.kind[i]==2;}
function nbStamp(v){return [v.id,v.historyIndex,v.image.width,v.image.height];}
function nbInputs(d){
   let base=findView(nbP.ids[0]),mask=findView(nbP.ids[4]),mono=d.host.mono;
   if(!base||!supportedSourceImage(base.image)||!base.image.isColor)
      throw Error(nbP.linearRGB?tr("Choisir une image RGB linéaire.","Select a linear RGB image."):
         tr("Choisir une image RGB déjà étirée.","Select a stretched RGB image."));
   let W=base.image.width,H=base.image.height,lines=nbLinesUsed(),signature=[nbStamp(base),nbP.size,nbNatural(nbP)];
   if(!lines.length)throw Error(tr("Choisir et cocher au moins une raie parmi Hα, OIII et SII.","Select and enable at least one of Hα, OIII and SII."));
   function check(v,name){
      if(!ctMono(v))throw Error(name+tr(" · Choisir une couche monochrome."," · Select a monochrome layer."));
      if(v.image.width!==W||v.image.height!==H)throw Error(name+tr(" · Dimensions différentes du RGB. Aligner et recadrer."," · Different size from RGB. Register and crop."));
   }
   if(nbP.ids[4]){check(mask,tr("Masque","Mask"));signature.push(nbStamp(mask));}
   let rows=lines.map(i=>{
      if(nbP.linearRGB&&nbP.kind[i]==1)
         throw Error(nbLines[i]+tr(" · Raie étirée incompatible. Choisir une source linéaire ou Continuum AIP."," · Stretched input incompatible. Use linear data or AIP Continuum."));
      if(!nbLinked(i)){
         let view=findView(nbP.ids[i+1]);check(view,nbLines[i]);
         signature.push([i,nbP.kind[i],nbStamp(view)]);
         return {line:i,view:view,channel:0,linear:!nbP.kind[i]};
      }
      let s=P.continuum[i];
      if(!s.selected||!findView(P.ids[i])||s.needGB||s.needRed||!(s.percent>0))
         throw Error(nbLines[i]+tr(" · Cocher la raie et régler k dans Retrait du continuum."," · Enable the line and set k in Continuum subtraction."));
      let pair=ctAttachSurface(continuumPair(i),mono,null,true);
      check(pair.planes[0].view,nbLines[i]);
      signature.push([i,2,pair.planes.map(p=>nbStamp(p.view)),pair.w,pair.percent,pair.c,pair.mode,pair.field,pair.fallback,
         pair.background,pair.preserve,pair.matchStars,ctSignature(i)]);
      return {line:i,view:pair.planes[0].view,linear:true,linked:true};
   });
   let sourceKey=JSON.stringify(signature);
   return {base:base,mask:mask,W:W,H:H,rows:rows,sourceKey:sourceKey,
      key:JSON.stringify([sourceKey,lines.map(i=>nbSigma(nbP,i))])};
}
function nbAbort(){
   if(console.abortRequested)throw Error(tr("Traitement interrompu.","Processing cancelled."));
}
function nbKernel(sigma){
   if(sigma<=0)return null;
   let r=Math.ceil(3*sigma),v=[],sum=0;
   for(let j=-r;j<=r;j++){let w=Math.exp(-.5*j*j/(sigma*sigma));v.push(w);sum+=w;}
   return {radius:r,weights:new Vector(v.map(w=>w/sum))};
}
function nbPlane(src,area){
   let n=area.width*area.height,out=new Float32Array(n);
   if(!src.stage){
      src.view.image.getSamples(out,area,src.channel||0);
   }else{
      let t=src.stage,b=continuumBlock(t.pair,area,n,t.match);
      for(let j=0;j<n;j++)
         out[j]=(adjustedContinuumValue(b.corrected[j],t.background,b.original[j],b.localK,j)+t.transform.addition)*t.transform.scale;
   }
   for(let j=0;j<n;j++)if(!Number.isFinite(out[j]))throw Error(src.view.id+tr(" · Pixel non valide."," · Invalid pixel."));
   if(src.natural)for(let j=0;j<n;j++)out[j]=clamp01(out[j]);
   return out;
}
// Use native pixel units for smoothing. The halo also covers ROI and strip boundaries.
function nbFiltered(src,a,k,W,H,observe=null){
   if(!k){
      let samples=nbPlane(src,a);
      if(observe)observe(samples);
      return samples;
   }
   let r=k.radius,pad=new Rect(Math.max(0,a.x0-r),Math.max(0,a.y0-r),Math.min(W,a.x1+r),Math.min(H,a.y1+r));
   let data=nbPlane(src,pad);
   // The optional observer only runs on full-width strips. Exclude the
   // convolution halo to count each original pixel exactly once.
   if(observe)observe(data.subarray((a.y0-pad.y0)*W,(a.y1-pad.y0)*W));
   let im=new Image(pad.width,pad.height,1,ColorSpace.Gray,32,PixelSampleType.Float);
   try{
      im.setSamples(data,new Rect(0,0,pad.width,pad.height),0);im.convolveSeparable(k.weights,k.weights);
      let out=new Float32Array(a.width*a.height);
      im.getSamples(out,new Rect(a.x0-pad.x0,a.y0-pad.y0,a.x1-pad.x0,a.y1-pad.y0),0);
      return out;
   }finally{im.free();}
}
function nbRobust(a){
   let q=sampledPercentiles(a,[.1,.5,.995,.998]),m=q[1];
   return {lo:q[0],median:m,hi:q[2],white:q[3],mad:sampledPercentiles(Float64Array.from(a,x=>Math.abs(x-m)),[.5])[0]*1.4826};
}
function nbCollect(d,cache,src,k,observe=null){
   let W=cache.W,H=cache.H,step=cache.step,ww=cache.ww,wh=cache.wh;
   const broadband=src.view===cache.base&&src.line===undefined;
   let low=0,high=1;
   let sample=[],noise=[],acc=new Float64Array(ww*wh),stride=Math.max(1,Math.ceil(Math.sqrt(W*H/60000)));
   for(let y0=0;y0<H;y0+=BLOCK_ROWS){
      let end=Math.min(H,y0+BLOCK_ROWS),area=new Rect(0,y0,W,end),buf=nbFiltered(src,area,k,W,H,observe);
      for(let y=y0;y<end;y++){
         let off=(y-y0)*W,row=Math.floor(y/step)*ww;
         if(y%stride==0)for(let x=0;x<W;x+=stride){
            let j=off+x;sample.push(buf[j]);
            if(src.line!==undefined){
               let sep=k?2*k.radius+1:1;
               if(x+sep<W)noise.push(buf[j]-buf[j+sep]);
               else if(x>=sep)noise.push(buf[j-sep]-buf[j]);
               else if(y+1<end)noise.push(buf[j]-buf[j+W]);
            }
         }
         for(let x=0;x<W;x++){
            let v=buf[off+x];acc[row+Math.floor(x/step)]+=v;
            if(broadband){if(v<low)low=v;if(v>high)high=v;}
         }
      }
      if(y0%(BLOCK_ROWS*4)==0){CoreApplication.processEvents();nbAbort();}
   }
   let reduced=new Float32Array(ww*wh);
   for(let y=0;y<wh;y++)for(let x=0;x<ww;x++)
      reduced[y*ww+x]=acc[y*ww+x]/(Math.min(step,W-x*step)*Math.min(step,H-y*step));
   let stats=nbRobust(sample);stats.sigma=noise.length?nbRobust(noise).mad/Math.SQRT2:0;
   if(broadband){cache.low=Math.min(low,cache.low||0);cache.high=Math.max(high,cache.high||1);}
   src.stats=stats;src.sample=sample;return reduced;
}
// Streaming median of the exact float32 pixels that would be written by
// the continuum tab. Nonnegative IEEE 754 values sort in unsigned bit order.
// The first pass finds the upper 16 bits of the two central ranks. The
// second refines only those bins while building the smoothed preview.
function nbLinkedHa(d,cache,src){
   const size=65536,count=cache.W*cache.H,coarse=new Float64Array(size);
   function rank(hist,i){
      for(let j=0;j<size;j++){
         if(i<hist[j])return {index:j,offset:i};
         i-=hist[j];
      }
      throw Error(tr("Médiane de la raie indisponible.","Line median unavailable."));
   }
   function bits(a){return new Uint32Array(a.buffer,a.byteOffset,a.length);}
   let raw={view:src.view,line:src.line,stage:src.stage,natural:true};
   src.rawPlane=nbCollect(d,cache,raw,null,a=>{
      let b=bits(a);
      for(let v of b)coarse[(v&0x7fffffff)>>>16]++;
   });
   const left=rank(coarse,Math.floor((count-1)/2)),right=rank(coarse,Math.floor(count/2));
   const lo=new Float64Array(size),hi=left.index===right.index?lo:new Float64Array(size);
   src.plane=nbCollect(d,cache,src,src.kernel,a=>{
      let b=bits(a);
      for(let v of b){
         let j=(v&0x7fffffff)>>>16;
         if(j===left.index)lo[v&65535]++;
         else if(j===right.index)hi[v&65535]++;
      }
   });
   function sample(r,hist){
      let code=r.index*size+rank(hist,r.offset).index;
      return new Float32Array(new Uint32Array([code]).buffer)[0];
   }
   src.originalMedian=(sample(left,lo)+sample(right,hi))/2;
}

function nbPrepare(d,cache,previous=null){
   if(previous&&previous.sourceKey===cache.sourceKey){
      // Build a fresh list first so cancelling a convolution leaves the old
      // frame and all its measurements intact.
      const next={...previous,key:cache.key,kernel:nbKernel(nbP.smooth)};
      next.rows=previous.rows.map(old=>{
         const sigma=nbSigma(nbP,old.line);
         if(old.sigma===sigma)return old;
         d.status.text=tr("Lissage · ","Smoothing · ")+nbLines[old.line];
         let row={...old,sigma:sigma,kernel:nbKernel(sigma)};
         row.plane=nbCollect(d,next,row,row.kernel);
         return row;
      });
      return next;
   }
   let linked=cache.rows.filter(s=>s.linked);
   if(linked.length){
      d.status.text=tr("Calcul du continuum AIP sur les couches choisies…","Preparing AIP continuum on the selected layers…");
      let stages=renderContinuumLayers(d.host.mono,linked.map(s=>s.line),true);
      linked.forEach((s,j)=>s.stage=stages[j]);
   }
   cache.step=Math.max(1,Math.ceil(Math.max(cache.W,cache.H)/nbSizes[nbP.size]));
   cache.ww=Math.ceil(cache.W/cache.step);cache.wh=Math.ceil(cache.H/cache.step);
   cache.kernel=nbKernel(nbP.smooth);
   cache.channels=[0,1,2].map(channel=>({channel:channel,view:cache.base}));
   cache.rgb=cache.channels.map(o=>{d.status.text="RGB · "+rgbLabel(o.channel);return nbCollect(d,cache,o,null);});
   if(cache.mask){
      let layer={view:cache.mask};
      cache.alpha=nbCollect(d,cache,layer,null);cache.maskSample=layer.sample;
   }
   for(let src of cache.rows){
      d.status.text=nbLines[src.line]+" · "+src.view.id;
      src.natural=nbNatural(nbP);
      src.sigma=nbSigma(nbP,src.line);
      src.kernel=nbP.individual||src.natural?nbKernel(src.sigma):cache.kernel;
      if(src.natural){
         if(src.stage){nbLinkedHa(d,cache,src);continue;}
         src.originalMedian=clamp01(src.view.image.median(new Rect(0,0,cache.W,cache.H),0,0));
         if(!Number.isFinite(src.originalMedian))throw Error(tr("Médiane de la raie invalide.","Invalid line median."));
      }
      src.plane=nbCollect(d,cache,src,src.kernel);
   }
   return cache;
}
function nbTransfer(src,p){
   let stats=src.stats,sky=p.gate?stats.median:0,t=p.gate?p.threshold*stats.sigma:0;
   let white=stats.white-sky;
   if(white<1e-8)white=src.sample.reduce((max,x)=>Math.max(max,x-sky),0);
   let mid=src.linear&&white>1e-8?mtfParameterForTarget(p.target/100,white):.5;
   return {sky:sky,threshold:t,width:t*p.soft/100,mid:mid,linear:src.linear,gate:p.gate};
}
function nbGate(x,t){
   if(!t.gate)return 1;
   if(x<=0)return 0;
   if(t.width<=0)return x>t.threshold?1:0;
   let v=clamp01((x-t.threshold+t.width)/(2*t.width));
   return v*v*(3-2*v);
}
function nbSignal(x,t){return t.linear?mtf(t.mid,x):clamp01(x);}
function nbLevels(src,t,cache,mode){
   if(!mode)return [0,1,2].map(()=>[1,0]);
   // Compare on common positions with detectable emission. Keep the sky
   // outside the gate, including when a channel has a positive offset.
   let a=[],b=[[],[],[]];
   for(let i=0;i<src.sample.length;i++){
      let x=src.sample[i]-t.sky;
      if(nbGate(x,t)<.5||x<=0)continue;
      a.push(nbSignal(x,t));
      for(let c=0;c<3;c++)b[c].push(cache.channels[c].sample[i]);
   }
   if(a.length<8){t.sparse=true;return [0,1,2].map(()=>[1,0]);}
   let s=nbRobust(a);
   return b.map(values=>{
      let target=nbRobust(values),scale=1;
      if(mode==2&&s.mad>1e-9)scale=target.mad/s.mad;
      if(mode==3&&s.hi-s.lo>1e-9)scale=(target.hi-target.lo)/(s.hi-s.lo);
      scale=clamp(scale,.05,20);
      let shift=mode==3?target.lo-scale*s.lo:target.median-scale*s.median;
      return [scale,shift];
   });
}

// All coefficients below are fixed for the full frame. Do not apply a
// per-pixel threshold, MTF, highlight roll-off or truncation in linear mode.
function nbLinearLevels(src,cache,p){
   let s=src.stats,kind=p.linearMatch;
   return cache.channels.map(channel=>{
      if(!kind)return [1,0];
      let target=channel.stats,scale=1;
      if(kind==2&&s.mad>1e-12&&target.mad>0)scale=target.mad/s.mad;
      if(kind==3&&s.hi-s.lo>1e-12&&target.hi>target.lo)scale=(target.hi-target.lo)/(s.hi-s.lo);
      // An additive emission layer has zero background. An averaged one
      // is put on the broadband channel's baseline before weighting.
      return [scale,(p.linearMean?target.median:0)-scale*s.median];
   });
}
function nbLinearMerge(plan,block,view){
   const base=block.rgb,p=plan.p,n=base[0].length;
   if(view==1)return {rgb:base,clipped:0};
   let rgb=base.map(a=>new Float32Array(a)),lo=Infinity,hi=-Infinity,count=0;
   let line=view>=2&&view<=4,selected=line?plan.parts.findIndex(t=>t.src.line==view-2):-1;
   let sums=[0,0,0];
   for(let t of plan.parts)for(let c=0;c<3;c++)sums[c]+=t.w[c];
   for(let i=0;i<n;++i){
      let alpha=block.alpha?clamp01(block.alpha[i]):1;
      if(block.alpha&&p.invert)alpha=1-alpha;
      if(line){
         let v=selected>=0?block.planes[selected][i]*alpha:0;
         rgb[0][i]=rgb[1][i]=rgb[2][i]=v;continue;
      }
      let above=false,below=false;
      for(let c=0;c<3;c++){
         let b=base[c][i],v=b;
         if(sums[c]&&alpha){
            let sum=0;
            for(let r=0;r<plan.parts.length;r++){
               let t=plan.parts[r],w=t.w[c],fit=t.map[c];
               if(w)sum+=w*(fit[0]*block.planes[r][i]+fit[1]);
            }
            let mixed=(b+sum)/(p.linearMean?1+sums[c]:1);
            v=Math.fround(b+alpha*(mixed-b));
            if(!Number.isFinite(v))throw Error(tr("Valeur RGB linéaire non valide.","Invalid linear RGB value."));
         }
         if(v>hi)hi=v;if(v<lo)lo=v;
         if(v>1)above=true;if(v<0)below=true;
         rgb[c][i]=view==5?Math.abs(v-b):v;
      }
      if(above||below)count++;
      if(view==6){rgb[0][i]=above?1:0;rgb[1][i]=rgb[2][i]=below?1:0;}
   }
   return {rgb:rgb,clipped:count,minimum:lo,maximum:hi};
}
function nbRange(p,lo,hi){
   return nbLinearMatrix(p)&&p.normalize&&p.globalNB>0?normalizationForExport(lo,hi):{applied:false,addition:0,scale:1};
}
// Natural Ha follows the linked display of CombineHaToRGB: average the
// three channel medians and shadow estimates. A single reusable native
// plane bounds memory. It contains only the reduced preview, never a tile.
function nbHaScreen(rgb,prefs){
   const n=rgb[0].length,link=prefs.stfLink/100;
   let plane=new Image(n,1,1,ColorSpace.Gray,32,PixelSampleType.Float);
   let stats;
   try{
      stats=rgb.map(buf=>{
         plane.setSamples(buf,new Rect(0,0,n,1),0);
         const median=plane.median(),mad=plane.MAD(median);
         return {median:median,shadow:mad>0?median-2.8*1.4826*mad:0};
      });
   }finally{plane.free();}
   const shared=key=>stats.reduce((v,s)=>v+s[key],0)/3;
   const sky=shared("median"),black=shared("shadow");
   return stats.map((s,c)=>{
      let median=link*sky+(1-link)*s.median;
      let c0=clamp(link*black+(1-link)*s.shadow,0,1-1e-6);
      if(!Number.isFinite(median)||median<=0){
         // Starless or masked data can have a zero background.
         let positive=[];
         for(let a of (link===1?rgb:[rgb[c]])){
            let stride=Math.max(1,Math.floor(a.length/16384));
            for(let i=0;i<a.length;i+=stride)if(a[i]>0)positive.push(a[i]);
         }
         if(!positive.length)return {m:.5,c0:0};
         median=sampledPercentiles(positive,[.5])[0];c0=0;
      }
      if(!Number.isFinite(c0)||c0>=median)c0=0;
      return {c0:Math.fround(c0),m:Math.fround(clamp(mtf(prefs.stfMedian,median-c0),1e-6,1-1e-6))};
   });
}
// Estimate display statistics on the whole reduced frame, never a local
// tile. A fixed sample bound avoids quantizing faint linear data to 16 bits.
function nbScreen(p,rgb,transform,diagnostic=false){
   const prefs=nbDisplayPrefs(p);
   if(!p.linearRGB||!prefs.stf)return null;
   if(nbNatural(p)&&!diagnostic)return nbHaScreen(rgb,prefs);
   let n=rgb[0].length,N=Math.min(16384,n),samples=[[],[],[]],all=[];
   for(let c=0;c<3;c++)for(let i=0;i<N;i++){
      let x=(rgb[c][Math.floor((i+.5)*n/N)]+transform.addition)*transform.scale;
      samples[c].push(x);all.push(x);
   }
   function stats(a){
      let median=sampledPercentiles(a,[.5])[0];
      let mad=sampledPercentiles(a.map(x=>Math.abs(x-median)),[.5])[0];
      return {median:median,mad:mad};
   }
   let pooled=stats(all),f=diagnostic?1:prefs.stfLink/100;
   return samples.map(a=>{
      let own=f==1?pooled:stats(a);
      let median=f*pooled.median+(1-f)*own.median,mad=f*pooled.mad+(1-f)*own.mad;
      let c0=clamp01(median-2.8*1.4826*mad),target=prefs.stfMedian;
      if(c0>=median-1e-8)c0=0;
      // Sparse differences can have exactly zero background.
      if(median<=1e-8){
         let positive=(f==1?all:a).filter(x=>x>1e-8);
         if(!positive.length)return {c0:0,m:.5};
         median=sampledPercentiles(positive,[.5])[0];
      }
      c0=Math.fround(Math.min(c0,1-1e-6));
      return {c0:c0,m:Math.fround(mtfParameterForTarget(target,(median-c0)/(1-c0)))};
   });
}
function nbDisplay(p,result,mode,range=null){
   if(!p.linearRGB||mode==6)return null;
   let transform=range||nbRange(p,mode===0?result.minimum:0,mode===0?result.maximum:1);
   return {transform:transform,stf:nbScreen(p,result.rgb,transform,mode>=2)};
}

// RGB + NB: a conservative, editable rendering suggestion. It measures the
// native sampling grid already collected for the actual mix, not the bitmap,
// the STF or the selected 1:1 rectangle. No auto action on slider changes.
function nbEstimateLinear(plan){
   const p=plan.p,cache=plan.cache;
   if(!nbLinearMatrix(p))throw Error(tr("Sélectionner Mixage libre avec un RGB linéaire.","Select Custom mix with linear RGB."));
   const stride=Math.max(1,Math.ceil(Math.sqrt(cache.W*cache.H/60000)));
   const width=Math.ceil(cache.W/stride),height=Math.ceil(cache.H/stride);
   const length=width*height,cols=cache.channels,mask=cache.maskSample;
   const alpha=new Float32Array(length),use=[],centres=[];
   const report={rows:[],count:0,weights:p.weights.map(a=>a.slice()),measured:0};
   for(let i=0;i<length;i++){
      let m=mask?clamp01(mask[i]):1;
      if(mask&&p.invert)m=1-m;
      if(m<.05||cols[0].sample[i]>=1||cols[1].sample[i]>=1||cols[2].sample[i]>=1)continue;
      alpha[i]=m;use.push(i);
   }
   for(let i of use){
      if(i<width||i>=length-width||i%width===0||i%width===width-1)continue;
      if(alpha[i-1]&&alpha[i+1]&&alpha[i-width]&&alpha[i+width])centres.push(i);
   }
   report.measured=centres.length;
   if(centres.length<64){
      report.issue=tr("Trop peu de points utilisables. Vérifier le masque et la saturation.","Too few usable samples. Check mask and saturation.");
      return report;
   }
   // Median of a five-point cross limits hot pixels and isolated stellar
   // peaks. This filtering affects only the estimate, never the source.
   function contrast(src,line){
      const a=src.sample,sky=src.stats.median;
      let values=[],tmp=[0,0,0,0,0],support=0;
      const floor=Math.max(1e-12,3*src.stats.sigma);
      for(let i of centres){
         if(line&&a[i]>=1)continue;
         tmp[0]=a[i];tmp[1]=a[i-1];tmp[2]=a[i+1];tmp[3]=a[i-width];tmp[4]=a[i+width];
         tmp.sort((a,b)=>a-b);
         let signal=tmp[2]-sky;
         if(signal>floor)support++;
         values.push(signal);
      }
      if(values.length<64)return 0;
      if(line&&support<Math.max(8,Math.ceil(values.length*.003)))return 0;
      let q=sampledPercentiles(values,[.98,.997]);
      // Avoid isolated peaks but still allow small emission regions.
      let high=Math.max(q[0],.5*q[1]);
      return high>1e-12?high:0;
   }
   let rgb=cols.map(s=>contrast(s,false));
   if(!rgb.some(x=>x>0)){
      report.issue=tr("Contraste RGB insuffisant pour proposer un dosage.","Insufficient RGB contrast for an estimate.");
      return report;
   }
   for(let part of plan.parts){
      let s=part.src,signal=contrast(s,true),noise=s.stats.sigma;
      let ratio=signal/Math.max(noise,1e-15);
      // Reliability tends to one at high contrast and to zero near noise.
      let quality=ratio>2?1-36/(ratio*ratio+32):0;
      let row={id:s.line,part:part,signal:signal,quality:quality,noise:noise,raw:[0,0,0],weights:[0,0,0]};
      report.rows.push(row);
      nbAbort();
   }
   // The targets are artistic defaults, not photometric line ratios.
   // Red lines share one contrast allowance. The OIII targets are measured
   // separately against green and blue. The levels map includes any gain.
   for(let c=0;c<3;c++){
      let rows=report.rows.filter(t=>t.quality>0&&(c===0?t.id!==2:t.id===2));
      if(!rows.length||!(rgb[c]>0))continue;
      let share=rows.reduce((total,t)=>total+t.quality,0);
      let target=[.35,.20,.30][c]*rgb[c];
      for(let t of rows){
         let gain=t.part.map[c][0],budget=target*t.quality*t.quality/share;
         let w=budget/(gain*t.signal);
         if(!Number.isFinite(w)||w<=0)continue;
         // Keep noise contribution small even when a line is very faint.
         if(t.noise>0)w=Math.min(w,.06*rgb[c]/(gain*t.noise));
         t.raw[c]=Math.min(2,w);
      }
      // For a weighted mean solve for the actual output fractions before
      // converting them back to slider weights. Retain at least half the RGB.
      let sum=rows.reduce((total,t)=>total+t.raw[c],0);
      if(!sum)continue;
      let factor=p.linearMean?Math.min(1,.5/sum):1;
      // Guard against a common pedestal in raw levels. A small fraction
      // of extreme samples is left to the existing full-frame range check.
      if(p.linearMatch===0){
         let delta=0,base=cols[c].stats.median;
         for(let t of rows)delta+=t.raw[c]*(t.part.src.stats.median-(p.linearMean?base:0));
         if(Math.abs(delta)>0)factor=Math.min(factor,.30*Math.max(Math.abs(base),rgb[c])/Math.abs(delta));
      }
      let limits=[];
      for(let i of use){
         let b=cols[c].sample[i],delta=0;
         if(b<0||b>=1)continue;
         for(let t of rows){
            let fit=t.part.map[c],v=fit[0]*t.part.src.sample[i]+fit[1];
            delta+=t.raw[c]*(v-(p.linearMean?b:0));
         }
         delta*=alpha[i];
         if(delta>0)limits.push((1-b)/delta);
         else if(delta<0&&b>0)limits.push(b/(-delta));
      }
      if(limits.length)factor=Math.min(factor,.98*sampledPercentiles(limits,[.001])[0]);
      let denominator=p.linearMean?1-factor*sum:1;
      for(let t of rows)t.weights[c]=Math.round(1000*clamp(t.raw[c]*factor/denominator,0,2))/10;
   }
   for(let t of report.rows){
      t.ok=t.weights.some(x=>x>0);
      if(t.ok){report.weights[t.id]=t.weights.slice();report.count++;}
      // Do not retain source buffers in the dialog's undo record.
      delete t.part;delete t.raw;
   }
   return report;
}


// Fit a black point in the *existing* natural curve. The control is not a
// sigma multiplier. Find the setting whose positive response begins near
// sky + 2 sigma, bounded to preserve most of the measured signal.
function nbFitFloor(src,p,noise,excess){
   const sky=src.originalMedian,pivot=Math.min(2*sky,.5);
   if(!p[nbLineKey[src.line]+"Curve"]||!(sky>0&&pivot>sky))return null;
   const offset=Math.min(2*noise,.20*excess,.90*(pivot-sky));
   if(offset<=0)return 0;
   let a=0,b=Math.min(2,pivot/sky);
   for(let j=0;j<23;++j){
      let m=(a+b)*.5;
      if(nbHaSignal(sky+offset,nbHaTransfer(src,p,m))>0)a=m;
      else b=m;
   }
   return Math.round((a+b)*.5e6)/1e6;
}
function nbFitRead(p,lines){
   let result={};
   for(let i of lines)for(let suffix of ["Amount","Floor","Fine"]){
      let k=nbLineKey[i]+suffix;result[k]=p[k];
   }
   return result;
}
// A mono line has no intrinsic G/B split. Estimate a rendering choice from
// matched local structure in the original RGB, independent of all mix gains.
// Use the same grid (including ROI origin and mask) as nbEstimateNatural.
function nbEstimateOxygen(plan){
   const {cache:c,p}=plan,src=plan.parts.find(t=>t.src.line===2).src;
   let r={natural:true,oxygenOnly:true,values:{},count:0,measured:0};
   function reject(fr,en){r.issue=tr(fr,en);return r;}
   const o=src.sample,g=c.channels[1].sample,b=c.channels[2].sample,n=o.length;
   const step=Math.max(1,Math.ceil(Math.sqrt(c.W*c.H/60000))),w=Math.ceil(c.W/step),h=Math.ceil(c.H/step);
   const valid=new Uint8Array(n),keep=new Uint8Array(n),centers=[];
   for(let i=0;i<n;++i){
      if(c.maskSample){
         let a=clamp01(c.maskSample[i]);
         if(!((p.invert?1-a:a)>=.05))continue;
      }
      if(Number.isFinite(o[i])&&o[i]<1&&g[i]>=0&&g[i]<1&&b[i]>=0&&b[i]<1)valid[i]=1;
   }
   const line=new Float64Array(n),green=new Float64Array(n),blue=new Float64Array(n);
   const cross=[0,0,0,0,0];
   function median(a,i){
      cross[0]=a[i];cross[1]=a[i-1];cross[2]=a[i+1];cross[3]=a[i-w];cross[4]=a[i+w];
      cross.sort((x,y)=>x-y);return cross[2];
   }
   for(let i=w;i<n-w;++i){
      if(i%w===0||i%w===w-1||!valid[i]||!valid[i-1]||!valid[i+1]||!valid[i-w]||!valid[i+w])continue;
      line[i]=median(o,i);green[i]=median(g,i);blue[i]=median(b,i);
      keep[i]=1;centers.push(i);
   }
   if(centers.length<64)return reject("Trop peu de points. Agrandir la zone ou vérifier le masque.",
                                     "Too few samples. Enlarge the region or check the mask.");
   nbAbort();
   const sky=src.originalMedian,noise=Math.max(3*src.stats.sigma,1e-10);
   const peak=sampledPercentiles(centers.map(i=>line[i]),[.997])[0]-sky;
   if(!(peak>noise))return reject("Signal OIII trop faible. Choisir une zone plus lumineuse.","Weak OIII signal. Select a brighter region.");
   // A symmetric neighbourhood removes constant offsets and linear gradients.
   // Keep one contrast per location, trying a wider radius for diffuse signal.
   function contrast(a,i,d){return a[i]-.25*(a[i-d]+a[i+d]+a[i-w*d]+a[i+w*d]);}
   let vg=[],vb=[],sum=[];
   const radius=Math.min(10,Math.max(1,Math.floor(Math.min(w,h)/8)));
   const radii=radius>3?[3,radius]:[radius],limit=Math.max(noise,.05*peak);
   for(let i of centers){
      if(line[i]<=sky+noise)continue;
      for(let d of radii){
         if(i%w<d||i%w>=w-d||!keep[i-d]||!keep[i+d]||!keep[i-w*d]||!keep[i+w*d])continue;
         const x=contrast(line,i,d);
         if(Math.abs(x)<limit)continue;
         let a=contrast(green,i,d)/x,beta=contrast(blue,i,d)/x;
         vg.push(a);vb.push(beta);sum.push(a+beta);break;
      }
   }
   r.measured=sum.length;
   if(r.measured<24)return reject("Peu de relief en OIII. Élargir la zone ou choisir des filaments.",
                                  "Little OIII structure. Enlarge the region or select filaments.");
   nbAbort();
   // Require robust positive co-variation. Nearby samples are correlated,
   // so cap the support and reject very inconsistent colour estimates.
   const G=nbRobust(vg),B=nbRobust(vb),total=nbRobust(sum);
   const support=Math.sqrt(Math.min(64,r.measured/4));
   const a=Math.max(0,G.median),z=Math.max(0,B.median);
   if(!(total.median>Math.max(1e-8,3*total.mad/support)&&a+z>2*Math.max(G.mad,B.mad)/support))
      return reject("Aucune correspondance fiable dans le RGB. Essayer une zone avec des filaments.",
                    "No reliable match in RGB. Try a region with filaments.");
   r.values.oiiiGreen=Math.round(1000*a/(a+z))/10;r.count=1;
   return r;
}


function nbEstimateNatural(plan,balanceOnly=false,keepPair=false){
   const p=plan.p,cache=plan.cache,cols=cache.channels;
   let report={natural:true,rows:[],measured:0,count:0,values:{}};
   let stride=Math.max(1,Math.ceil(Math.sqrt(cache.W*cache.H/60000)));
   let w=Math.ceil(cache.W/stride),n=cols[0].sample.length;
   let valid=new Uint8Array(n),centers=[];
   for(let i=0;i<n;++i){
      let mask=cache.maskSample?clamp01(cache.maskSample[i]):1;
      if(cache.maskSample&&p.invert)mask=1-mask;
      if(mask>=.05&&cols.every(c=>c.sample[i]>=0&&c.sample[i]<1))valid[i]=1;
   }
   for(let i=w;i<n-w;++i)
      if(i%w>0&&i%w<w-1&&valid[i]&&valid[i-1]&&valid[i+1]&&valid[i-w]&&valid[i+w])centers.push(i);
   report.measured=centers.length;
   if(centers.length<64){
      report.issue=tr("Trop peu de points. Agrandir la zone ou vérifier le masque.","Too few samples. Enlarge the area or check the mask.");
      return report;
   }
   // Median of a cross suppresses isolated hot pixels and most star cores.
   function robust(a){
      let data=[],t=[0,0,0,0,0];
      for(let j of centers){
         if(a[j]>=1||!Number.isFinite(a[j]))continue;
         t[0]=a[j];t[1]=a[j-w];t[2]=a[j+w];t[3]=a[j-1];t[4]=a[j+1];
         t.sort((x,y)=>x-y);data.push(t[2]);
      }
      return data;
   }
   function upper(q,base){return Math.max(q[1]-base,.5*(q[2]-base),0);}
   const rgb=balanceOnly?null:cols.map(c=>{
      let q=sampledPercentiles(robust(c.sample),[.5,.98,.997]);
      return {base:q[0],contrast:upper(q,q[0])};
   });
   for(let t of plan.parts){
      nbAbort();
      let src=t.src,i=src.line,id=nbLineKey[i],sky=src.originalMedian;
      let a=robust(src.sample),noise=src.stats.sigma;
      let row={id:i,ok:false,noise:noise,quality:0,signal:0,
         reason:tr("signal faible","weak signal")};
      report.rows.push(row);
      if(a.length<64||!Number.isFinite(noise))continue;
      let q=sampledPercentiles(a,[.5,.98,.997]);
      let excess=upper(q,sky),minimum=Math.max(3*noise,1e-12);
      if(excess<=minimum||a.filter(x=>x>sky+minimum).length<Math.max(8,Math.ceil(.003*a.length)))continue;
      let level=balanceOnly?null:nbFitFloor(src,p,noise,excess);
      let transfer=nbHaTransfer(src,p,level===null?nbFloor(p,i):level);
      let signal=nbHaSignal(sky+excess,transfer);
      if(!(signal>1e-12))continue;
      let ratio=signal/Math.max(1e-15,noise);
      row.quality=clamp(1-36/(ratio*ratio+32),0,1);
      row.signal=signal;row.floor=level;
      row.reason=tr("contraste RGB faible","low RGB contrast");
   }
   if(balanceOnly)return nbRedRatio(p,report);
   // A conservative visual target, not a photometric flux determination.
   // Red lines share a single allowance. The OIII split and Hβ ratio are
   // user choices. Never change those, the mask, the STF or the master gain.
   const red=report.rows.filter(t=>t.id!==2&&t.quality>0);
   const redTotal=red.reduce((s,t)=>s+t.quality,0);
   for(let row of report.rows){
      if(!(row.quality>0))continue;
      const i=row.id,id=nbLineKey[i],f=nbNaturalFactors(p,i);
      const share=i===2?1:row.quality/redTotal;
      let ratios=[];
      for(let c of (i===2?[1,2]:[0])){
         if(f[c]<=0||rgb[c].contrast<=1e-12)continue;
         let ref=rgb[c],base=ref.base,method=p.haModes[c];
         const target=Math.min(.65*(1-base),ref.contrast*(c===0?.45:.30))*share*row.quality;
         // Solve for a nominal gain at representative signal levels.
         let needed=target;
         if(method===1)needed=target/Math.max(1e-9,1-base);
         if(method===2)needed+=base;
         if(method===3){
            let available=row.signal-base-target;
            if(available<=0)continue;
            needed=target*row.signal/available;
         }
         if(method===4)needed/=Math.max(.05,1-p.protect/100*base);
         ratios.push(needed/(row.signal*f[c]));
      }
      if(!ratios.length)continue;
      let gain=Math.min(10,...ratios),ceiling=10;
      // Limit noise gain and protect the common headroom in additive modes.
      let t=plan.parts.find(t=>t.src.line===i);
      let transfer=nbHaTransfer(t.src,p,row.floor===null?nbFloor(p,i):row.floor);
      for(let c=0;c<3;c++)if(f[c]>0){
         let ref=rgb[c];
         if(row.noise>0&&ref.contrast>0)
            ceiling=Math.min(ceiling,.075*ref.contrast*share/(row.noise*f[c]));
         let limits=[];
         if(p.haModes[c]===3)continue;
         for(let j of centers){
            let v=nbHaSignal(t.src.sample[j],transfer)*f[c];
            if(!(v>0))continue;
            let headroom=(p.haModes[c]===0||p.haModes[c]===4)?1-cols[c].sample[j]:1;
            limits.push(headroom/v);
         }
         if(limits.length)ceiling=Math.min(ceiling,.97*sampledPercentiles(limits,[.001])[0]);
      }
      row.ceiling=ceiling;
      row.gain=gain=Math.min(gain,ceiling);
      row.amount=Math.round(1000*gain)/10;
      row.ok=Number.isFinite(row.amount)&&row.amount>0;
      if(!row.ok){row.reason=tr("marge insuffisante","low headroom");continue;}
      delete row.reason;report.values[id+"Amount"]=row.amount;
      if(row.floor!==null){
         let main=Math.round(1000*row.floor)/1000;
         report.values[id+"Floor"]=main;
         report.values[id+"Fine"]=Math.round(1e6*(row.floor-main))/1e6;
      }
      report.count++;
   }
   return nbRedResult(p,report,keepPair);
}


// Fit from one set of samples. The green/blue ratio is an input to the
// strength limits, whereas red balance needs the newly fitted sky curves.
function nbEstimateAll(plan){
   const oxygen=plan.parts.some(t=>t.src.line===2)?nbEstimateOxygen(plan):null;
   nbAbort();
   const trial=oxygen&&oxygen.count?{...plan,p:{...plan.p,...oxygen.values}}:plan;
   const r=nbEstimateNatural(trial,false,true);
   r.all=true;
   if(r.issue)return r;
   // Reuse the measured signal and quality above each new sky. This is
   // the same ratio as Estimate balance, without reading the ROI again.
   if(nbRedPair(plan.p)&&!r.redIssue){
      const ratio=nbRedRatio(plan.p,{rows:r.rows});
      if(ratio.redIssue)r.redIssue=ratio.redIssue;
      else r.values.redSII=ratio.values.redSII;
   }
   if(oxygen){
      if(oxygen.count&&r.values.oiiiAmount!==undefined)
         r.values.oiiiGreen=oxygen.values.oiiiGreen;
      else r.oxygenIssue=oxygen.issue||tr("Intensité OIII incertaine.","Uncertain OIII strength.");
   }
   return r;
}


// The histogram follows the blended DATA even when the preview shows a
// diagnostic. Never bin the STF bitmap, nor a separately stretched 1:1 tile.
const nbBins=65536;

// Native ROI sampling. Use the same calibrated sources, smoothing halos and
// full-frame continuum coordinates as for rendering. Only the statistics for
// estimating the weights are local. Never install local maps in the renderer.
function nbEstimateArea(plan,area,estimate=nbNatural(plan.p)?nbEstimateNatural:nbEstimateLinear){
   if(!area)return estimate(plan);
   let c=plan.cache,W=area.width,H=area.height;
   if(area.x0<0||area.y0<0||area.x1>c.W||area.y1>c.H||W<1||H<1)
      throw Error(tr("Sélectionner de nouveau la zone 1:1.","Select the 1:1 region again."));
   let sub={W:W,H:H,channels:[],rows:[]},stride=Math.max(1,Math.ceil(Math.sqrt(W*H/60000)));
   function values(source,k){
      let samples=[],noise=[],sep=k?2*k.radius+1:1;
      for(let y0=0;y0<H;y0+=BLOCK_ROWS){
         let end=Math.min(H,y0+BLOCK_ROWS);
         let r=new Rect(area.x0,area.y0+y0,area.x1,area.y0+end);
         let pixels=nbFiltered(source,r,k,c.W,c.H);
         for(let y=y0;y<end;y++)if(y%stride==0)for(let x=0;x<W;x+=stride){
            let j=(y-y0)*W+x;
            samples.push(pixels[j]);
            if(source.line!==undefined){
               if(x+sep<W)noise.push(pixels[j]-pixels[j+sep]);
               else if(x>=sep)noise.push(pixels[j-sep]-pixels[j]);
               else if(y+1<end)noise.push(pixels[j]-pixels[j+W]);
            }
         }
         if(y0%(4*BLOCK_ROWS)==0){CoreApplication.processEvents();nbAbort();}
      }
      let stats=nbRobust(samples);
      stats.sigma=noise.length?nbRobust(noise).mad/Math.SQRT2:0;
      return {line:source.line,originalMedian:source.originalMedian,stats:stats,sample:samples};
   }
   sub.channels=c.channels.map(s=>values(s,null));
   if(c.mask)sub.maskSample=values({view:c.mask},null).sample;
   let parts=plan.parts.map(t=>({src:values(t.src,t.src.kernel),map:t.map}));
   let report=estimate({cache:sub,p:plan.p,parts:parts});
   report.area=[area.x0,area.y0,W,H];
   return report;
}
// Capture actual screen parameters. These are never used by nbMerge.
function nbSourceDisplay(plan){
   let p=plan.p,prefs=nbDisplayPrefs(p);
   if(!p.linearRGB||!prefs.stf)return null;
   let key=prefs.stfMedian+"/"+prefs.stfLink,c=plan.cache;
   if(c.screenKey!==key){
      c.sourceScreen=nbScreen(p,nbNatural(p)?c.rgb:c.channels.map(ch=>ch.sample),{addition:0,scale:1});
      c.screenKey=key;
   }
   return c.sourceScreen;
}
function nbResultDisplay(plan,result,mode,range=null){
   let p=plan.p;
   if(mode>=6||!p.linearRGB)return null;
   const prefs=nbDisplayPrefs(p);
   if(mode>=2||!prefs.stf||prefs.stfMode===0)return nbDisplay(p,result,mode,range);
   let transform=range||nbRange(p,mode===0?result.minimum:0,mode===0?result.maximum:1);
   return {transform:transform,stf:prefs.stfMode==2&&prefs.frozen?prefs.frozen:nbSourceDisplay(plan)};
}
// Absolute net change as a fraction of input + change. Zero signal has no
// contribution. This is a relative display metric, not a line-flux fraction.
// For the colour map, average marginal changes over all insertion orders.
// In particular Screen, Lighten and weighted mean are not simple sums.
function nbContribution(plan,block,mode,full){
   const n=block.rgb[0].length,N=plan.parts.length,last=(1<<N)-1;
   let rgb=[0,1,2].map(()=>new Float32Array(n)),total=0,peak=0;
   let palette=[[1,.55,.04],[1,.035,.04],[.06,.52,1]];
   for(let start=0;start<n;start+=32768){
      let end=Math.min(n,start+32768),slice=a=>a.subarray(start,end);
      let base=block.rgb.map(slice),out=full.rgb.map(slice),sets=[];
      sets[0]=base;sets[last]=out;
      if(mode!==8){
         for(let mask=1;mask<last;mask++){
            let active=(_,i)=>(mask&(1<<i))!==0;
            let part={p:plan.p,parts:plan.parts.filter(active)};
            let sub={rgb:base,alpha:block.alpha?slice(block.alpha):null,planes:block.planes.filter(active).map(slice)};
            sets[mask]=nbMerge(part,sub,0).rgb;
         }
      }
      for(let i=0;i<end-start;i++){
         let change=0,input=0;
         for(let c=0;c<3;c++){
            input+=Math.abs(base[c][i]);change+=Math.abs(out[c][i]-base[c][i]);
         }
         if(change===0)continue;
         let rel=change/(input+change),j=start+i;
         total+=rel;peak=Math.max(peak,rel);
         if(mode===8){rgb[0][j]=rgb[1][j]=rgb[2][j]=rel;continue;}
         let r=0,g=0,b=0;
         for(let k=0;k<N;k++){
            let bit=1<<k,power=0;
            for(let c=0;c<3;c++){
               let v=0;
               for(let m=0;m<last;m++)if(!(m&bit)){
                  let weight=(m===0||(m|bit)===last)?1/N:1/6;
                  v+=weight*(sets[m|bit][c][i]-sets[m][c][i]);
               }
               power+=Math.abs(v);
            }
            let color=palette[plan.parts[k].src.line];
            r+=power*color[0];g+=power*color[1];b+=power*color[2];
         }
         let gain=Math.sqrt(rel)/Math.max(r,g,b,1e-30);
         rgb[0][j]=gain*r;rgb[1][j]=gain*g;rgb[2][j]=gain*b;
      }
   }
   return {rgb:rgb,clipped:full.clipped,relative:total/n,peak:peak};
}

// Source, prepared signal, and effective contribution have distinct roles.
// The last view re-evaluates the blend without this line, including the mask.
function nbDiagnostic(d,plan,block,mode,rect=null){
   if(mode<7)return nbMerge(plan,block,mode);
   if(mode<9)return nbContribution(plan,block,mode,nbMerge(plan,block));
   const line=nbViewLine(mode),j=plan.parts.findIndex(t=>t.src.line===line);
   if(j<0)throw Error(tr("Activer la raie à examiner.","Enable the line to inspect."));
   if(mode<12){
      let src=plan.parts[j].src,a=block.planes[j];
      if(src.kernel){
         if(rect)a=nbPlane(src,rect);
         else{
            if(!src.rawPlane)src.rawPlane=nbCollect(d,plan.cache,{line:line,view:src.view,stage:src.stage,natural:src.natural},null);
            a=src.rawPlane;
         }
      }
      return {rgb:[a,a,a],clipped:0};
   }
   let keep=(_,k)=>k!==j;
   let all=nbMerge(plan,block),rest=nbMerge({p:plan.p,parts:plan.parts.filter(keep)},
      {rgb:block.rgb,planes:block.planes.filter(keep),alpha:block.alpha});
   for(let c=0;c<3;c++)for(let i=0;i<all.rgb[c].length;i++)
      all.rgb[c][i]=Math.abs(all.rgb[c][i]-rest.rgb[c][i]);
   return all;
}
function nbInspectLabels(linear){
   let names=[tr("RGB enrichi","Blended RGB"),tr("RGB initial","Input RGB")];
   for(let n of nbLines)names.push(n+tr(" · signal préparé"," · prepared signal"));
   names.push(tr("Différence absolue","Absolute difference"),linear?tr("Hors plage [0,1]","Outside [0,1]"):tr("Nouveaux pixels saturés","Newly saturated pixels"),
      tr("Contribution NB · couleurs","NB contribution · color"),tr("Variation relative NB (%)","Relative NB change (%)"));
   for(let n of nbLines)names.push(n+tr(" · source"," · input"));
   for(let n of nbLines)names.push(n+tr(" · apport effectif"," · effective change"));
   return names;
}

function nbHistKey(c,p){
   return JSON.stringify([c.key,c.rows.map(s=>nbSigma(p,s.line)),p.weights,p.globalNB,p.invert,p.linearRGB,
      nbLinearMatrix(p)?[p.linearMean,p.linearMatch,p.normalize]:
      nbNatural(p)?[c.rows.map(s=>[nbChannelWeights(p,s.line),nbFloor(p,s.line)]),p.haModes,p.protect]:
      [nbBlends(p),p.match,p.gate,p.threshold,p.soft,p.protect,p.target]]);
}
function nbHistNew(plan,final,low=0,high=1){
   return {key:nbHistKey(plan.cache,plan.p),final:final,low:Math.min(low,plan.cache.low||0),high:Math.max(high,plan.cache.high||1),
      hist:[0,1,2,3].map(()=>new Uint32Array(nbBins)),before:[0,1,2,3].map(()=>new Uint32Array(nbBins))};
}
function nbHistAdd(h,rgb,transform=null,before=false){
   let a=transform?transform.addition:0,f=transform?transform.scale:1;
   let lower=h.low,m=(nbBins-1)/(h.high-lower),bins=before?h.before:h.hist;
   function bin(x){return Math.min(nbBins-1,Math.max(0,Math.round((x-lower)*m)));}
   for(let i=0;i<rgb[0].length;i++){
      let r=Math.fround((rgb[0][i]+a)*f),g=Math.fround((rgb[1][i]+a)*f),b=Math.fround((rgb[2][i]+a)*f);
      bins[0][bin(r)]++;bins[1][bin(g)]++;bins[2][bin(b)]++;
      bins[3][bin(.2126*r+.7152*g+.0722*b)]++;
   }
}

// Keep the nine editable percentages intact. Scale once when building the
// mix, without quantizing back to slider ticks or capping individual lines.
function nbPlan(cache){
   let p=JSON.parse(JSON.stringify(nbP));
   return {p:p,cache:cache,parts:cache.rows.map(src=>{
      let weights=nbChannelWeights(p,src.line);
      if(nbNatural(p))return {src:src,transfer:nbHaTransfer(src,p),map:[[1,0],[1,0],[1,0]],w:weights};
      if(nbLinearMatrix(p))return {src:src,transfer:{linear:true,stretch:false},map:nbLinearLevels(src,cache,p),w:weights};
      let transfer=nbTransfer(src,p);
      return {src:src,transfer:transfer,map:nbLevels(src,transfer,cache,p.match),w:weights};
   })};
}
function nbBlock(plan,rect){
   let c=plan.cache;
   if(!rect)return {rgb:c.rgb,planes:c.rows.map(s=>s.plane),alpha:c.alpha};
   return {rgb:c.channels.map(s=>nbPlane(s,rect)),planes:c.rows.map(s=>nbFiltered(s,rect,s.kernel,c.W,c.H)),
      alpha:c.mask?nbPlane({view:c.mask},rect):null};
}
// Commutative accumulation across SII, Ha and OIII. The mask is applied once
// to the RGB difference. All modes preserve the input at zero weight.
function nbMerge(plan,block,view=0){
   if(nbLinearMatrix(plan.p))return nbLinearMerge(plan,block,view);
   let p=plan.p,base=block.rgb,n=base[0].length,parts=plan.parts;
   let rgb=base.map(a=>new Float32Array(a)),hit=new Uint8Array(n),clipped=0;
   if(view==1)return {rgb:base,clipped:0};
   let signals=new Float64Array(3),gates=new Float64Array(3),methods=nbBlends(p);
   for(let i=0;i<n;++i){
      let alpha=block.alpha?clamp01(block.alpha[i]):1;
      if(block.alpha&&p.invert)alpha=1-alpha;
      for(let r=0;r<parts.length;r++){
         let t=parts[r].transfer,x=block.planes[r][i]-t.sky;
         if(t.natural){
            signals[r]=nbHaSignal(block.planes[r][i],t);
            gates[r]=signals[r]>0?1:0;
         }else{gates[r]=nbGate(x,t);signals[r]=nbSignal(x,t);}
      }
      if(view>=2&&view<=4){
         let v=0;
         for(let r=0;r<parts.length;r++)if(parts[r].src.line==view-2)v=signals[r]*gates[r];
         rgb[0][i]=rgb[1][i]=rgb[2][i]=v;continue;
      }
      for(let c=0;c<3;c++){
         let b=base[c][i],sum=0,weight=0,screen=1,light=b;
         for(let r=0;r<parts.length;r++){
            let part=parts[r],w=part.w[c]*gates[r];
            if(!(w>0))continue;
            let fit=part.map[c],s=w*clamp01(fit[0]*signals[r]+fit[1]);
            sum+=s;weight+=w;screen*=1-clamp01(s);light=Math.max(light,s);
         }
         if(!weight||!alpha)continue;
         let value;
         switch(methods[c]){
            case 0:value=b+sum;break;
            case 1:value=1-(1-b)*screen;break;
            case 2:value=light;break;
            case 3:value=(b+sum)/(1+weight);break;
            default:{
               let f=p.protect/100;
               value=(1-f)*Math.min(1,b+sum)+f*(b+(1-b)*(1-Math.exp(-sum)));
            }
         }
         let result=b+alpha*(clamp01(value)-b);
         if(!Number.isFinite(result))throw Error(tr("Valeur RGB non valide.","Invalid RGB value."));
         if(Math.fround(result)>=1&&b<1&&!hit[i]){hit[i]=1;clipped++;}
         rgb[c][i]=result;
      }
      if(view==5)for(let c=0;c<3;c++)rgb[c][i]=Math.abs(rgb[c][i]-base[c][i]);
      if(view==6){rgb[0][i]=hit[i];rgb[1][i]=rgb[2][i]=0;}
   }
   return {rgb:rgb,clipped:clipped};
}
function nbBitmap(w,h,rgb,display=null){
   let img=new Image(w,h,3,ColorSpace.RGB,32,PixelSampleType.Float);
   try{
      for(let c=0;c<3;c++){
         let buf=rgb[c];
         if(display){
            let t=display.transform,stf=display.stf&&display.stf[c];
            buf=new Float32Array(w*h);
            for(let i=0;i<buf.length;++i){
               let v=Math.fround((rgb[c][i]+t.addition)*t.scale);
               buf[i]=stf?applySTF(v,stf):clamp01(v);
            }
         }
         img.setSamples(buf,new Rect(0,0,w,h),c);
      }
      return img.render();
   }finally{img.free();}
}

function nbAppliedPercent(x,g){
   // Display/recipe only. Both inputs have one decimal place.
   return Math.round(x*10)*Math.round(g*10)/10000;
}
function nbEffectiveText(line){
   let a=nbP.weights[line].map((x,j)=>{
      let y=nbAppliedPercent(x,nbP.globalNB);
      if(!y)return "";
      let text=y.toFixed(4).replace(/0+$/,"").replace(/\.$/,"");
      return rgbLabel(j)+" "+(P.language=="en"?text:text.replace(".",","))+" %";
   }).filter(Boolean);
   return a.join("   ")||"0 %";
}
function nbRecipe(plan,clipped,transform,stf){
   let p=plan.p,cache=plan.cache;
   let recipe=plan.parts.length===1&&plan.parts[0].src.line===1?"Natural Ha":"Natural mix";
   return {base:cache.base.id,mask:cache.mask?cache.mask.id:null,sourceState:p.linearRGB?"linear RGB":"stretched RGB",settings:p,
      redBalance:nbRedPair(p)?{method:["automatic","commonGain","haPriority"][p.redMode],
         siiPercent:nbRedGains(p).share,haPercent:100-nbRedGains(p).share}:undefined,
      outputState:nbLinearMatrix(p)?"linear":p.linearRGB?(recipe==="Natural Ha"?"unstretched natural Ha":"unstretched natural mix"):"stretched",transform:transform,displaySTF:stf,
      outsideBeforeNormalization:nbLinearMatrix(p)?clipped:undefined,
      preset:nbNatural(p)?recipe:"Matrix",
      fusion:nbLinearMatrix(p)?(p.linearMean?"weighted":"add"):nbBlends(p).map(m=>["add","screen","lighten","weighted","protected"][m]),
      saturatedPixels:nbLinearMatrix(p)?undefined:clipped,
      lines:plan.parts.map(t=>{
         let s=t.src,b=s.stage,a=b&&b.pair;
         return {line:SOURCE_NAMES[s.line],source:s.view.id,transfer:t.transfer,levels:t.map,
            sigmaPixels:s.sigma,appliedWeightsPercent:nbNatural(p)?t.w.map(x=>Math.round(x*1e8)/1e6):p.weights[s.line].map(x=>nbAppliedPercent(x,p.globalNB)),
            continuum:a?{ids:a.planes.map(v=>v.id),k:a.percent/100,field:a.field,fallback:a.fallback,
               modelCoordinates:"pixel centres in [-0.5,0.5], original image",c:a.c,mode:a.mode,
               channels:a.ids,weights:a.w,background:b.background,transform:b.transform,
               starWidths:b.match?b.match.widths:null}:null};
      })};
}
function nbOutput(d,plan){
   let c=plan.cache,W=c.W,H=c.H;
   let id=validId("SHORGB_AIP_RGB_"+c.rows.map(s=>SOURCE_NAMES[s.line]).join("_"));
   let win=new ImageWindow(W,H,3,32,true,true,id);
   if(!win||win.isNull)throw Error(tr("Création impossible.","Cannot create output."));
   let data=nbHistNew(plan,true);
   let clipped=0,ok=false,minimum=Infinity,maximum=-Infinity,transform=null,screen=null;
   try{
      let view=win.mainView;
      view.beginProcess(UndoFlag.NoSwapFile);
      try{
         for(let y=0;y<H;y+=BLOCK_ROWS){
            let end=Math.min(H,y+BLOCK_ROWS),rect=new Rect(0,y,W,end);
            let inputs=nbBlock(plan,rect),block=nbMerge(plan,inputs);
            nbHistAdd(data,inputs.rgb,null,true);
            for(let i=0;i<3;i++)view.image.setSamples(block.rgb[i],rect,i);
            clipped+=block.clipped;
            if(nbLinearMatrix(plan.p)){minimum=Math.min(minimum,block.minimum);maximum=Math.max(maximum,block.maximum);}
            if(!nbLinearMatrix(plan.p)||(minimum>=0&&maximum<=1))nbHistAdd(data,block.rgb);
            d.status.text=tr("Création RGB + NB · ","Creating RGB + NB · ")+Math.round(100*end/H)+" %";
            CoreApplication.processEvents();nbAbort();
         }

         if(nbLinearMatrix(plan.p)){
            transform=nbRange(plan.p,minimum,maximum);
            // The common correction uses extrema from the actual output.
            // Retain every signed pixel until all three channels are measured.
            if(transform.applied||minimum<0||maximum>1){
               let first=data;
               data=transform.applied?nbHistNew(plan,true):nbHistNew(plan,true,minimum,maximum);
               if(transform.applied)data.before=first.before;
               for(let y=0;y<H;y+=BLOCK_ROWS){
                  let end=Math.min(H,y+BLOCK_ROWS),rect=new Rect(0,y,W,end),rgb=[];
                  for(let j=0;j<3;j++){
                     let buf=new Float32Array(W*(end-y));
                     view.image.getSamples(buf,rect,j);
                     if(transform.applied){
                        for(let i=0;i<buf.length;++i)buf[i]=(buf[i]+transform.addition)*transform.scale;
                        view.image.setSamples(buf,rect,j);
                     }
                     rgb.push(buf);
                  }
                  if(!transform.applied)nbHistAdd(data,c.channels.map(src=>nbPlane(src,rect)),null,true);
                  nbHistAdd(data,rgb);
                  d.status.text=(transform.applied?tr("Normalisation RGB commune · ","Common RGB normalization · "):tr("Histogramme DATA · ","DATA histogram · "))+Math.round(100*end/H)+" %";
                  CoreApplication.processEvents();nbAbort();
               }
            }
         }
      }finally{view.endProcess();}
      win.keywords=c.base.window.keywords;
      if(c.base.window.hasAstrometricSolution)win.copyAstrometricSolution(c.base.window);
      // Compute a screen transform only AFTER pixel creation, from the
      // blended data regardless of the diagnostic visible at export time.
      const prefs=nbDisplayPrefs(plan.p);
      if(plan.p.linearRGB&&prefs.stf){
         if(nbNatural(plan.p))transform={applied:false,addition:0,scale:1};
         let out=prefs.stfMode===0?nbMerge(plan,nbBlock(plan,null)):null;
         screen=nbResultDisplay(plan,out,0,transform).stf;
         suiteRGB.transferDisplaySTF(view,screen);
      }
      suiteRecipe(view,"RGB + NB",nbRecipe(plan,clipped,transform,screen));
      win.show();win.zoomToFit();
      d.status.text=id+" · "+W+" × "+H+tr(" · nouveaux pixels saturés "," · newly saturated pixels ")+(100*clipped/(W*H)).toFixed(4)+" %";
      if(plan.p.linearRGB&&nbNatural(plan.p))
         d.status.text+=tr(" · mixage naturel sans étirement"," · unstretched natural mix")+(screen?tr(" · STF d’affichage"," · display STF"):"");
      if(nbLinearMatrix(plan.p)){
         d.status.text=id+tr(" · RGB linéaire"," · linear RGB")+(screen?tr(" · STF d’affichage"," · display STF"):"")+
            tr(" · hors [0,1] avant normalisation "," · outside [0,1] before normalization ")+(100*clipped/(W*H)).toFixed(4)+" %"+
            (transform.applied?tr(" · ajout "," · offset ")+transform.addition.toFixed(7)+" × "+transform.scale.toFixed(7):tr(" · valeurs conservées"," · values preserved"));
      }
      console.writeln(d.status.text);d.histRecord=data;d.showHistogram();ok=true;return win;
   }finally{if(!ok&&!win.isNull)win.forceClose();}
}
var NBPanel=class extends Control {
constructor(host){
   super(host);this.host=host;this.busy=this.updating=this.relaunch=this.committing=false;
   this.previewDirty=true;this.cache=null;this.hasResult=false;this.outputKey="";
   this.lists=[];this.dims=[];this.opens=[];this.clears=[];this.checks=[];this.kinds=[];
   this.amounts=[];this.controls=[];this.settings={};this.guideLabels=[];
   let d=this;
   function row(){let s=new HorizontalSizer;s.spacing=5;return s;}
   function stack(){let s=new VerticalSizer;s.spacing=5;return s;}
   function group(title){
      let g=new GroupBox(d);g.title=title;g.sizer=stack();g.sizer.margin=6;return g;
   }
   function wrap(parent,h){
      let c=makeLabel(parent,"");c.wordWrapping=true;c.setScaledFixedHeight(h);return c;
   }
   function combo(parent,items,index,fn){
      return makeCombo(parent,items,index,i=>{if(!d.updating&&!d.busy&&i>=0&&i<items.length)fn(i);});
   }
   function numeric(parent,label,min,max,digits,initial,reset,onChange){
      let n=new NumericControl(parent),scale=Math.pow(10,digits);
      n.label.text=label;n.setReal(digits>0);n.setRange(min,max);
      if(digits){n.setPrecision(digits);n.enableFixedPrecision(true);}
      const offset=Math.min(0,Math.round(min*scale));
      n.slider.setRange(Math.round(min*scale)-offset,Math.round(max*scale)-offset);
      n.slider.stepSize=1;n.slider.pageSize=Math.max(1,Math.round((max-min)*scale/50));n.slider.setScaledMinWidth(80);
      n.sliderValueToControl=v=>(v+offset)/scale;n.controlValueToSlider=v=>Math.round(v*scale)-offset;
      n.setValue(initial);n.onValueUpdated=v=>{
         if(!d.busy&&!d.updating)onChange(Math.round(clamp(v,min,max)*scale)/scale);
      };
      for(let dir of [-1,1]){
         let b=new ToolButton(n);b.text=dir<0?"−":"+";b.setScaledFixedSize(20,20);
         b.toolTip=tr("Pas de "+String(1/scale).replace(".",","),"Step of "+String(1/scale));
         b.onClick=()=>{
            if(d.updating||d.busy||!n.enabled)return;
            n.evaluate();
            let v=clamp(Math.round(n.value*scale)+dir,Math.round(min*scale),Math.round(max*scale))/scale;
            n.setValue(v);n.onValueUpdated(v);
         };
         n.sizer.add(b);if(dir<0)n.less=b;else n.more=b;
      }
      suiteSliderReset(n,reset,tr);d.controls.push(n);return n;
   }
   function option(g,key,label,min,max,digits,tip,stretch=0){
      let c=d.settings[key]=numeric(g,label,min,max,digits,nbControlState(key)[key],nbDefaults()[key],v=>{
         if((key==="haAmount"||key==="siiAmount")&&nbRedPair(nbP)){d.editRed(key,v);return;}
         let state=nbControlState(key);
         if(state[key]==v)return;
         state[key]=v;d.change();
      });
      explain(c,tip);c.label.setScaledMinWidth(135);g.sizer.add(c,stretch);
      return c;
   }
   function explain(n,tip){
      n.toolTip=n.label.toolTip=n.edit.toolTip=tip;
      n.slider.toolTip=tip+"\n"+n.slider.toolTip;
      for(let b of [n.less,n.more])b.toolTip=b.toolTip+"\n"+tip;
   }
   function icon(parent,name,tip,fn){
      let b=new ToolButton(parent);b.icon=d.scaledResource(":/icons/"+name+".png");b.setScaledFixedSize(21,21);
      b.toolTip=tip;b.onClick=fn;return b;
   }
   let header=row();header.add(suiteTabs(this,4,P.language));header.addSpacing(8);
   this.titleLabel=suiteHeading(this);
   header.add(this.titleLabel);header.addStretch();suiteBlink(this,tr,header);this.blink.shared.visible=false;
   this.languageCombo=combo(this,["Français","English"],P.language=="en"?1:0,i=>{
      if(P.language==(i?"en":"fr"))return;
      d.commitEdits();P.language=i?"en":"fr";d.relaunch=true;host.ok();
   });
   header.add(this.languageCombo);header.add(suiteHelpButton(this));
   let guide=row();
   for(let label of [tr("Source RGB","RGB input"),tr("Raies","Lines"),tr("Signal","Signal"),tr("Injection","Blending"),tr("Contrôle","Review"),tr("Création","Output")]){
      let a=makeLabel(this,"");a.caption=label;a.useRichText=true;a.setScaledFixedHeight(23);
      a.textAlignment=TextAlignment.HorzCenter|TextAlignment.VertCenter;guide.add(a,100);this.guideLabels.push(a);
   }
   this.hint=wrap(this,26);
   let left=new Control(this),ls=left.sizer=stack(),right=stack();left.setScaledFixedWidth(460);
   let src=group(tr("1 · Image RGB et 2 · Raies alignées","1 · RGB image and 2 · Registered lines"));
   src.sizer.spacing=3;ls.add(src);
   for(let i=0;i<5;i++){
      let r=row(),j=i-1;
      if(i>0&&i<4){
         let cb=d.checks[j]=ctCheckBox(src,nbLines[j],nbP.enabled[j],v=>{
            if(d.updating||d.busy)return;nbLineSwitches()[j]=v;d.change(true);
         });
         cb.setScaledFixedWidth(55);r.add(cb);
         let k=d.kinds[j]=combo(src,nbKinds(),nbP.kind[j],idx=>{
            nbP.kind[j]=idx;d.selectLine(j,idx==2||!!nbP.ids[i]);d.refreshSourceLists();d.change(true);
         });
         k.setScaledFixedWidth(115);k.toolTip=tr("Continuum AIP reprend cette raie et ses réglages dans le troisième onglet, avant l’étirement.","Continuum AIP reads the selected line and settings from the third tab before stretching it.");
         r.add(k);
      }else{
         let lab=makeLabel(src,i?tr("Masque","Mask"):"RGB");lab.setScaledFixedWidth(55);r.add(lab);
         if(i){
            d.invert=ctCheckBox(src,tr("Inverser","Invert"),nbP.invert,v=>{if(!d.updating&&!d.busy){nbP.invert=v;d.change();}});
            d.invert.setScaledFixedWidth(115);r.add(d.invert);
         }else{
            d.rgbType=combo(src,[tr("Étiré","Stretched"),tr("Linéaire","Linear")],nbP.linearRGB?1:0,v=>{
               nbP.linearRGB=v==1;
               // Discard a now-incompatible preview before the automatic timer can run.
               d.refreshSourceLists();d.change();
            });
            d.rgbType.setScaledFixedWidth(115);
            d.rgbType.toolTip=tr("Indiquer l’état réel du RGB. En linéaire, seules les raies linéaires et le continuum AIP sont compatibles.",
               "Select the actual RGB data type. Linear RGB requires linear lines or AIP Continuum.");
            r.add(d.rgbType);
         }
      }
      let list=d.lists[i]=new ViewList(src);r.add(list,100);
      let dim=d.dims[i]=sourceSizeColumn(src,list);r.add(dim);
      list.onViewSelected=v=>{if(!d.updating&&!d.busy)d.assign(i,v);};
      let open=d.opens[i]=icon(src,"select-file",tr("Ouvrir un fichier","Open a file"),()=>d.openInput(i));
      let clear=d.clears[i]=icon(src,"clear",tr("Retirer cette vue","Clear this input"),()=>d.assign(i,null));
      r.add(open);r.add(clear);src.sizer.add(r);
   }
   let nav=row();
   nav.add(makeButton(src,tr("Retrait du continuum…","Continuum subtraction…"),()=>host.selectSection(2)));
   nav.add(this.linkButton=makeButton(src,tr("Reprendre les raies cochées","Use checked lines"),()=>d.useContinuum()),100);
   src.sizer.add(nav);
   this.linkButton.toolTip=tr("Reprendre la sélection du troisième onglet sans créer de vues intermédiaires. Les dosages RGB restent modifiables.",
      "Use the selection from the third tab without intermediate windows. RGB weights remain adjustable.");
   let files=row();files.add(makeButton(src,tr("Rafraîchir les vues","Reload views"),()=>{d.refreshSourceLists();d.change(true);}));
   files.addStretch();files.add(makeButton(src,tr("Tout vider","Clear inputs"),()=>{nbForgetScreen();nbP.ids=nbDefaults().ids;nbP.enabled=[false,false,false];nbP.naturalEnabled=null;nbP.redMode=0;nbP.redSII=nbP.redHbBase=null;nbP.redGlobal=nbP.oiiiGlobal=100;nbP.kind=[0,0,0];d.refreshSourceLists();d.change(true);}));
   src.sizer.add(files);
   let signal=this.signalGroup=group("");signal.sizer.spacing=2;ls.add(signal);
   let workspace=row();
   workspace.add(this.recipeLabel=makeLabel(signal,tr("Préréglage","Preset")));
   this.recipe=combo(signal,[tr("Mixage libre","Custom mix"),tr("Mixage naturel","Natural mix")],nbNatural(nbP)?1:0,i=>{
      d.setNatural(i===1);
   });
   this.recipe.toolTip=tr(
      "Mixage naturel utilise les raies cochées. Hα et SII renforcent le rouge. OIII alimente le vert et le bleu. Chaque raie garde sa courbe de fond, son lissage et son intensité. La matrice du mixage libre reste en mémoire. Méthode Hα inspirée de CombineHaToRGB de Jürgen Terpe.",
      "Natural mix uses the checked lines. Hα and SII enhance red. OIII feeds green and blue. Each line has its own background curve, smoothing and strength. Custom matrix settings are retained. The Hα method was inspired by Jürgen Terpe’s CombineHaToRGB.");
   workspace.add(this.recipe,100);
   this.split=ctCheckBox(signal,tr("Lissage par raie","Smooth separately"),nbP.individual,v=>{
      if(d.updating||d.busy)return;
      if(v&&nbP.sigmas.every(x=>x===0))nbP.sigmas.fill(nbP.smooth);
      nbP.individual=v;d.syncValues();d.change();
   });
   this.split.toolTip=tr("Régler chaque sigma en pixels d’origine. En manuel, cliquer sur Actualiser.","Separate sigmas in source pixels. In manual mode, click Update.");
   workspace.add(this.split);signal.sizer.add(workspace);
   this.naturalGuide=wrap(signal,46);signal.sizer.add(this.naturalGuide);
   option(signal,"haBeta",tr("Hβ simulé (%)","Simulated Hβ (%)"),0,50,2,
      tr("Ajoute au bleu une fraction du Hα dosé, avant saturation du rouge. À 10 %, le bleu reçoit un dixième du Hα. La balance rouge seule conserve ce dosage. Baisser si les nébulosités deviennent trop roses. Le Hβ est simulé.",
         "Sends part of the weighted Hα to blue before red clipping. At 10%, blue gets one tenth of the Hα signal. Red balance alone keeps this dose. Reduce if the nebula turns too pink. Hβ is simulated."));
   option(signal,"oiiiGreen",tr("Vert dans OIII (%)","OIII to green (%)"),0,100,1,
      tr("Répartit l’intensité OIII entre vert et bleu. 0 % donne du bleu pur, 50 % partage à parts égales et 100 % donne du vert pur. Le complément va au bleu. « Estimer le mixage » respecte ce choix. « Estimer la balance » ou « Tout estimer » propose un nouveau partage.",
         "Splits OIII strength between green and blue. Use 0% for blue only, 50% for equal shares and 100% for green only. The remainder goes to blue. Estimate mix keeps this split. Estimate balance and Estimate all suggest a new split."));
   const oxygenSplit=this.settings.oiiiGreen;
   oxygenSplit.label.setScaledMinWidth(100);
   this.oxygenEstimate=makeButton(oxygenSplit,tr("Estimer la balance","Estimate balance"),()=>d.run(()=>d.estimateOxygen()));
   suiteFitButton(this.oxygenEstimate);oxygenSplit.sizer.add(this.oxygenEstimate);
   suiteTip(this.oxygenEstimate,tr(
      "Mesure le contraste du vert et du bleu dans le RGB d’origine aux endroits où l’OIII varie. Choisir Image entière ou Zone 1:1, de préférence sur des filaments sans étoiles brillantes. Le masque est pris en compte, la STF est ignorée. Si la mesure est incertaine, le partage reste inchangé. Seule la répartition vert / bleu est ajustée. Le dosage OIII, le Hα et le SII restent identiques. Affiner ensuite avec le curseur ou revenir avec « Avant estimation ».",
      "Measures green and blue contrast in the original RGB where OIII varies. Choose Full image or a 1:1 region, preferably on filaments away from bright stars. Uses the mask and ignores STF. An uncertain result leaves your split unchanged. Only the green / blue ratio changes. OIII strength, Hα and SII stay the same. Fine-tune the slider or use Undo estimate."));
   this.haReadout=wrap(signal,28);signal.sizer.add(this.haReadout);
   this.gate=ctCheckBox(signal,tr("Extraire le signal au-dessus du fond médian","Extract signal above the median sky"),nbP.gate,v=>{
      if(!d.updating&&!d.busy){nbP.gate=v;d.change();}
   });
   signal.sizer.add(this.gate);
   this.screen=ctCheckBox(signal,tr("STF d’affichage sur l’aperçu et le résultat","Display STF on preview and output"),nbDisplayPrefs(nbP).stf,v=>{
      if(!d.updating&&!d.busy){nbDisplayPrefs(nbP).stf=v;d.change();}
   });
   this.screen.toolTip=tr("La STF est transmise à la fenêtre créée. Elle ne modifie aucun pixel.",
      "The STF is transferred to the new window for display only. Image pixels are unchanged.");
   signal.sizer.add(this.screen);
   option(signal,"stfMedian",tr("Médiane cible STF","STF target median"),.05,.50,2,tr("Luminosité d’affichage, par pas de 0,01.","Display brightness, 0.01 increments."));
   option(signal,"stfLink",tr("Liaison STF (%)","STF link (%)"),0,100,0,tr("100 % pour une STF commune au RGB, 0 % pour trois STF indépendantes.",
      "100% for a shared RGB STF, 0% for independent channel STFs."));
   option(signal,"threshold",tr("Seuil de bruit (σ)","Noise threshold (σ)"),0,5,1,tr("Estimation robuste par différences de pixels voisins. À zéro, seule la médiane est retirée.","Robust estimate from pixel differences. At zero only the median is subtracted."));
   option(signal,"soft",tr("Transition (%)","Feather (%)"),0,100,0,tr("Largeur de la transition progressive autour du seuil. Zéro donne un seuil franc.","Width of the transition around the threshold. Zero gives a hard cut."));
   option(signal,"smooth",tr("Lissage (px)","Smoothing (px)"),0,5,1,tr("Sigma gaussien en pixels d’origine. En manuel, cliquer sur Actualiser.","Gaussian sigma in source pixels. In manual mode, click Update."));
   this.lineSmooth=nbLines.map((name,i)=>{
      let n=numeric(signal,tr("Lissage ","Smooth ")+name+" (px)",0,5,1,nbP.sigmas[i],0,v=>{
         if(nbP.sigmas[i]!==v){nbP.sigmas[i]=v;d.change();}
      });
      n.toolTip=d.split.toolTip;n.label.setScaledMinWidth(135);signal.sizer.add(n);return n;
   });
   option(signal,"target",tr("Cible linéaire (%)","Linear target (%)"),5,95,0,tr("L’étirement MTF amène le percentile 99,8 du signal linéaire à la cible. Aucun étirement supplémentaire des vues déjà étirées.",
      "MTF stretches the 99.8th percentile of linear signal to this target. Stretched inputs are left as supplied."));
   let level=row();level.add(this.levelLabel=makeLabel(signal,tr("Niveaux NB vers RGB","Match NB to RGB")));
   level.add(this.levels=combo(signal,nbMatches(),nbP.match,i=>{nbP.match=i;d.change();}),100);
   this.linearLevels=combo(signal,[tr("Bruts","Raw"),tr("Fond médian","Median background"),tr("Fond + MAD","Background + MAD"),tr("Fond + percentiles","Background + percentiles")],nbP.linearMatch,i=>{nbP.linearMatch=i;d.change();});
   this.linearLevels.toolTip=tr("Bruts conserve les niveaux. Fond médian centre la raie à zéro en addition et sur le fond RGB en moyenne. MAD ou percentiles ajustent aussi le gain par canal.",
      "Raw preserves levels. Median centers each line on zero for addition and on the RGB background for averaging. MAD or percentiles also adjust channel gain.");
   level.add(this.linearLevels,100);
   signal.sizer.add(level);this.stats=wrap(signal,46);signal.sizer.add(this.stats);
   let blend=group(tr("4 · Méthode d’injection","4 · Blending method"));ls.add(blend);
   blend.sizer.spacing=2;
   let blendRow=row();
   this.linkModes=ctCheckBox(blend,tr("Lier RVB","Link RGB"),nbP.linkModes,v=>{
      if(d.updating||d.busy)return;
      nbP.linkModes=v;d.syncValues();d.change();
   });
   this.linkModes.toolTip=tr("Décocher pour choisir une méthode au-dessus de chaque colonne. Relier restaure la méthode commune.",
      "Uncheck to select a method above each column. Relinking restores the shared method.");
   blendRow.add(this.linkModes);
   this.mode=combo(blend,nbModes(),nbP.mode,i=>{nbP.mode=i;if(!nbP.customized)nbP.modes.fill(i);d.change();});
   blendRow.add(this.mode,100);
   this.unlinkNote=makeLabel(blend,tr("Méthodes au-dessus des colonnes RVB","Methods above the RGB columns"));
   blendRow.add(this.unlinkNote,100);blend.sizer.add(blendRow);
   let haRow=row();this.haModeControls=[];
   const shortModes=[tr("Addition","Add"),tr("Écran","Screen"),tr("Éclaircir","Lighten"),tr("Moyenne","Average"),tr("Protégée","Protected")];
   for(let c of [0,1,2]){
      let label=makeLabel(blend,rgbLabel(c)),control=combo(blend,shortModes,nbP.haModes[c],v=>{nbP.haModes[c]=v;d.change();});
      control.toolTip=tr("Fusion dans ce canal. Écran freine la montée vers le blanc. Addition cumule les signaux et peut saturer. Éclaircir garde le maximum. Moyenne pondère aussi le RGB et peut l’assombrir. Protégée comprime les hautes lumières. Contrôler les pixels saturés dans Afficher.",
         "Blend for this channel. Screen tapers near white. Add sums the signals and may clip. Lighten takes the maximum. Average weights the RGB too and can darken it. Protected compresses highlights. Check the saturation view under Display.");
      haRow.add(label);haRow.add(control,100);this.haModeControls.push({label,control,c});
   }
   blend.sizer.add(haRow);
   this.linearMode=combo(blend,[tr("Addition","Add"),tr("Moyenne pondérée","Weighted mean")],nbP.linearMean?1:0,i=>{nbP.linearMean=i==1;d.change();});
   blend.sizer.add(this.linearMode);
   this.normalize=ctCheckBox(blend,tr("Normalisation RGB commune si hors [0,1]","Normalize RGB together if outside [0,1]"),nbP.normalize,v=>{
      if(!d.updating&&!d.busy){nbP.normalize=v;d.change();}
   });
   this.normalize.toolTip=tr("Décalage et facteur communs aux trois canaux, sans écrêtage. Décocher pour garder les valeurs flottantes brutes, même hors plage.",
      "One offset and scale for all three channels without clipping. Uncheck to keep raw floating point values, including out-of-range values.");
   blend.sizer.add(this.normalize);
   option(blend,"protect",tr("Hautes lumières (%)","Highlights (%)"),0,100,0,tr("À 100 %, l’ajout est comprimé progressivement dans la marge restante jusqu’au blanc.","At 100%, the added signal rolls off smoothly within the available headroom."));
   this.methodText=wrap(blend,33);blend.sizer.add(this.methodText);
   let output=this.histGroup=group("");ls.add(output,100);
   output.toolTip=tr("RGB enrichi après injection et normalisation éventuelle, avant STF. Estimation sur l’aperçu réduit, puis comptage de tous les pixels à la création. La zone 1:1 et les vues de contrôle ne changent pas les données mesurées.",
      "Blended RGB after injection and any normalization, before STF. Estimated on the reduced preview, then counted over all output pixels. The 1:1 region and diagnostic views do not affect the data.");
   let hrow=row();
   this.histModeCombo=combo(output,["RGB","R",tr("V","G"),"B","L"],nbP.histMode,i=>{nbP.histMode=i;d.showHistogram();});
   this.histModeCombo.toolTip=tr("Canaux RGB superposés, canal seul ou luminance.","Overlaid RGB, individual channel or luminance.");
   hrow.add(this.histModeCombo);
   this.histScaleCombo=combo(output,[tr("Linéaire","Linear"),tr("Logarithme","Logarithmic"),tr("Racine carrée","Square root"),tr("Carré","Square")],nbP.histScale,i=>{nbP.histScale=i;d.histControl.setScale(i);});
   this.histScaleCombo.toolTip=tr("Échelle verticale","Vertical scale");hrow.add(this.histScaleCombo,100);
   this.histZoomCombo=combo(output,HIST_ZOOMS.map(z=>"×"+z),nbP.histZoom,i=>{nbP.histZoom=i;d.histViewport();});
   this.histZoomCombo.toolTip=tr("Zoom horizontal","Horizontal zoom");hrow.add(this.histZoomCombo);
   let start=this.histStartControl=new NumericEdit(output);start.label.text=tr("Début","Start");
   start.setReal(true);start.setPrecision(5);start.enableFixedPrecision(true);
   start.onValueUpdated=v=>{if(!d.updating&&!d.busy)d.histViewport(v);};
   hrow.add(start);
   this.overlay=ctCheckBox(output,tr("Avant","Before"),nbP.overlay,v=>{
      if(!d.updating&&!d.busy){nbP.overlay=v;d.showHistogram();}
   });
   this.overlay.toolTip=tr("Superposer le RGB initial en pointillés au RGB enrichi en trait plein. Même échelle, avant STF.",
      "Overlay the input RGB (dotted) on the blended RGB (solid). Same scale, before STF.");
   hrow.add(this.overlay);
   output.sizer.add(hrow);
   this.histControl=new HistogramControl(output);this.histRecord=null;
   output.sizer.add(this.histControl,100);
   this.summary=wrap(output,42);output.sizer.add(this.summary);
   this.showHistogram();
   this.outputInfo=wrap(d,24);this.stretchedInfo=tr("La nouvelle image RGB est non linéaire. Les vues sources restent intactes. Le masque facultatif est blanc dans les zones à modifier.",
       "The new RGB image is nonlinear. The original views are preserved. An optional mask should be white where the mix applies.");
   let tools=row();
   tools.add(this.prepareButton=makeButton(d,tr("Préparer / rafraîchir","Prepare / refresh"),()=>d.run(()=>d.prepare())));
   tools.add(this.updateButton=makeButton(d,tr("Actualiser","Update"),()=>d.run(()=>d.renderNB())));
   this.delay=combo(d,[tr("Auto · 0,1 s","Auto · 0.1 s"),tr("Auto · 0,3 s","Auto · 0.3 s"),tr("Auto · 0,5 s","Auto · 0.5 s"),tr("Manuel","Manual")],[.1,.3,.5,-1].indexOf(nbP.delay),i=>{
      nbP.delay=[.1,.3,.5,-1][i];d.timer.stop();if(d.previewDirty)d.schedulePreview();
   });
   tools.add(this.delay);
   tools.add(this.size=combo(d,nbSizes.map(x=>x+" px"),nbP.size,i=>{nbP.size=i;d.change(true);}));
   tools.addStretch();
   tools.add(makeButton(d,tr("Ajuster","Fit"),()=>d.previewBox.zoomFit()));
   tools.add(makeButton(d,"100 %",()=>d.previewBox.zoomOne()));
   right.add(tools);
   let views=row();views.add(makeLabel(d,tr("Afficher","Display")));
   this.viewModes=nbInspectLabels(false).map((_,i)=>i);
   this.inspect=combo(d,nbInspectLabels(nbLinearMatrix(nbP)),0,i=>{
      let j=nbViewLine(d.viewModes[i]);
      if(j>=0&&!nbLinesUsed().includes(j)){
         d.inspect.currentItem=0;
         if(d.cache)d.run(()=>d.renderNB());else d.updateNB();
         d.status.text=tr("Activer la raie à examiner.","Enable the line to inspect.");return;
      }
      if(d.cache)d.run(()=>d.renderNB());else d.updateNB();
   });
   this.inspect.setScaledMinWidth(180);views.add(this.inspect);
   this.detailSTF=ctCheckBox(d,tr("STF de contrôle","Diagnostic STF"),false,()=>{
      if(d.cache&&!d.updating&&!d.busy)d.run(()=>d.renderNB());
   });
   this.detailSTF.toolTip=tr("Étirement de la vue de contrôle uniquement. Référence calculée sur le champ complet.","Stretch only the diagnostic view. The whole frame defines the display.");
   views.add(this.detailSTF);
   this.screenMode=combo(d,[tr("STF adaptative","Adaptive STF"),tr("STF sur RGB initial","Input RGB STF"),tr("STF du résultat figée","Frozen result STF")],nbDisplayPrefs(nbP).stfMode,i=>d.chooseScreen(i));
   this.screenMode.toolTip=tr("RGB initial conserve la même référence pendant le dosage. Le mode figé reprend la STF du RGB enrichi au moment choisi.",
      "Input RGB uses the same reference for each mix. Frozen mode captures the current blended RGB screen curve.");
   views.add(this.screenMode);
   this.freezeButton=makeButton(d,tr("Figer la STF","Freeze STF"),()=>d.chooseScreen(2));
   this.freezeButton.toolTip=tr("Calculer et figer la STF adaptative du mixage actuel. Cliquer à nouveau pour la remplacer.",
      "Compute and freeze the adaptive STF of the current mix. Click again to replace it.");
   views.add(this.freezeButton);
   this.whiteLevels=[5,10,25,50,100];
   this.mapWhite=combo(d,this.whiteLevels.map(v=>tr("Blanc à ","White at ")+v+" %"),2,()=>{
      if(d.cache)d.run(()=>d.renderNB());
   });
   this.mapWhite.toolTip=tr("Échelle de la carte en niveaux de gris. Les valeurs à partir du seuil sont affichées en blanc. Les pourcentages mesurés restent inchangés.",
      "Grayscale map display limit. Values at or above the limit appear white. Measured percentages are unchanged.");
   views.add(this.mapWhite);views.addStretch();views.add(this.viewInfo=makeLabel(d,""));
   right.add(views);right.add(d.regionBar);
   this.previewBox=new PreviewBox(d);this.previewBox.setScaledMinSize(520,305);right.add(this.previewBox,100);
   let nature=this.haPanel=group("");nature.sizer.spacing=3;
   let pair=this.redPanel=new Control(nature);
   pair.sizer=stack();pair.sizer.spacing=1;
   let line=row();line.spacing=4;pair.sizer.add(line);
   let title=makeLabel(pair,tr("  Rouge  ","  Red  "));
   title.setScaledFixedHeight(21);title.styleSheet="QLabel {background-color:#fce2e6;color:#932635;border-radius:3px;font-weight:bold;}";
   line.add(title);
   this.redMethod=combo(pair,[tr("Équilibre automatique","Automatic balance"),tr("Rapport de flux conservé","Preserve flux ratio"),tr("Dominante Hα","Hα priority")],nbP.redMode,i=>d.chooseRed(i));
   this.redMethod.setMinWidth(Math.max(...[0,1,2].map(i=>this.redMethod.font.width(this.redMethod.itemText(i))))+pair.logicalPixelsToPhysical(37));
   line.add(this.redMethod);
   suiteTip(this.redMethod,tr(
      "Équilibre automatique tient compte du signal et du bruit de chaque raie. Rapport de flux conservé applique un gain commun aux signaux préparés. Utiliser des raies linéaires à la même échelle, avec Addition pour une réponse linéaire hors saturation. Dominante Hα propose au moins 75 % du gain rouge pour Hα. Cliquer sur Estimer la balance après avoir choisi la méthode.",
      "Automatic balance uses the estimated signal and noise for each line. Preserve flux ratio uses equal gains on the prepared lines. For a linear response use matched linear inputs and Add without clipping. Hα priority proposes at least 75% of the red gain for Hα. Click Estimate balance after choosing a method."));
   title.toolTip=this.redMethod.toolTip;
   const balanceHelp=tr(
      "Répartir la somme des deux intensités rouges par pas de 0,1 point. À gauche, favoriser Hα. À droite, favoriser SII. Les pourcentages indiquent les parts de gain, pas la luminosité des nébulosités. Le dosage rouge et le dosage global interviennent ensuite. En quittant 50/50, le gain commun est désactivé.",
      "Split the sum of red strengths in 0.1 point steps. Left favors Hα, right favors SII. Shares refer to gains, not brightness. Red strength and global strength apply afterwards. Moving away from 50/50 leaves common gain mode.");
   this.redEdits=[];
   for(let j=0;j<2;j++){
      let ed=new NumericEdit(pair);
      ed.label.text=(j?"SII":"Hα")+" %";ed.setReal(true);ed.setRange(0,100);ed.setPrecision(1);ed.enableFixedPrecision(true);
      ed.onValueUpdated=v=>{if(!d.updating&&!d.busy)d.moveRed(j?v:100-v);};
      suiteTip(ed,balanceHelp);
      this.redEdits.push(ed);
   }
   line.add(this.redEdits[0]);
   this.redSlider=new HorizontalSlider(pair);
   this.redSlider.setRange(0,1000);this.redSlider.stepSize=1;this.redSlider.pageSize=10;
   this.redSlider.setScaledMinWidth(80);this.redSlider.onValueUpdated=t=>d.moveRed(t/10);
   suiteTip(this.redSlider,balanceHelp);suiteSliderReset(this.redSlider,500,tr,()=>d.moveRed(50));
   for(let delta of [-1,1]){
      let b=new ToolButton(pair);b.text=delta<0?"−":"+";b.setScaledFixedSize(20,20);
      b.toolTip=tr("Ajouter 0,1 point à ","Add 0.1 point to ")+(delta<0?"Hα":"SII");
      b.onClick=()=>d.moveRed((d.redSlider.value+delta)/10);line.add(b);
      if(delta<0){d.redMinus=b;line.add(d.redSlider,100);}else d.redPlus=b;
   }
   line.add(this.redEdits[1]);
   this.redEstimate=makeButton(pair,tr("Estimer la balance","Estimate balance"),()=>d.run(()=>d.estimateRed()));
   suiteFitButton(this.redEstimate);line.add(this.redEstimate);
   suiteTip(this.redEstimate,tr(
      "Répartir uniquement le gain rouge total actuel. La mesure compare le signal et le bruit après réglage du fond, avant la fusion RVB, sur la zone choisie en bas. Les fonds, l’injection globale, OIII et le Hβ simulé sont conservés. Le gain commun donne directement 50/50. Utiliser Estimer le mixage pour recalculer également les fonds et les intensités.",
      "Redistribute the current total red gain only. Compare signal and noise with current sky settings before RGB blending, using the area selected below. Sky curves, global strength, OIII and simulated Hβ are preserved. Common gain goes directly to 50/50. Estimate mix also recomputes sky levels and strengths."));
   this.redInfo=makeLabel(pair,"");this.redInfo.setScaledFixedHeight(19);
   pair.sizer.add(this.redInfo);nature.sizer.add(pair);


   const lineColumns=row();lineColumns.spacing=12;
   this.naturalPanels=[];
   for(let j of [1,2,0]){
      const key=nbLineKey[j],name=nbLines[j];
      let g=this.naturalPanels[j]=new Control(nature);
      g.sizer=stack();g.sizer.spacing=3;
      let top=row(),title=makeLabel(g,"  "+name+" → "+(j===2?rgbLabel(1)+" + B":"R")+"  ");
      title.setScaledFixedHeight(20);
      title.textAlignment=TextAlignment.HorzCenter|TextAlignment.VertCenter;
      title.styleSheet="QLabel {border-radius:3px;font-weight:bold;background-color:"+["#ffe9cc","#fce2e6","#d9eff6"][j]+";color:"+["#834500","#9a213d","#0b576f"][j]+";}";
      title.toolTip=tr("La flèche indique le canal de destination. L’intensité se règle avant le dosage global.","The arrow indicates the destination channel. Strength is set before global gain.");
      top.add(title);top.addSpacing(5);
      let check=g.curve=ctCheckBox(g,tr("Courbe de fond","Sky curve"),nbP[key+"Curve"],on=>{
         if(!d.busy&&!d.updating){nbP[key+"Curve"]=on;d.change();}
      });
      check.toolTip=tr("La courbe atténue le signal faible avant l’injection. Décocher pour retirer seulement la médiane de la raie et conserver tout l’excès positif. Dans ce cas, « Estimer le mixage » règle uniquement l’intensité.",
         "The curve attenuates faint signal before blending. Uncheck to subtract just the line median and retain all positive excess. In that case Estimate mix sets only the strength.");
      top.add(check);top.addStretch();g.sizer.add(top);
      function add(suffix,label,lo,hi,digits,tip){
         let n=option(g,key+suffix,label,lo,hi,digits,name+" · "+tip);
         n.slider.setScaledMinWidth(40);n.label.setScaledMinWidth(62);
      }
      add("Amount",tr("Intensité %","Strength %"),0,1000,1,
         tr("100 % conserve le signal préparé, 200 % le double. Une intensité nulle exclut la raie. Si les zones brillantes deviennent uniformes, baisser l’intensité et contrôler « Nouveaux pixels saturés ». Le dosage global intervient ensuite.",
            "100% uses the prepared signal, 200% doubles it. Zero excludes the line. If highlights look flat, lower strength and check Newly saturated pixels. Global strength scales all line gains."));
      add("Floor",tr("Fond","Sky"),0,2,3,
         tr("Règle la courbe par rapport à la médiane de cette raie. Monter si le fond du RGB se colore ou devient granuleux. Baisser si les extensions faibles disparaissent. Examiner « signal préparé » avant de doser. Ce réglage est distinct du retrait du continuum.",
            "Sets the curve relative to the line median. Raise if the RGB background turns colored or grainy. Lower if faint structures disappear. Check Prepared signal before adjusting strength. This setting is separate from continuum subtraction."));
      add("Fine",tr("Fin ±0,01","Fine ±0.01"),-.01,.01,6,
         tr("Décalage ajouté au fond, limité entre 0 et 2 au total. Les boutons − et + changent le réglage de 0,000001. Double-cliquer sur le curseur pour remettre ce décalage à zéro.",
            "Offset added to Sky, with the total limited to 0–2. The − and + buttons adjust it by 0.000001. Double-click the slider to clear this offset."));
      add("Smooth",tr("Lissage px","Smooth px"),0,4,2,
         tr("Sigma gaussien en pixels d’origine. Choisir 0 pour conserver les détails. Augmenter avec prudence si la raie est bruitée. La médiane est mesurée avant lissage. Après un changement, relancer l’estimation si nécessaire.",
            "Gaussian sigma in native pixels. Use 0 to keep fine details. Increase cautiously for noisy lines. The median is measured before smoothing. After changing this value, run the estimate again if needed."));
      lineColumns.add(g,100);
   }
   this.haCurve=this.naturalPanels[1].curve;
   nature.sizer.add(lineColumns);
   let gains=new Control(nature);gains.sizer=row();gains.sizer.spacing=12;
   let redGain=option(gains,"redGlobal",tr("Injection rouge (%)","Red strength (%)"),0,200,1,
      tr("Dose ensemble Hα et SII dans le rouge après la balance. À 0 %, le rouge du RGB initial est conservé. À 100 %, les gains restent inchangés. À 200 %, ils doublent avant la fusion. L’OIII et le Hβ simulé restent identiques. Les deux estimations conservent ce réglage.",
         "Scale Hα and SII together in red after balancing. At 0% the input red channel is unchanged. At 100% the gains stay as set. At 200% they double before blending. OIII and simulated Hβ are unaffected. Both estimators keep this setting."),100);
   redGain.label.styleSheet="QLabel {background-color:#fce2e6;color:#932635;border-radius:3px;font-weight:bold;}";
   let oxygenGain=option(gains,"oiiiGlobal",tr("Injection OIII (%)","OIII strength (%)"),0,200,1,
      tr("Dose les apports OIII au vert et au bleu en gardant la répartition choisie dans « Vert dans OIII ». À 0 %, seul l’OIII est coupé. À 100 %, son dosage est inchangé. À 200 %, ses deux gains doublent avant fusion. Hα, SII et le Hβ simulé restent inchangés. Les estimations conservent ce réglage.",
         "Scale both OIII gains, keeping the split set by OIII to green. At 0% only OIII is muted. At 100% its strength is unchanged. At 200% both gains double before blending. Hα, SII and simulated Hβ are unchanged. Estimation keeps this setting."),100);
   oxygenGain.label.styleSheet="QLabel {background-color:#d9eff6;color:#0b576f;border-radius:3px;font-weight:bold;}";
   nature.sizer.add(gains);
   option(nature,"haGlobal",tr("Injection globale (%)","Global strength (%)"),0,200,1,
      tr("Dose toutes les raies, y compris OIII et le Hβ simulé. Ce réglage se multiplie par les dosages rouge et OIII. Avec Injection globale et Injection OIII à 50 %, les gains OIII valent un quart de leur valeur initiale. À 0 %, le RGB reste intact.",
         "Scale all lines, including OIII and simulated Hβ. This multiplies the red and OIII settings. With both global and OIII strength at 50%, OIII gains are one quarter of their original values. At 0% the input RGB is preserved."));
   right.add(nature);

   let matrix=this.matrix=group(tr("4 · Contribution de chaque raie aux canaux RGB (%)","4 · Line contributions to RGB channels (%)"));
   this.channelMethods=[];
   let columns=row();
   for(let c=0;c<3;c++){
      let col=stack(),title=makeLabel(matrix,["R · "+tr("Rouge","Red"),tr("V · Vert","G · Green"),"B · "+tr("Bleu","Blue")][c]);
      title.styleSheet="QLabel {font-weight:bold;color:"+["#bd4148","#118360","#216bcc"][c]+";}";col.add(title);
      let method=this.channelMethods[c]=combo(matrix,nbModes(),nbP.modes[c],v=>{
         nbP.modes[c]=v;nbP.customized=true;d.change();
      });
      col.add(method);
      for(let j=0;j<3;j++){
         let n=numeric(matrix,nbLines[j],0,200,1,nbP.weights[j][c],0,v=>{if(nbP.weights[j][c]!=v){nbP.weights[j][c]=v;d.change();}});
         n.label.setScaledMinWidth(34);this.amounts.push({j:j,c:c,n:n});col.add(n);
      }
      columns.add(col,100);
   }
   matrix.sizer.add(columns);
   option(matrix,"globalNB",tr("Injection globale NB (%)","Global NB strength (%)"),0,200,1,
      tr("Multiplie tous les coefficients sans modifier la matrice. 0 % restitue le RGB, 100 % applique la matrice, 200 % double les coefficients. Double-clic pour revenir à 100 %.",
         "Scale every coefficient without changing the matrix. 0% returns the input RGB, 100% uses the matrix, 200% doubles its weights. Double-click to return to 100%."));
   this.settings.globalNB.label.setScaledMinWidth(150);
   let presets=row();presets.add(makeLabel(matrix,tr("Dosage","Weights")));
   for(let [name,v] of [[tr("Initial","Default"),0],["Hα",1],["HOO",2],["SHO",3],[tr("Tout à zéro","Zero all"),4]])
   {
      let b=makeButton(matrix,name,()=>d.preset(v));
      b.setFixedWidth(b.font.width(name)+d.logicalPixelsToPhysical(43));presets.add(b);
   }
   presets.addStretch();
   matrix.sizer.add(presets);right.add(matrix);
   let actions=this.actions=new Control(d);actions.sizer=row();
   let commands=actions.sizer;
   this.haReset=makeButton(actions,tr("Réinitialiser les raies","Reset lines"),()=>d.resetNatural());
   this.haReset.toolTip=tr("Rétablir les réglages naturels des raies actives, les modes de fusion et les trois curseurs d’injection. Les images et la STF sont conservées.",
      "Reset the active natural lines, blend modes and all three strength sliders. Inputs and STF are preserved.");
   commands.add(this.haReset);
   commands.addStretch();
   this.scope=combo(actions,[tr("Image entière","Full image"),tr("Zone 1:1","1:1 region")],0,i=>{if(d.region)d.region.update();else d.updateScope();});
   this.scope.toolTip=tr("Mesurer les coefficients sur toute l’image ou dans le rectangle tracé à la souris. L’injection s’applique à toute l’image.",
      "Estimate weights across the image or in the selected rectangle. The mix applies to the whole image.");
   commands.add(this.scope);
   this.estimateRecord=null;
   this.estimateButton=makeButton(actions,tr("Estimer le mixage","Estimate mix"),()=>d.run(()=>d.estimateMix()));
   this.estimateAllButton=makeButton(actions,tr("Tout estimer","Estimate all"),()=>d.run(()=>d.estimateNatural(true)));
   suiteTip(this.estimateAllButton,tr(
      "Mesure les raies cochées sur l’image entière ou la zone 1:1, avant STF et avec le masque éventuel. Le partage vert / bleu de l’OIII guide son intensité. Le calcul ajuste les fonds activés et les intensités, puis répartit le rouge selon la méthode Hα / SII choisie. Si une mesure est incertaine, le réglage concerné est conservé. Les trois curseurs d’injection et le Hβ simulé restent à leur valeur. « Avant estimation » annule le tout en un clic.",
      "Measure checked lines across the full image or the 1:1 region, before STF and with the optional mask. The OIII green / blue split guides its strength. Fit enabled sky curves and line strengths, then divide red according to the selected Hα / SII method. Uncertain estimates keep the corresponding setting. The three injection sliders and simulated Hβ percentage stay unchanged. Undo estimate restores the entire batch in one click."));
   commands.add(this.estimateAllButton);
   this.estimateButton.toolTip=tr(
      "Propose un point de départ en couleurs naturelles. SII et Hα vers R, OIII vers V et B. Analyse du contraste et du bruit sur le champ linéaire et le masque éventuel. Les raies non cochées restent inchangées.",
      "Suggests natural colors. SII and Hα to R, OIII to G and B. Measures contrast and noise across the linear frame with the optional mask. Unchecked lines stay unchanged.");
   this.linearEstimateTip=this.estimateButton.toolTip;commands.add(this.estimateButton);
   this.undoMix=makeButton(actions,tr("Avant estimation","Undo estimate"),()=>d.run(()=>d.restoreMix()));
   this.undoMix.toolTip=tr("Rétablir les dosages des raies estimées tels qu’ils étaient avant le dernier calcul.",
      "Restore the estimated rows to their values before the last estimate.");
   this.linearUndoTip=this.undoMix.toolTip;commands.add(this.undoMix);
   for(let b of [this.haReset,this.estimateAllButton,this.estimateButton,this.undoMix])suiteFitButton(b);
   right.add(actions);
   this.naturalEstimateTip=tr(
      "Un clic mesure le bruit et le contraste des raies cochées et du RGB avant STF. La courbe de fond vise environ deux fois le bruit au-dessus de la médiane, en limitant la perte de signal faible. Le dosage tient compte des hautes lumières. Hα et SII se partagent la contribution rouge. Les raies trop faibles et les fonds désactivés sont conservés. Ajuster ensuite les curseurs. Le calcul ne se relance pas seul.",
      "Click once to measure noise and contrast of the selected lines and RGB before STF. The background curve targets about two noise sigmas above the median while limiting loss of faint emission. Strength accounts for highlight headroom. Hα and SII share the red contribution. Weak lines and disabled curves are left alone. Fine-tune the sliders afterwards. No automatic re-estimation.");
   for(let i=0;i<3;i++){
      const route=[tr("SII renforce le rouge. Avec Hα, l’estimation partage le dosage rouge entre les deux raies.","SII enhances red. With Hα, the estimate shares the red gain between both lines."),
         tr("Hα renforce le rouge. Hβ simulé envoie une fraction de ce signal au bleu.","Hα enhances red. Simulated Hβ sends a fraction of this signal to blue."),
         tr("OIII renforce le vert et le bleu. Modifier la répartition pour changer la teinte.","OIII enhances green and blue. Adjust the split to change the hue.")][i];
      this.checks[i].toolTip=route+tr(" En mixage naturel, décocher pour exclure cette raie du calcul sans perdre ses réglages.",
         " In Natural mix, uncheck to omit this line without losing its settings.");
      this.kinds[i].toolTip+=tr(" Avec un RGB linéaire, choisir une raie linéaire. Avec un RGB étiré, indiquer l’état réel de la raie. Le mixage naturel n’étire pas la raie avant injection.",
         " Use linear lines with linear RGB. With stretched RGB select the actual line type. Natural mix does not stretch lines before injection.");
   }
   this.screen.toolTip=tr("La STF éclaire les images linéaires à l’écran. Le RGB créé reprend cet affichage. Les mesures, l’histogramme DATA et les pixels enregistrés sont indépendants de la STF.",
      "STF makes linear images visible. The output window uses the same display. Estimation, DATA histogram and saved pixels are independent of STF.");
   this.screenMode.toolTip=tr("Adaptative recalcule la STF après chaque modification. RGB initial garde la luminosité de départ pour comparer les dosages. Figée conserve l’affichage du résultat au moment du clic. Toutes trois utilisent le champ complet.",
      "Adaptive recalculates the display after each change. Input RGB keeps the original brightness reference. Frozen holds the current result display. All three use the full field.");
   this.prepareButton.toolTip=tr("Relit les sources alignées et prépare un aperçu réduit. À utiliser après un changement de source. Pour un simple réglage manuel, cliquer sur Actualiser.",
      "Reread the aligned inputs and build the reduced preview after changing sources. For manual tuning, click Update.");
   this.updateButton.toolTip=tr("Recalcule l’aperçu avec les valeurs actuelles sans relancer l’estimation. Seules les raies dont le lissage a changé sont relues.",
      "Refresh with current values without running the estimator again. Only lines whose smoothing changed need to be read again.");
   this.settings.stfLink.toolTip=tr("À 100 %, une STF commune préserve les rapports de couleur à l’écran. À 0 %, chaque canal s’affiche séparément. Utiliser une liaison forte pour juger la teinte.",
      "At 100%, a shared STF preserves channel ratios on screen. At 0%, each channel is stretched separately. Use strong linking to judge color.");
   this.settings.stfMedian.toolTip=tr("Augmenter pour éclaircir le fond à l’écran. Avec une STF figée, sélectionner une autre STF pour retrouver ce réglage. Les pixels restent identiques.",
      "Raise to brighten the display. Switch away from Frozen STF to edit this value. This does not change pixel data.");
   this.naturalEstimateTip=nbHint(this.naturalEstimateTip+"\n"+tr(
      "Avec Hα et SII, applique la méthode rouge choisie. Le partage vert / bleu de l’OIII reste inchangé. Pour le recalculer, cliquer sur « Estimer la balance » à côté de « Vert dans OIII ».",
      "With Hα and SII, uses the selected red method. The OIII split is kept. To recalculate it, click Estimate balance next to OIII to green."));this.linearEstimateTip=nbHint(this.linearEstimateTip);
   for(let c of [this.gate,this.screen,this.screenMode,this.prepareButton,this.updateButton,this.recipe,this.rgbType,
      ...this.haModeControls.map(x=>x.control),...this.naturalPanels.map(g=>g.curve),...this.kinds,...this.checks])
      if(c.toolTip)c.toolTip=nbHint(c.toolTip);
   for(let n of Object.values(this.settings)){
      n.toolTip=n.label.toolTip=n.edit.toolTip=nbHint(n.toolTip);
      n.slider.toolTip=nbHint(n.toolTip+"\n"+n.slider.toolTip.split("\n").slice(-1)[0]);
      for(let b of [n.less,n.more])b.toolTip=nbHint(b.toolTip);
   }
   this.status=wrap(d,28);right.add(this.status);right.add(this.outputInfo);
   let body=row();body.add(left);body.add(right,100);
   let foot=row(),instance=new ToolButton(d);instance.setScaledFixedSize(24,24);instance.toolTip=tr("Nouvelle instance","New instance");
   instance.icon=d.scaledResource(":/process-interface/new-instance.png");
   instance.onMousePress=()=>{if(!d.busy){d.commitEdits();suiteExport(4);host.newInstance();}};
   foot.add(instance);
   foot.add(makeButton(d,tr("Réinitialiser les réglages","Reset settings"),()=>d.resetOptions()));
   foot.addStretch();
   foot.add(this.createButton=makeButton(d,tr("Créer le RGB enrichi","Create blended RGB"),()=>d.run(()=>d.create())));
   foot.add(makeButton(d,tr("Fermer","Close"),()=>{if(!d.busy)host.ok();}));
   this.sizer=stack();this.sizer.margin=8;
   this.sizer.add(header);this.sizer.add(guide);this.sizer.add(this.hint);this.coach=suiteCoach(this,this.guideLabels,4,tr,this.sizer);this.sizer.add(body,100);this.sizer.add(foot);
   this.timer=new Timer;this.timer.periodic=false;this.timer.interval=.3;
   this.timer.onTimeout=()=>{if(d.cache&&!d.busy&&d.host.active===d&&nbP.delay>=0)d.run(()=>d.renderNB());};
   this.refreshSourceLists();
}
sourceIOBusy(){return this.busy;}
sourceIssue(){
   try{nbInputs(this);return "";}catch(e){return errText(e);}
}
commitEdits(){
   if(this.updating||this.busy||this.committing)return;
   this.committing=true;
   try{for(let c of this.controls)if(c.enabled)c.evaluate();}finally{this.committing=false;}
}
run(fn){
   if(this.busy)return null;
   try{
      this.commitEdits();this.timer.stop();this.blink.stop();this.busy=true;this.enabled=false;
      return fn();
   }catch(e){
      this.status.text=errText(e);console.criticalln(errText(e));if(e.stack)console.writeln(e.stack);
      showError(this,sourceHtml(errText(e)));return null;
   }finally{this.enabled=true;this.busy=false;this.updateNB();}
}
openInput(i){
   if(this.busy)return;
   try{
      let p=new OpenFileDialog;p.loadImageFilters();p.multipleSelections=false;
      if(!p.execute())return;
      let views=sourceWindowsForPath(p.filePath||p.fileName).windows.filter(w=>supportedSourceImage(w.mainView.image)&&w.mainView.image.isColor==(i==0));
      this.refreshSourceLists();
      if(views.length!=1)throw Error(tr("Sélectionner dans la liste la vue adaptée à cette entrée.","Pick the matching view from the list."));
      this.assign(i,views[0].mainView);
   }catch(e){showError(this,sourceHtml(errText(e)));}
}
selectLine(j,selected){
   nbP.enabled[j]=selected;
   if(nbP.naturalEnabled)nbP.naturalEnabled[j]=selected;
}
assign(i,v){
   if(this.busy||this.updating)return;
   if(v&&!v.isNull&&(!supportedSourceImage(v.image)||v.image.isColor!=(i==0))){
      this.refreshSourceLists();
      this.status.text=i==0?tr("Choisir une image RGB couleur.","Select an RGB colour image."):tr("Choisir une image monochrome.","Select a monochrome image.");return;
   }
   if(i===0&&(!v||v.isNull||nbP.ids[0]!==v.id))nbForgetScreen();
   nbP.ids[i]=v&&!v.isNull?v.id:"";
   if(i>0&&i<4){
      if(nbLinked(i-1))nbP.kind[i-1]=0;
      this.selectLine(i-1,!!nbP.ids[i]);
   }
   if(i==4&&!nbP.ids[i])nbP.invert=false;
   this.refreshSourceLists();this.change(true);
}
useContinuum(){
   let lines=this.host.mono.checkedContinuumLines();
   if(!lines.length){this.status.text=tr("Charger et cocher les raies dans Retrait du continuum.","Load and enable lines in Continuum subtraction.");return;}
   for(let j=0;j<3;j++){
      this.selectLine(j,lines.includes(j));if(nbP.enabled[j])nbP.kind[j]=2;
   }
   this.refreshSourceLists();this.change(true);
}
syncValues(){
   let was=this.updating;this.updating=true;
   try{
      for(let j=0;j<3;j++){this.checks[j].checked=nbLineSwitches()[j];this.kinds[j].currentItem=nbP.kind[j];}
      for(let a of this.amounts)a.n.setValue(nbP.weights[a.j][a.c]);
      this.recipe.currentItem=nbNatural(nbP)?1:0;
      this.naturalPanels.forEach((g,i)=>g.curve.checked=nbP[nbLineKey[i]+"Curve"]);
      this.split.checked=nbP.individual;this.linkModes.checked=nbP.linkModes;
      this.lineSmooth.forEach((v,j)=>v.setValue(nbP.sigmas[j]));
      this.channelMethods.forEach((v,j)=>v.currentItem=nbP.modes[j]);
      for(let a of this.haModeControls)a.control.currentItem=nbP.haModes[a.c];
      for(let k in this.settings)this.settings[k].setValue(nbControlState(k)[k]);
      this.redControls();
      this.overlay.checked=nbP.overlay;this.screenMode.currentItem=nbDisplayPrefs(nbP).stfMode;
      this.rgbType.currentItem=nbP.linearRGB?1:0;this.screen.checked=nbDisplayPrefs(nbP).stf;this.normalize.checked=nbP.normalize;
      this.linearMode.currentItem=nbP.linearMean?1:0;this.linearLevels.currentItem=nbP.linearMatch;
      this.mode.currentItem=nbP.mode;this.levels.currentItem=nbP.match;this.invert.checked=nbP.invert;
      this.histModeCombo.currentItem=nbP.histMode;this.histScaleCombo.currentItem=nbP.histScale;
      this.histZoomCombo.currentItem=nbP.histZoom;this.histViewport();
      this.size.currentItem=nbP.size;this.delay.currentItem=[.1,.3,.5,-1].indexOf(nbP.delay);this.gate.checked=nbP.gate;
   }finally{this.updating=was;}
}
viewIds(){
   let ids=nbP.ids.slice();for(let i=0;i<3;i++)if(nbLinked(i))ids[i+1]=ctId(i,ctMode()==1);
   return ids;
}
refreshSourceLists(){
   this.updating=true;
   try{
      let ids=this.viewIds();
      for(let i=0;i<5;i++){
         let v=findView(ids[i]),link=i>=1&&i<=3&&nbLinked(i-1);
         refreshImageRow(this.lists[i],this.dims[i],v);
         this.lists[i].enabled=this.opens[i].enabled=!link;
         this.clears[i].enabled=!!v||link||!!nbP.ids[i];
      }
      this.syncValues();
   }finally{this.updating=false;}
   let stale=false;
   if(this.cache)try{stale=this.cache.key!=nbInputs(this).key;}catch(e){stale=true;}
   if(stale)this.dropCache();
   this.updateNB();
}
dropCache(){
   this.redMessage="";this.timer.stop();this.cache=null;this.previewDirty=true;this.hasResult=false;
   this.blink.clear();if(this.region)this.region.clear();this.previewBox.setBitmap(null);
   this.stats.text=this.stats.toolTip="";this.status.text="";this.outputKey="";
   this.histRecord=null;this.showHistogram();
}
change(reload=false){
   if(this.updating||this.busy)return;
   this.outputKey="";this.previewDirty=true;this.blink.clear();
   if(reload)this.dropCache();
   this.updateNB();
   if(!reload&&this.cache)this.schedulePreview();
}
schedulePreview(){
   this.timer.stop();
   if(!this.cache||this.busy||nbP.delay<0||this.host.active!==this)return;
   this.timer.interval=nbP.delay;this.timer.start();
}
histViewport(value){
   let prev=this.updating;this.updating=true;
   try{
      let h=this.histRecord,lo=h?h.low:0,span=h?h.high-h.low:1,z=HIST_ZOOMS[nbP.histZoom];
      if(Number.isFinite(value))nbP.histLeft=(value-lo)/span;
      nbP.histLeft=clamp(nbP.histLeft,0,1-1/z);
      this.histStartControl.setRange(lo,lo+span*(1-1/z));
      this.histStartControl.setValue(lo+span*nbP.histLeft);
      this.histStartControl.enabled=z>1;
      this.histControl.setViewport(z,nbP.histLeft);
   }finally{this.updating=prev;}
}
histTitle(){
   let h=this.histRecord;
   this.histGroup.title=tr("5 · Histogramme DATA · ","5 · DATA histogram · ")+
      (!h?tr("RGB enrichi","Blended RGB"):this.previewDirty&&(!this.cache||h.key!==nbHistKey(this.cache,nbP))?tr("à actualiser","update pending"):
       h.final?tr("image finale","final image"):tr("aperçu","preview"))+tr(" · avant STF"," · before STF");
}
showHistogram(){
   let h=this.histRecord,mode=nbP.histMode,sel=mode?[mode-1]:[0,1,2],ctl=this.histControl;
   let colors=[0xfff05656,0xff51d278,0xff5d9efa,0xffe3e3e3];
   ctl.setScale(nbP.histScale);
   ctl.setDomain(h?h.low:0,h?h.high:1);ctl.showZero=!!h&&h.low<0;
   let data=h?sel.map(i=>h.hist[i]):[new Uint32Array(nbBins)],inks=sel.map(i=>colors[i]);
   ctl.dottedCurves=0;
   if(nbP.overlay&&h){
      ctl.dottedCurves=data.length;
      for(let i of sel){data.push(h.before[i]);inks.push([0xffffa4a4,0xffa4efbb,0xffa6cfff,0xfffbc26a][i]);}
   }
   ctl.toolTip=this.overlay.toolTip;
   ctl.setData(data,inks,[]);
   this.histTitle();this.histViewport();
}
previewHistogram(plan,result,mode,block){
   if(this.histRecord&&this.histRecord.key===nbHistKey(plan.cache,plan.p))return;
   let data=mode===0?result:nbMerge(plan,block,0);
   let t=nbLinearMatrix(plan.p)?nbRange(plan.p,data.minimum,data.maximum):null;
   let h=t&&!t.applied?nbHistNew(plan,false,data.minimum,data.maximum):nbHistNew(plan,false);
   nbHistAdd(h,data.rgb,t);nbHistAdd(h,block.rgb,null,true);
   this.histRecord=h;this.showHistogram();
}
chooseScreen(i){
   if(this.updating||this.busy)return;
   let prefs=nbDisplayPrefs(nbP);
   if(i===2&&(!this.cache||!prefs.stf)){
      this.screenMode.currentItem=prefs.stfMode;
      this.status.text=tr("Préparer l’aperçu avant de figer la STF.","Prepare the preview before freezing the STF.");return;
   }
   this.run(()=>{
      if(i===2){
         let plan=this.plan(),mix=nbMerge(plan,nbBlock(plan,null));
         prefs.frozen=nbDisplay(plan.p,mix,0).stf;
      }else prefs.frozen=null;
      prefs.stfMode=i;this.screenMode.currentItem=i;
      if(this.cache)this.renderNB();
   });
}
updateScope(issue){
   if(!this.scope||!this.estimateButton)return;
   const available=nbLinearMatrix(nbP)||nbNatural(nbP);
   let selected=this.region&&this.region.rect&&this.region.local,missing=available&&this.scope.currentItem===1&&!selected;
   const ok=available&&!(issue===undefined?this.sourceIssue():issue);
   this.estimateButton.enabled=ok&&!missing;
   this.estimateAllButton.enabled=nbNatural(nbP)&&ok&&!missing;
   this.oxygenEstimate.enabled=ok&&nbNatural(nbP)&&nbLinesUsed().includes(2)&&!missing;
   this.redEstimate.enabled=ok&&nbRedPair(nbP)&&nbRedGains(nbP).total>0&&(!missing||nbP.redMode===1);
   this.scope.styleSheet=missing?"QComboBox { color:#92441e; background-color:#ffebd4; }":"";
   if(available&&this.region&&this.scope.currentItem===1){
      if(missing)this.region.notice(tr("Préparer puis tracer un rectangle pour estimer.","Prepare, then draw a rectangle to estimate."));
      else this.region.notice(tr("Estimation locale · ","Local estimate · ")+this.region.rect.width+" × "+this.region.rect.height+" px");
   }
}
// Both red intensities show the gains actually applied, before global
// strength. A fresh edit makes these two displayed values the new baseline.
editRed(key,v){
   if(nbRedDisplay(nbP,key)===v)return;
   let a=nbRedDisplay(nbP,"haAmount"),b=nbRedDisplay(nbP,"siiAmount");
   if(nbP.redMode===1)a=b=v;
   else if(key==="haAmount")a=v;
   else b=v;
   // Editing sulfur after moving the balance must not move Hβ in blue.
   nbP.redHbBase=key==="siiAmount"&&nbP.redMode!==1&&nbHbBase(nbP)!==a?nbHbBase(nbP):null;
   nbP.haAmount=a;nbP.siiAmount=b;nbP.redSII=null;
   this.redMessage=nbP.redMode===1?tr("Intensités liées · même gain sur les deux raies.","Linked strengths · identical gain on both lines."):
      tr("Intensités manuelles · la balance suit les deux curseurs.","Manual strengths · balance follows the two sliders.");
   this.change();
}
chooseRed(i){
   if(this.updating||this.busy||!nbRedPair(nbP)||i===nbP.redMode)return;
   this.commitEdits();
   nbP.redMode=i;nbP.redSII=i===2?25:null;
   this.redMessage="";this.estimateRecord=null;
   this.change();
}
moveRed(value){
   if(this.busy||this.updating||!nbRedPair(nbP))return;
   let v=nbRedTick(value);
   if(nbRedTick(nbRedGains(nbP).share)===v)return;
   if(nbP.redMode===1&&v!==50){nbP.redMode=0;this.estimateRecord=null;}
   nbP.redSII=v;
   this.redMessage=tr("Manuel · double-clic pour revenir à 50/50.","Manual · double-click to return to 50/50.");
   this.change();
}
redControls(){
   let pair=nbRedPair(nbP),was=this.updating;
   this.updating=true;
   try{
      this.redPanel.visible=pair;
      this.redMethod.enabled=pair;
      this.redMethod.currentItem=nbP.redMode;
      let a=nbRedGains(nbP),pct=nbRedTick(a.share);
      this.redEdits[0].setValue((1000-Math.round(10*pct))/10);
      this.redEdits[1].setValue(pct);this.redSlider.value=Math.round(pct*10);
      for(let k of ["siiAmount","haAmount"]){
         let n=this.settings[k],v=nbRedDisplay(nbP,k);
         if(n.value!==v)n.setValue(v);
      }
      let active=pair&&a.total>0&&a.total<2000;
      this.redMinus.enabled=active&&a.sii>0&&a.ha<1000;
      this.redPlus.enabled=active&&a.ha>0&&a.sii<1000;
      for(let c of [this.redSlider,...this.redEdits])c.enabled=active;
      if(!pair)return;
      let msg=this.redMessage||[
         tr("Estimer la balance répartit le gain rouge actuel selon le signal et le bruit.","Estimate balance divides the current red gain using signal and noise."),
         tr("Gain commun sur les deux raies préparées. Pour le conserver, rester à 50/50.","Same gain on both prepared lines. Stay at 50/50 to keep it."),
         tr("L’estimation réserve au moins 75 % du gain rouge à Hα. Ajustement libre ensuite.","Estimation assigns at least 75% of red gain to Hα. Fine-tune afterwards.")
      ][nbP.redMode];
      if(!a.total)msg=tr("Régler une intensité ou cliquer sur Estimer le mixage.","Set a strength or click Estimate mix.");
      if(a.total>1000&&nbP.redSII!=null&&nbP.redSII!==pct)
         msg=tr("Balance limitée par le maximum de 1 000 % par raie.","Balance limited by the 1000% maximum per line.");
      let applied=i=>(100*nbChannelWeights(nbP,i)[0]).toFixed(2);
      let detail=tr("Gains R appliqués","Applied R gains")+"  ·  Hα "+applied(1)+" %  +  SII "+applied(0)+" %";
      this.redInfo.text=detail+"     "+msg;
      this.redInfo.toolTip=nbHint(detail+"\n"+msg+"\n"+tr(
         "Gains de Hα et SII après la balance, l’injection rouge et l’injection globale, avant la fusion. Les intensités de départ restent inchangées lorsque vous déplacez les deux curseurs d’injection.",
         "Hα and SII gains after balance, red strength and global strength, before blending. Moving either strength slider leaves the underlying line amounts unchanged."));
   }finally{this.updating=was;}
}
estimateOxygen(){
   if(!nbNatural(nbP)||!nbLinesUsed().includes(2))return null;
   const local=this.scope.currentItem===1;
   let area=local&&this.region&&this.region.local?this.region.rect:null;
   if(local&&!area){this.updateScope();return null;}
   let plan=this.plan();
   this.status.text=tr("Mesure du vert et du bleu sur les structures OIII…","Measuring green and blue on OIII structures…");
   const r=nbEstimateArea({...plan,parts:plan.parts.filter(t=>t.src.line===2)},area,nbEstimateOxygen);
   nbAbort();
   if(!r.count){
      this.status.text=tr("Balance OIII conservée · ","OIII balance kept · ")+r.issue;
      console.writeln("RGB + NB · "+this.status.text);
      return r;
   }
   const prev=this.estimateRecord,old=nbP.oiiiGreen,oldView=this.inspect.currentItem;
   r.key=this.estimateKey();
   const same=prev&&prev.oxygenOnly&&prev.key===r.key&&old===prev.values.oiiiGreen;
   r.before={oiiiGreen:same?prev.before.oiiiGreen:old};
   try{
      nbP.oiiiGreen=r.values.oiiiGreen;
      this.estimateRecord=r;this.outputKey="";this.inspect.currentItem=0;
      this.syncValues();this.renderNB();
   }catch(e){
      nbP.oiiiGreen=old;this.estimateRecord=prev;this.inspect.currentItem=oldView;
      this.syncValues();this.previewDirty=true;throw e;
   }
   console.writeln("RGB + NB · "+this.oxygenFeedback(r));
   return r;
}
oxygenFeedback(r){
   let a=r.values.oiiiGreen;
   return (r.area?tr("Zone 1:1","1:1 region"):tr("Image entière","Full image"))+
      " · "+r.measured+tr(" points · OIII estimé"," samples · OIII estimate")+
      " · "+rgbLabel(1)+" "+a.toFixed(1)+" % / B "+(100-a).toFixed(1)+" %"+
      (a===nbP.oiiiGreen?tr(" · ajustable"," · editable"):tr(" · ajusté manuellement"," · edited manually"));
}

estimateRed(){
   if(!nbRedPair(nbP)||!nbRedGains(nbP).total)return null;
   let common=nbP.redMode===1;
   let local=!common&&this.scope.currentItem===1;
   let area=local&&this.region&&this.region.local?this.region.rect:null;
   if(local&&!area){this.updateScope();return null;}
   let plan=this.plan(),r;
   if(common)r={rows:[],values:{redSII:50},count:2,measured:0};
   else{
      this.status.text=tr("Mesure du signal Hα et SII…","Measuring Hα and SII…");
      r=nbEstimateArea({...plan,parts:plan.parts.filter(t=>t.src.line!==2)},area,a=>nbEstimateNatural(a,true));
      nbAbort();
   }
   if(!Number.isFinite(r.values.redSII)){
      this.redMessage=r.issue||r.redIssue||tr("Signal insuffisant. Balance inchangée.","Insufficient signal. Balance unchanged.");
      this.updateNB();return r;
   }
   let prev=this.estimateRecord,old=nbP.redSII,oldView=this.inspect.currentItem;
   let same=prev&&prev.redOnly&&prev.key===this.estimateKey()&&old===prev.values.redSII;
   r.key=this.estimateKey();r.natural=true;r.redOnly=true;r.before={redSII:same?prev.before.redSII:old};
   try{
      nbP.redSII=r.values.redSII;
      this.redMessage=common?tr("Gain commun · 50/50 sur les signaux préparés.","Common gain · 50/50 on prepared signals."):
         (local?tr("Zone 1:1","1:1 region"):tr("Image entière","Full image"))+" · "+r.measured+tr(" points · ajustable"," points · editable");
      this.estimateRecord=r;this.outputKey="";this.inspect.currentItem=0;
      this.syncValues();this.renderNB();
   }catch(e){
      nbP.redSII=old;this.estimateRecord=prev;this.redMessage="";this.inspect.currentItem=oldView;
      this.syncValues();this.previewDirty=true;throw e;
   }
   console.writeln("RGB + NB · "+this.redMethod.itemText(nbP.redMode)+" · "+this.redInfo.text);
   return r;
}


estimateKey(){
   return this.cache?JSON.stringify([this.cache.key,this.cache.rows.map(s=>nbSigma(nbP,s.line)),nbP.linearRGB,nbP.linearMean,nbP.linearMatch,nbP.invert]):"";
}
estimateNatural(all=false){
   if(!nbNatural(nbP))return null;
   let local=this.scope.currentItem===1;
   let area=local&&this.region&&this.region.local?this.region.rect:null;
   if(local&&!area){this.updateScope();return null;}
   const plan=this.plan(),oldMessage=this.redMessage;
   if(all)this.status.text=tr("Calcul des intensités, des fonds et des balances…","Estimating strengths, sky levels and balances…");
   const r=nbEstimateArea(plan,area,all?nbEstimateAll:nbEstimateNatural);
   nbAbort();
   if(all&&!r.count){
      this.status.text=tr("Réglages conservés · ","Settings kept · ")+(r.issue||r.redIssue||r.oxygenIssue||
         tr("Signal insuffisant. Vérifier la zone et le masque.","Insufficient signal. Check the region and mask."));
      console.writeln("RGB + NB · "+this.status.text);
      return r;
   }
   let prev=this.estimateRecord,oldView=this.inspect.currentItem;
   let lines=nbLinesUsed(),before=nbFitRead(nbP,lines);
   before.redSII=nbP.redSII;before.redHbBase=nbP.redHbBase;before.oiiiGreen=nbP.oiiiGreen;
   if(r.values.haAmount!==undefined)r.values.redHbBase=null;
   r.key=this.estimateKey();r.before={};
   // An identical second click should still undo to the pre-estimate values.
   let same=prev&&prev.natural&&!prev.redOnly&&!prev.oxygenOnly&&prev.key===r.key&&prev.count&&
      !!prev.all===all&&(!all||(JSON.stringify(prev.area)===JSON.stringify(r.area)&&
         JSON.stringify(prev.values)===JSON.stringify(r.values)))&&
      Object.keys(prev.values).every(k=>prev.values[k]===before[k]);
   for(let k of Object.keys(r.values))
      r.before[k]=same&&Object.prototype.hasOwnProperty.call(prev.before,k)?prev.before[k]:before[k];
   try{
      this.redMessage=all&&r.redIssue?r.redIssue:"";
      if(r.count){
         Object.assign(nbP,r.values);
         this.inspect.currentItem=0;this.outputKey="";
      }
      this.estimateRecord=r;this.syncValues();this.renderNB();
   }catch(e){
      Object.assign(nbP,before);this.inspect.currentItem=oldView;this.redMessage=oldMessage;
      this.estimateRecord=prev;this.syncValues();this.previewDirty=true;throw e;
   }
   console.writeln("RGB + NB · "+(all?this.estimateAllButton.text:tr("Mixage naturel","Natural mix"))+" · "+r.measured+
      tr(" points"," samples")+(r.area?" · ROI "+r.area.join(", "):""));
   if(r.issue)console.writeln(r.issue);
   for(let t of r.rows){
      const amount=all&&t.id!==2?nbRedDisplay(nbP,nbLineKey[t.id]+"Amount"):t.amount;
      console.writeln(nbLines[t.id]+" · σ "+t.noise.toPrecision(4)+" · "+
         (t.ok?amount.toFixed(1)+" % · "+(t.floor===null?tr("fond inchangé","sky unchanged"):
            tr("fond ","sky ")+t.floor.toFixed(6)):t.reason+tr(" · inchangé"," · unchanged")));
   }
   if(all){
      console.writeln(this.balanceSummary(r));
      if(r.redIssue)console.writeln(r.redIssue);
      if(r.oxygenIssue)console.writeln(r.oxygenIssue);
   }
   return r;
}
balanceSummary(r){
   let parts=[];
   function split(pair,share){
      return pair+" "+(100-share).toFixed(1)+" / "+share.toFixed(1)+" %";
   }
   if(nbRedPair(nbP))
      parts.push(r.redIssue?tr("Hα/SII conservés","Hα/SII kept"):split("Hα/SII",nbRedGains(nbP).share));
   if(r.oxygenIssue)parts.push(tr("Balance OIII conservée","OIII split kept"));
   else if(r.values.oiiiGreen!==undefined)parts.push(split("OIII "+rgbLabel(1)+"/B",100-nbP.oiiiGreen));
   return parts.join(" · ");
}
naturalFeedback(r){
   let notes=[];
   for(let t of r.rows){
      const id=nbLineKey[t.id];
      let same=["Amount","Floor","Fine"].every(s=>r.values[id+s]===undefined||r.values[id+s]===nbP[id+s]);
      if(r.all&&t.id!==2&&r.values.redSII!==undefined)same=same&&r.values.redSII===nbP.redSII;
      if(r.all&&t.id===2&&r.values.oiiiGreen!==undefined)same=same&&r.values.oiiiGreen===nbP.oiiiGreen;
      let state=!t.ok?tr("conservé","kept"):same?tr("estimé","estimated"):tr("ajusté","adjusted");
      let applied=t.id===2?nbP.oiiiAmount:nbRedDisplay(nbP,id+"Amount");
      let detail=!t.ok?t.reason:applied.toFixed(1)+" %  ·  "+
         (nbP[id+"Curve"]?tr("fond ","sky ")+nbFloor(nbP,t.id).toFixed(6):tr("courbe désactivée","curve off"));
      notes.push(nbLines[t.id]+" · "+state+" · "+detail);
   }
   this.summary.text=r.issue||notes.join("\n");
   let area=r.area?tr("Zone ","Region ")+r.area[2]+" × "+r.area[3]:tr("Image entière","Full image");
   if(r.all){
      const balances=this.balanceSummary(r);
      this.outputInfo.text=area+" · "+r.measured+tr(" points"," samples")+(balances?" · "+balances:"")+
         (r.count<r.rows.length||r.oxygenIssue?tr(" · Vérifier les mesures"," · Check results"):
            tr(" · Ajustable"," · Editable"));
      this.outputInfo.toolTip=nbHint([r.redIssue,r.oxygenIssue,this.estimateAllButton.toolTip].filter(Boolean).join("\n"));
      return;
   }
   let note=r.issue||r.redIssue||(!r.count?tr("Mesure insuffisante. Réglages conservés.","Insufficient signal. Kept existing settings."):
      r.count<r.rows.length?tr("Les raies sans mesure fiable conservent leurs réglages. Vérifier les lignes sous l’histogramme.",
         "Unreliable lines retain their settings. Review the notes below the histogram."):
      tr("Ajuster les curseurs à la main. « Avant estimation » rétablit les valeurs précédentes.",
         "Fine-tune manually. Undo estimate restores the previous settings."));
   this.outputInfo.text=area+" · "+r.measured+tr(" points · "," samples · ")+note;
}


estimateMix(){
   if(nbNatural(nbP))return this.estimateNatural();
   if(!nbLinearMatrix(nbP))return null;
   let plan=this.plan(),before=nbP.weights.map(row=>row.slice()),oldStrength=nbP.globalNB;
   this.status.text=tr("Estimation sur les données linéaires…","Estimating from linear data…");
   let local=this.scope.currentItem===1;
   let a=local&&this.region&&this.region.local?this.region.rect:null;
   if(local&&!a){this.updateScope();return null;}
   let result=nbEstimateArea(plan,a);
   nbAbort();
   let prev=this.estimateRecord,oldView=this.inspect.currentItem;
   result.key=this.estimateKey();result.before=before;result.beforeStrength=oldStrength;
   if(prev&&prev.key===result.key&&prev.count&&oldStrength===100&&JSON.stringify(before)===JSON.stringify(result.weights)){
      result.before=prev.before;result.beforeStrength=prev.beforeStrength;
   }
   if(result.count){
      nbP.globalNB=100;nbP.weights=result.weights.map(r=>r.slice());
      this.inspect.currentItem=0;this.outputKey="";
   }
   this.estimateRecord=result;this.syncValues();
   try{
      this.renderNB();
   }catch(e){
      nbP.globalNB=oldStrength;nbP.weights=before;this.estimateRecord=prev;this.inspect.currentItem=oldView;
      this.syncValues();this.previewDirty=true;throw e;
   }
   if(result.area)console.writeln("RGB + NB · ROI x, y, w, h = "+result.area.join(", "));
   console.writeln("RGB + NB · "+tr("Estimation sur ","Estimate from ")+result.measured+tr(" points · "," samples · ")+
      (nbP.linearMean?tr("Moyenne pondérée","Weighted mean"):tr("Addition","Add")));
   if(result.issue)console.writeln(result.issue);
   for(let t of result.rows){
      console.writeln(nbLines[t.id]+" · "+tr("contraste ","contrast ")+t.signal.toPrecision(4)+" · σ "+t.noise.toPrecision(4)+
         (t.ok?" · "+t.weights.map((v,c)=>rgbLabel(c)+" "+v.toFixed(1)+" %").join("  "):
            tr(" · estimation incertaine, coefficients conservés"," · no reliable estimate, previous weights kept")));
   }
   return result;
}
restoreMix(){
   let r=this.estimateRecord;
   if(!r||!r.count||r.key!=this.estimateKey())return;
   if(r.natural){
      if(!r.oxygenOnly)this.redMessage="";
      Object.assign(nbP,r.before);
      this.estimateRecord=null;this.outputKey="";
      this.syncValues();this.renderNB();return;
   }
   for(let t of r.rows)if(t.ok)nbP.weights[t.id]=r.before[t.id].slice();
   nbP.globalNB=r.beforeStrength;
   this.estimateRecord=null;this.outputKey="";
   this.syncValues();this.renderNB();
}
mixFeedback(issue){
   this.outputInfo.toolTip="";
   let r=this.estimateRecord,linear=nbLinearMatrix(nbP);
   let natural=nbNatural(nbP);
   this.actions.visible=natural||linear;this.haReset.visible=this.estimateAllButton.visible=natural;
   this.estimateButton.toolTip=natural?this.naturalEstimateTip:this.linearEstimateTip;
   this.undoMix.toolTip=natural?tr("Annule le dernier calcul pour retrouver les intensités et les fonds précédents, y compris le réglage fin. Les autres paramètres restent tels quels. Disponible tant que les données et le lissage restent les mêmes.",
      "Undo the last estimate to restore prior strengths and sky levels, including fine offsets. Other settings stay unchanged. Available while the data and smoothing are unchanged."):this.linearUndoTip;
   this.scope.toolTip=tr("Image entière échantillonne le champ complet. Pour Zone 1:1, préparer puis tracer un rectangle avec du fond et de la nébulosité. Éviter les étoiles brillantes. Le masque est pris en compte. Le réglage s’applique ensuite à toute l’image.",
      "Full image samples the entire field. For a 1:1 region, prepare and draw a rectangle containing sky and emission. Avoid bright stars. The mask is honored. The resulting settings apply to the entire image.");
   this.scope.toolTip=nbHint(this.scope.toolTip);
   this.undoMix.toolTip=nbHint(this.undoMix.toolTip);
   this.estimateButton.visible=this.undoMix.visible=this.scope.visible=linear||natural;
   this.updateScope(issue);
   if(r&&(r.key!==this.estimateKey()||!!r.natural!==natural))this.estimateRecord=r=null;
   this.undoMix.enabled=(linear||natural)&&!issue&&!!(r&&r.count);
   if(issue)return;
   if(natural){
      if(r&&r.all){
         this.undoMix.toolTip=nbHint(tr("Rétablit en une fois les intensités, les fonds et les balances modifiés par « Tout estimer ». Les curseurs d’injection restent inchangés.",
            "Restore all strengths, sky levels and balances changed by Estimate all in one step. The injection sliders stay unchanged."));
         this.naturalFeedback(r);
      }else if(r&&r.oxygenOnly){
         this.outputInfo.text=this.oxygenFeedback(r);
         this.undoMix.toolTip=nbHint(tr("Rétablit uniquement le partage vert / bleu de l’OIII avant l’estimation. Les intensités, les fonds et la balance Hα / SII restent inchangés.",
            "Restore only the previous OIII green / blue split. Strengths, sky settings and the Hα / SII balance stay unchanged."));
      }else if(r&&r.redOnly){
         this.outputInfo.text=tr("Seule la balance rouge a été estimée. « Avant estimation » rétablit la répartition précédente.",
            "Only red balance was estimated. Undo estimate restores the previous split.");
         this.undoMix.toolTip=this.outputInfo.text;
      }else if(r)this.naturalFeedback(r);
      return;
   }
   if(!linear||!r){
      if(!nbNatural(nbP)&&nbP.globalNB!==100)this.summary.text=nbLinesUsed().map(i=>nbLines[i]+" · "+nbEffectiveText(i)).join("\n");
      return;
   }
   let notes=[];
   for(let t of r.rows){
      let weights=nbP.weights[t.id],same=weights.every((x,j)=>x===r.weights[t.id][j]);
      let label=!same?tr("ajusté","adjusted"):t.ok?tr("estimé","estimated"):tr("inchangé","unchanged");
      notes.push(nbLines[t.id]+" · "+label+"   "+nbEffectiveText(t.id));
   }
   let area=r.area?tr("Zone ","Region ")+r.area[2]+" × "+r.area[3]+" px · ":tr("Image entière · ","Full image · ");
   this.summary.text=r.issue||notes.join("\n");
   this.outputInfo.text=area+(!r.count?tr("Aucune estimation fiable. Les dosages ont été conservés.","No reliable estimate. Weights have been kept."):
      r.count!=r.rows.length?tr("Les raies sans estimation fiable conservent leurs dosages. Les vérifier avant la création.",
         "Lines without a reliable estimate keep their previous weights. Check them before creating the image."):
      tr("Estimation sur "+r.measured+" points. Ajuster les curseurs à la main. La STF modifie uniquement l’affichage.",
         "Estimate based on "+r.measured+" samples. Fine-tune the sliders manually. STF is for display only."));
}
setNatural(on){
   if(this.updating||this.busy||nbP.natural===on)return;
   this.commitEdits();
   if(on&&!nbP.naturalEnabled)nbP.naturalEnabled=nbP.enabled.slice();
   nbP.natural=on;this.inspect.currentItem=0;this.estimateRecord=null;
   this.syncValues();this.change(!!this.sourceIssue());
}
resetNatural(){
   if(this.updating||this.busy)return;
   let defaults=nbDefaults();
   let used=nbLinesUsed();
   for(let j of used)for(let type of ["Amount","Curve","Floor","Fine","Smooth"]){
      let k=nbLineKey[j]+type;nbP[k]=defaults[k];
   }
   if(used.includes(1))nbP.haBeta=defaults.haBeta;
   if(used.includes(2))nbP.oiiiGreen=defaults.oiiiGreen;
   if(used.includes(1)||used.includes(0)){nbP.redMode=0;nbP.redSII=null;nbP.redHbBase=null;}
   this.redMessage="";
   nbP.haModes=defaults.haModes;nbP.haGlobal=defaults.haGlobal;nbP.redGlobal=defaults.redGlobal;nbP.oiiiGlobal=defaults.oiiiGlobal;this.estimateRecord=null;
   this.syncValues();this.change();
}
showWorkspace(used,ids){
   const natural=nbNatural(nbP),standard=!nbP.linearRGB&&!natural;
   let independent=standard&&!nbP.linkModes;
   this.recipe.visible=this.recipeLabel.visible=true;
   this.haPanel.visible=natural;this.matrix.visible=!natural;
   this.recipe.currentItem=natural?1:0;
   this.split.visible=!natural;this.settings.smooth.visible=!natural&&!nbP.individual;
   this.linkModes.visible=standard;this.mode.visible=standard&&nbP.linkModes;
   this.unlinkNote.visible=independent;
   this.methodText.visible=!independent;
   this.stats.setScaledFixedHeight(natural?0:nbP.individual?29:46);this.stats.visible=!natural;
   this.gate.visible=this.levels.visible=standard;this.levelLabel.visible=!natural;
   const ha=used.includes(1),oiii=used.includes(2),sii=used.includes(0);
   const active=[ha||sii,oiii,ha||oiii];
   for(let a of this.haModeControls)a.label.visible=a.control.visible=natural&&active[a.c];
   for(let k of ["threshold","soft","target"])this.settings[k].visible=standard;
   let protect=!nbLinearMatrix(nbP)&&nbBlends(nbP).some((m,i)=>m===4&&(!natural||active[i]));
   this.settings.protect.visible=this.settings.protect.enabled=protect;
   this.naturalGuide.visible=natural;
   this.redControls();
   this.settings.haBeta.visible=this.settings.haBeta.enabled=natural&&ha;
   this.settings.oiiiGreen.visible=this.settings.oiiiGreen.enabled=natural&&oiii;
   this.haReadout.visible=natural&&used.length>0;
   this.haPanel.visible=natural&&used.length>0;
   this.haReset.enabled=used.length>0;
   this.settings.haGlobal.enabled=natural&&used.length>0;
   this.settings.redGlobal.visible=this.settings.redGlobal.enabled=natural&&(ha||sii);
   this.settings.oiiiGlobal.visible=this.settings.oiiiGlobal.enabled=natural&&oiii;
   for(let j=0;j<3;j++){
      this.channelMethods[j].visible=independent;
      this.lineSmooth[j].visible=!natural&&nbP.individual;
      this.lineSmooth[j].enabled=used.includes(j)&&!!findView(ids[j+1]);
      this.checks[j].enabled=!natural||nbAssigned(j);this.checks[j].checked=used.includes(j);
      this.kinds[j].enabled=true;
      this.lists[j+1].enabled=this.opens[j+1].enabled=!nbLinked(j);
      this.clears[j+1].enabled=!!ids[j+1]||nbLinked(j)||!!nbP.ids[j+1];
      let on=natural&&used.includes(j),key=nbLineKey[j],g=this.naturalPanels[j];
      g.visible=on;
      this.settings[key+"Amount"].enabled=this.settings[key+"Smooth"].enabled=on;
      this.settings[key+"Floor"].enabled=this.settings[key+"Fine"].enabled=on&&nbP[key+"Curve"];
   }
   if(independent)this.methodText.text=tr("Chaque canal suit sa propre méthode. Cocher « Lier RVB » pour revenir à la méthode commune.",
      "Each channel has its own method. Check Link RGB to return to a common method.");
   if(!natural)return;
   let names=nbLineNames(used);
   this.signalGroup.title=nbP.linearRGB?tr("3 · Couleurs et affichage STF","3 · Color and STF display"):tr("3 · Répartition des couleurs","3 · Color balance");
   this.guideLabels[2].caption=nbP.linearRGB?tr("Couleurs et STF","Color and STF"):tr("Couleurs","Color");
   this.haPanel.title=tr("4 · Mixage naturel · ","4 · Natural mix · ")+names;
   this.naturalGuide.text=!used.length?
      tr("Attribuer une ou plusieurs raies puis les cocher. Les réglages correspondants apparaîtront sous l’aperçu.",
         "Assign one or more lines and check them. Their controls will appear below the preview."):
      oiii?tr("« Tout estimer » calcule les intensités, les fonds actifs et les balances disponibles. Pour garder la teinte de l’OIII, choisir « Estimer le mixage ». Affiner ensuite avec les curseurs.",
              "Estimate all sets strengths, enabled sky levels and available balances. Choose Estimate mix to keep the current OIII hue. Fine-tune with the sliders."):
      ha&&sii?tr("« Tout estimer » règle les intensités et les fonds actifs, puis répartit le rouge selon la méthode Hα / SII choisie. « Estimer la balance » conserve le dosage rouge total.",
                 "Estimate all fits strengths and enabled sky levels, then divides red using the selected Hα / SII method. Estimate balance keeps the total red strength."):
      tr("« Tout estimer » règle l’intensité et le fond de la raie cochée. Si le fond se colore, monter « Fond ». Si des détails faibles disparaissent, le baisser.",
         "Estimate all fits the selected line strength and enabled sky level. Raise Sky if the background picks up color. Lower it if faint detail fades.");
   this.naturalGuide.toolTip=this.haPanel.toolTip=this.estimateAllButton.toolTip;
   let routes=[];
   if(ha||sii)routes.push([ha?"Hα":"",sii?"SII":""].filter(Boolean).join(" + ")+" → R"+
      (ha&&sii?"":" "+(100*nbChannelWeights(nbP,ha?1:0)[0]).toFixed(2)+" %"));
   if(ha&&nbP.haBeta>0)routes.push("Hβ → B"+(sii?" "+(100*nbChannelWeights(nbP,1)[2]).toFixed(2)+" %":""));
   this.haReadout.text=routes.join("   ·   ");
   if(oiii){
      const w=nbChannelWeights(nbP,2);
      let split=nbP.oiiiGreen.toFixed(1)+" / "+(100-nbP.oiiiGreen).toFixed(1);
      let applied=rgbLabel(1)+" "+(100*w[1]).toFixed(2)+" %  +  B "+(100*w[2]).toFixed(2)+" %";
      this.haReadout.text+=(routes.length?"\n":"")+"OIII ("+split+") → "+applied;
   }
   this.haReadout.toolTip=this.recipe.toolTip;
   if(ha&&sii){
      let help=tr("Le Hβ simulé utilise la référence Hα avant la balance rouge. Déplacer la balance ne modifie pas le bleu. Modifier l’intensité Hα ou réestimer le mixage actualise la référence.",
         "Simulated Hβ uses the Hα reference before red balance. Moving the balance leaves blue unchanged. Editing Hα strength or re-estimating the mix updates the reference.");
      this.haReadout.toolTip=nbHint(help);
   }
   if(oiii){
      const note=tr("Pour OIII, les nombres entre parenthèses indiquent le partage vert / bleu. La flèche donne les gains OIII après les deux curseurs d’injection, avant fusion et hors Hβ simulé.",
                    "For OIII the numbers in parentheses give the green / blue split. The arrow shows the OIII gains after OIII and global strength, before blending and excluding simulated Hβ.");
      this.haReadout.toolTip=nbHint(note+(ha&&sii?"\n"+this.haReadout.toolTip:""));
   }
   this.methodText.text=!used.length?tr("Choisir les sources en haut à gauche.","Select inputs at the top left."):
      tr("Choisir la fusion par canal. « Écran » limite les hautes lumières. Comparer avec « Réf. » ou « Blink ».",
         "Select a blend per channel. Screen tapers highlights. Compare with Ref. or Blink.");
   if(ha&&sii)this.methodText.text=nbP.redMode===1?
      tr("Le gain commun respecte le rapport des signaux préparés avant fusion. Écran et les courbes de fond peuvent modifier le rapport final.",
         "Common gain preserves the prepared signal ratio before blending. Screen and sky curves can change the final ratio."):
      !oiii?tr("Choisir la balance Hα / SII, puis doser les deux raies ensemble avec « Injection rouge ».",
               "Set the Hα / SII balance, then adjust both lines together with Red strength."):
      tr("La balance répartit Hα et SII. Régler leur intensité avec « Injection rouge ». « Injection OIII » conserve le partage vert / bleu.",
         "Balance sets the Hα / SII split. Red strength scales both together. OIII strength preserves the green / blue split.");
   else if(oiii)this.methodText.text=tr("Estimer la balance vert / bleu ou régler « Vert dans OIII », puis doser les deux canaux avec « Injection OIII ».",
      "Estimate the green / blue balance or set OIII to green, then scale both channels with OIII strength.");
   else if(ha)this.methodText.text=tr("Hα renforce le rouge. Augmenter « Hβ simulé » pour ajouter du bleu et obtenir un rouge plus rosé.",
      "Hα enhances red. Increase Simulated Hβ to add blue for a pinker hue.");
   this.outputInfo.text=nbP.linearRGB?
      tr("RGB sans étirement. La STF modifie uniquement l’affichage. La fusion Écran modifie la réponse photométrique.",
         "Unstretched RGB. STF only changes the display. Screen blending changes the photometric response."):
      tr("Utiliser « Afficher » pour vérifier chaque signal préparé. La création produit un nouveau RGB étiré.",
         "Use Display to review each prepared line. Output is a new stretched RGB image.");


}

preset(i){
   this.estimateRecord=null;
   let lists=[nbDefaults().weights,[[0,0,0],[50,0,0],[0,0,0]],[[0,0,0],[50,0,0],[0,35,35]],[[40,0,0],[0,40,0],[0,0,40]],[[0,0,0],[0,0,0],[0,0,0]]];
   nbP.globalNB=100;nbP.weights=lists[i];this.syncValues();this.change();
}
resetOptions(){
   let p=nbDefaults();
   p.ids=nbP.ids;p.enabled=nbP.enabled;p.kind=nbP.kind;p.linearRGB=nbP.linearRGB;nbP=p;
   this.scope.currentItem=0;this.inspect.currentItem=0;this.syncValues();this.change(true);
}
updateNB(){
   let ids=this.viewIds(),used=nbLinesUsed(),active=[0,...used.map(i=>i+1)];
   if(ids[4])active.push(4);
   let dims=suiteDimensions(tr,findView,this.dims,ids,["RGB",...nbLines,tr("Masque","Mask")],[active],active);
   for(let i of active){
      let v=findView(ids[i]);if(v&&(!supportedSourceImage(v.image)||v.image.isColor!=(i==0)))
         dims.mark(i,3,tr("Type de vue incompatible.","Incompatible image type."));
   }
   this.dimensionIssue=dims.paint();
   let issue=this.sourceIssue(),ready=!issue&&!!this.cache;
   let zero=!used.some(i=>nbNatural(nbP)?nbP[nbLineKey[i]+"Amount"]>0:nbP.weights[i].some(v=>v>0));
   const linear=nbP.linearRGB,matrix=nbLinearMatrix(nbP),natural=nbNatural(nbP),prefs=nbDisplayPrefs(nbP);
   this.screen.visible=this.blink.shared.visible=linear;
   this.linearMode.visible=this.linearLevels.visible=this.normalize.visible=matrix;
   let combination=matrix+"/"+(natural?used.join(","):"all");
   if(this.inspectKey!==combination){
      let mode=this.viewModes[this.inspect.currentItem],prev=this.updating;this.updating=true;
      try{
         let names=nbInspectLabels(matrix);
         this.viewModes=names.map((_,i)=>i).filter(i=>!natural||nbViewLine(i)<0||used.includes(nbViewLine(i)));
         this.inspect.clear();for(let i of this.viewModes)this.inspect.addItem(names[i]);
         this.inspect.currentItem=Math.max(0,this.viewModes.indexOf(mode));this.inspectKey=combination;
      }finally{this.updating=prev;}
   }
   const shown=this.viewModes[this.inspect.currentItem];
   this.mapWhite.visible=shown===8;
   const showSTF=linear&&shown<=1;
   this.screenMode.visible=this.freezeButton.visible=showSTF;
   this.screenMode.enabled=linear&&prefs.stf;
   this.freezeButton.enabled=linear&&prefs.stf&&ready;
   this.freezeButton.text=prefs.stfMode===2?tr("Figer à nouveau","Freeze again"):tr("Figer la STF","Freeze STF");
   for(let k of ["stfMedian","stfLink"]){this.settings[k].visible=linear;this.settings[k].enabled=linear&&prefs.stf&&prefs.stfMode!==2;}

   this.signalGroup.title=linear?tr("3 · Affichage STF et niveaux linéaires","3 · Display STF and linear levels"):
      tr("3 · Isoler et étirer le signal d’émission","3 · Isolate and stretch emission");
   this.guideLabels[0].caption=linear?tr("RGB linéaire","Linear RGB"):tr("RGB étiré","Stretched RGB");
   this.guideLabels[2].caption=linear?tr("STF et niveaux","STF and levels"):tr("Signal","Signal");
   this.viewInfo.text=linear?(prefs.stf?tr("Affichage seul","Display only"):
      tr("RGB linéaire · sans STF","Linear RGB · no STF")):tr("La création utilise toujours le RGB enrichi.","Output always uses the blended RGB.");
   this.outputInfo.text=linear?tr("La sortie reste linéaire, même avec la STF. Les raies doivent être linéaires. Le masque facultatif est blanc dans les zones à modifier.",
      "Output stays linear even with STF. Use linear emission lines. The optional mask is white where the mix applies."):this.stretchedInfo;
   this.inspect.toolTip=nbHint(tr(
      "Source montre la raie avant lissage. Signal préparé montre ce qui reste après le fond, avant dosage. Apport effectif compare le RGB avec et sans cette raie. Contribution NB distingue Hα en rouge, OIII en bleu et SII en orange. L’histogramme et la création utilisent toujours le RGB enrichi avant STF.",
      "Input shows the line before smoothing. Prepared signal shows what remains after sky removal and before gain. Effective change compares RGB with and without the selected line. NB contribution shows Hα in red, OIII in blue and SII in orange. The histogram and output always use the blended RGB before STF."));
   if(shown===7||shown===8)this.viewInfo.text=tr("Avant normalisation et STF","Before normalization and STF");
   this.invert.enabled=!!ids[4];this.gate.enabled=!linear;
   this.settings.threshold.enabled=!linear&&nbP.gate;
   this.settings.soft.enabled=!linear&&nbP.gate&&nbP.threshold>0;

   this.settings.target.enabled=!linear&&used.some(j=>nbP.kind[j]!=1);
   for(let a of this.amounts)a.n.enabled=!natural&&nbP.enabled[a.j]&&!!findView(ids[1+a.j]);
   this.methodText.text=[
      tr("Addition directe. Les valeurs au-dessus de 1 sont écrêtées. Vérifier la carte de saturation.","Direct addition clips values above 1. Check the saturation map."),
      tr("Écran réduit progressivement l’apport à mesure que le canal RGB approche du blanc.","Screen progressively reduces the contribution as the RGB channel approaches white."),
      tr("Garde la plus forte valeur entre le RGB et chacune des raies dosées.","Takes the maximum of RGB and each weighted line."),
      tr("Le RGB pèse 100 %. Chaque raie ajoute son poids dans la moyenne. La luminosité peut diminuer.","RGB has weight 100%. Each line adds its own weight. The image may darken."),
      tr("Dose la compression progressive de l’ajout dans les hautes lumières. À zéro, addition directe.","Controls gradual compression of the added highlights. Zero gives direct addition.")
   ][nbP.mode];
   if(matrix)this.methodText.text=nbP.linearMean?
      tr("RGB à 100 % et raies pondérées, divisés par la somme des poids. Aucun étirement.","RGB at 100% and weighted lines, divided by the total weight. No stretch."):
      tr("Somme du RGB et des raies dosées, sans étirement. Pour doser séparément les fonds, choisir Mixage naturel.","RGB plus weighted lines without stretching. Choose Natural mix for individual sky curves.");
   this.prepareButton.enabled=!issue;this.updateButton.enabled=ready;
   this.createButton.enabled=!issue&&!zero;
   let line=nbViewLine(shown);
   if(line>=0&&!used.includes(line)){this.inspect.currentItem=0;line=-1;}
   this.detailSTF.visible=line>=0&&!linear;
   if(line>=0)this.viewInfo.text=shown>=12?tr("Écart RGB avec et sans cette raie","RGB change with vs. without this line"):
      shown>=9?tr("Avant lissage","Before smoothing"):tr("Avant dosage","Before gain");
   this.showWorkspace(used,ids);
   this.summary.text=issue||(zero?tr("Tous les dosages actifs sont nuls.","All active weights are zero."):
      used.map(i=>nbLines[i]+" · "+nbKinds()[nbP.kind[i]]+(nbLinked(i)?" · k "+ctPct(P.continuum[i].percent):"")).join("\n"));
   this.histTitle();this.mixFeedback(issue);
   this.settings.globalNB.enabled=!natural&&used.length>0;
   if(!natural&&!issue&&nbP.globalNB!==100&&(!this.estimateRecord||this.estimateRecord.count===this.estimateRecord.rows.length)){
      this.outputInfo.text=nbP.globalNB===0?
         tr("Injection à 0 %. Le RGB de départ est conservé. Les neuf coefficients restent en mémoire.",
            "Injection at 0%. The input RGB is preserved. The nine weights are retained."):
         tr("Dosages appliqués sous l’histogramme. Les neuf curseurs gardent leurs valeurs de référence. Double-clic sur le dosage global pour revenir à 100 %.",
            "Applied weights are shown below the histogram. The nine sliders keep their reference values. Double-click global strength to return to 100%.");
   }
   this.summary.toolTip=this.summary.text+(natural?tr("\nLe fond inclut le réglage fin. Les intensités précèdent les réglages d’injection rouge, OIII et globale.","\nSky includes the fine offset. Strengths are shown before red, OIII and global gain."):"");
   let step=issue?(!findView(ids[0])?0:1):!ready?2:zero?3:this.previewDirty?4:this.outputKey?6:5;
   this.coach(Math.min(6,step+1));
   this.guideLabels.forEach((a,i)=>{
      a.text="<b>"+(i<step?"✓  ":"")+(i+1)+" · "+a.caption+"</b>";
      a.styleSheet="QLabel {border-radius:3px;background-color:"+(i<step?"#dcf2eb;color:#125b49":i==step?"#185c95;color:#ffffff":"#e6e9ec;color:#4a5260")+";}";
   });
   this.hint.text=issue||(!ready?tr("Vérifier l’alignement puis cliquer sur Préparer. Le lissage est calculé à la résolution native.","Check registration, then click Prepare. Smoothing uses native pixels."):
      zero&&natural?tr("Cliquer sur « Estimer le mixage » ou augmenter l’intensité d’une raie.","Click Estimate mix or increase a line’s strength."):
      zero&&matrix?tr("Cliquer sur « Estimer le mixage » ou ajuster les neuf curseurs.","Click Estimate mix or set the nine weights."):
      zero?tr("Régler la contribution des raies aux canaux RGB.","Set the contributions to the RGB channels."):
      this.previewDirty?tr("Aperçu en attente. Cliquer sur Actualiser pour voir le dosage courant.","Preview pending. Click Update to see the current mix."):
      this.outputKey?tr("RGB créé. L’enregistrer dans PixInsight.","RGB created. Save the image in PixInsight."):
      matrix?tr("Comparer avec Réf. ou Blink et contrôler les valeurs hors plage avant de créer le RGB linéaire.","Compare with Ref. or Blink and check the range before creating linear RGB."):
      tr("Comparer avec Réf. ou Blink et vérifier les nouveaux pixels saturés avant la création.","Use Ref. or Blink and check for newly saturated pixels before creating the image."));
   if(matrix&&!issue&&!this.estimateRecord&&!ready)
      this.hint.text=tr("Vérifier l’alignement. Cliquer sur « Estimer le mixage » pour un dosage automatique, ou sur « Préparer » pour un réglage manuel.",
         "Check alignment. Click Estimate mix for suggested weights or Prepare for manual adjustments.");
   if(natural&&!issue&&!ready)this.hint.text=tr("Cliquer sur « Estimer le mixage » pour calculer les intensités et les fonds, ou sur « Préparer » pour les régler à la main.",
      "Click Estimate mix to set line strengths and backgrounds, or Prepare to adjust them manually.");
   if(natural&&!issue&&this.estimateRecord&&!this.estimateRecord.count)
      this.hint.text=tr("Estimation impossible. Réglages conservés. Vérifier la zone, le signal et le masque.","No reliable estimate. Settings kept. Check region, signal and mask.");
   if(natural&&!issue&&nbP.redGlobal===0&&(used.includes(0)||used.includes(1))&&ready&&!this.previewDirty)
      this.hint.text=tr("Injection rouge à 0 %. Le rouge d’origine est conservé. OIII et Hβ simulé gardent leurs réglages.",
         "Red strength is 0%. Original red is preserved. OIII and simulated Hβ keep their settings.");
   if(natural&&!issue&&nbP.oiiiGlobal===0&&used.includes(2)&&ready&&!this.previewDirty)
      this.hint.text=tr("Injection OIII à 0 %. Le partage vert / bleu est mémorisé. Hα, SII et le Hβ simulé gardent leurs réglages.",
         "OIII strength is 0%. The green / blue split is retained. Hα, SII and simulated Hβ keep their settings.");
   if(natural&&!issue&&nbP.haGlobal===0)this.hint.text=tr("Injection globale à 0 %. Le RGB de départ est conservé.","At 0% global strength the source RGB is preserved.");
   this.hint.toolTip=natural?this.naturalEstimateTip:nbHint(this.hint.text);
   this.hint.visible=true;
}
prepare(){
   this.timer.stop();this.dropCache();
   let c=nbInputs(this);
   this.cache=nbPrepare(this,c);this.renderNB();return this.cache;
}
plan(){
   let input=nbInputs(this);
   if(!this.cache||this.cache.key!==input.key){
      if(this.cache&&this.cache.sourceKey===input.sourceKey)
         this.cache=nbPrepare(this,input,this.cache);
      else{this.dropCache();this.cache=nbPrepare(this,input);}
   }
   return nbPlan(this.cache);
}
renderNB(){
   let plan=this.plan(),c=plan.cache,mode=this.viewModes[this.inspect.currentItem];
   let block=nbBlock(plan,null),result=nbDiagnostic(this,plan,block,mode);
   let display=nbResultDisplay(plan,result,mode),box=this.previewBox;
   let limit=this.whiteLevels[this.mapWhite.currentItem]||25;
   if(mode===8)display={stf:null,transform:{addition:0,scale:100/limit,applied:false}};
   if(mode>=9&&plan.p.linearRGB)display=nbDisplay(plan.p,result,mode);
   if(!plan.p.linearRGB&&this.detailSTF.checked&&nbViewLine(mode)>=0)
      display=nbDisplay({...plan.p,linearRGB:true,natural:false,stf:true,stfMedian:.25,stfLink:100},result,mode);
   let bitmap=nbBitmap(c.ww,c.wh,result.rgb,display),baseDisplay;
   let reference=shared=>{
      if(shared&&mode<2)return display;
      if(baseDisplay===undefined)baseDisplay=nbDisplay(plan.p,{rgb:c.rgb},1);
      return baseDisplay;
   };
   this.blink.clear();box.setBitmap(bitmap);
   this.previewDirty=false;
   this.region.offer("NB"+c.sourceKey,c.W,c.H,c.step,(a,n)=>{
      let data=nbBlock(plan,a),out=nbDiagnostic(this,plan,data,mode,a);
      let img=nbBitmap(a.width,a.height,out.rgb,display);
      return {images:[img],blink:shared=>[nbBitmap(a.width,a.height,data.rgb,reference(shared)),img]};
   });
   this.blink.bind(box,[tr("RGB initial","Input RGB"),this.inspect.itemText(this.inspect.currentItem)],shared=>[nbBitmap(c.ww,c.wh,c.rgb,reference(shared)),bitmap],!!(display&&display.stf&&mode<2));
   this.stats.toolTip=plan.parts.map(t=>nbLines[t.src.line]+"   "+tr("fond ","sky ")+(t.transfer.natural?t.transfer.sky:t.src.stats.median).toFixed(6)+"    σ "+t.src.stats.sigma.toFixed(6)+(t.transfer.sparse?tr(" · niveaux inchangés"," · no level match"):"")).join("\n");
   this.stats.text=plan.p.individual&&!nbNatural(plan.p)?
      [tr("Fond","Sky"),"σ"].map((label,i)=>label+"   "+plan.parts.map(t=>
         nbLines[t.src.line]+" "+t.src.stats[i?"sigma":"median"].toFixed(6)).join("     ")).join("\n"):this.stats.toolTip;
   let pct=100*result.clipped/(c.ww*c.wh);
   this.status.text=c.ww+" × "+c.wh+" · "+this.inspect.itemText(this.inspect.currentItem)+(mode==0||mode>=5?
      tr(" · nouveaux pixels saturés dans l’aperçu "," · newly saturated preview pixels ")+pct.toFixed(4)+" %":"");
   if(nbLinearMatrix(plan.p))this.status.text=c.ww+" × "+c.wh+" · "+this.inspect.itemText(this.inspect.currentItem)+
      ((mode==0||mode>=5)?tr(" · hors [0,1] avant normalisation "," · outside [0,1] before normalization ")+pct.toFixed(4)+" %":"")+
      (display&&display.transform.applied?tr(" · normalisation estimée"," · estimated normalization"):"");
   if(mode===7||mode===8){
      this.status.text=(mode===7?
         tr("Hα rouge · SII orange · OIII bleu · variations combinées en couleurs mixtes","Hα red · SII orange · OIII blue · mixed colors show joint changes"):
         tr("Noir 0 % · gris moyen "+(limit/2)+" % · blanc ≥ "+limit+" %","Black 0% · mid-gray "+(limit/2)+"% · white ≥ "+limit+"%"))+
         tr("   |   aperçu · moyenne ","   |   preview · mean ")+(100*result.relative).toFixed(2)+" %   ·   max "+(100*result.peak).toFixed(2)+" %";
      this.status.toolTip=tr("Variation relative = somme des écarts absolus RVB / (somme des valeurs absolues initiales + écarts). Indicateur visuel avant normalisation, pas une mesure de flux.",
         "Relative change = absolute RGB changes / (absolute input RGB values + changes), summed over the channels. Visual diagnostic before normalization, not a flux fraction.");
   }else this.status.toolTip="";
   if(nbViewLine(mode)>=0)this.status.text=c.ww+" × "+c.wh+" · "+this.inspect.itemText(this.inspect.currentItem)+
      (display&&display.stf?tr(" · STF de contrôle"," · diagnostic STF"):"")+tr(" · histogramme du RGB enrichi"," · histogram of blended RGB");
   this.previewHistogram(plan,result,mode,block);
   this.hasResult=true;this.updateNB();
   return result;
}
create(){
   this.timer.stop();
   let plan=this.plan();let win=nbOutput(this,plan);
   this.outputKey=win.mainView.id;this.updateNB();return win;
}
dispose(){
   this.timer.stop();this.timer.onTimeout=null;this.sectionTabs.onPageSelected=null;
   this.previewBox.setBitmap(null);this.cache=null;
}
};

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
   this.titleLabel=suiteHeading(this);header.add(this.titleLabel);header.addStretch();
   suiteBlink(this,tr,header,true);
   var creditsTitle=tr("Crédits OSC","OSC credits");
   header.add(makeButton(this,creditsTitle,()=>{
      var credits=tr(
         "<p><b>A · Réponse du capteur</b><br/>Les profils des capteurs et la pondération du vert et du bleu pour extraire l’OIII sont adaptés de DBXtract 1.7, de Raúl Hussein.</p>"+
         "<p><b>B · Photométrie Gaia</b><br/>La calibration sur les étoiles suit la méthode décrite dans NBExtractPI 1.3.0 (Lighthouse Suite). La méthode d’extraction NBExtract a été conçue par Franklin Marek (Seti Astro).</p>"+
         "<p>SHORGB-AIP 2.0 est distribué sous GNU GPLv3, sans garantie. DBXtract et NBExtractPI sont sous GNU GPLv3. Les avis des projets figurent dans THIRD-PARTY-NOTICES.txt et le texte de la licence dans COPYING.</p>",
         "<p><b>A · Sensor response</b><br/>The sensor profiles and the green and blue weights used to extract OIII are adapted from DBXtract 1.7 by Raúl Hussein.</p>"+
         "<p><b>B · Gaia photometry</b><br/>Stellar calibration follows the workflow described in NBExtractPI 1.3.0 (Lighthouse Suite). Franklin Marek (Seti Astro) designed the NBExtract method.</p>"+
         "<p>SHORGB-AIP 2.0 is distributed under GNU GPLv3, without warranty. DBXtract and NBExtractPI are licensed under GNU GPLv3. See THIRD-PARTY-NOTICES.txt for their notices and COPYING for the license text.</p>");
      new MessageBox(credits,creditsTitle,StdIcon.Information,StdButton.Ok).execute();
   }));
   this.languageCombo=makeCombo(this,["Français","English"],P.language=="en"?1:0,i=>{
      if(d.busy||P.language==(i?"en":"fr"))return;
      d.commitEdits();P.language=i?"en":"fr";d.relaunch=true;host.ok();
   });
   header.add(this.languageCombo);
   this.helpButton=suiteHelpButton(this);
   header.add(this.helpButton);
   this.buildOscGuide();
   var leftControl=this.leftColumn=new Control(d);leftControl.setScaledFixedWidth(435);
   var left=stack();left.spacing=4;leftControl.sizer=left;
   function section(text){var g=new GroupBox(leftControl);g.title=text;g.sizer=stack();g.sizer.margin=5;g.sizer.spacing=3;left.add(g);return g;}
   var src=section(tr("1 · Filtres OSC — originaux RVB linéaires","1 · OSC filters — linear RGB originals"));
   var stars=section(tr("2 · Étoiles et source des couches finales","2 · Stars and output source"));
   stars.toolTip=tr("Associer les starless de même taille, alignées et à la même échelle photométrique que les originaux.","Pair starless images of the same size, registration and photometric scale as the originals.");
   this.oscDimensions=[];
   var filterWidth=Math.max(this.font.width("Starless · "+oscFilter(0)),this.font.width("Starless · "+oscFilter(1)))+this.logicalPixelsToPhysical(2);
   for(let s=0;s<4;s++){
      let parent=s>=2?stars:src;
      var r=row();r.spacing=4;
      r.add(sourceColumn(parent,(s>=2?"Starless · ":"")+oscFilter(s%2),filterWidth));
      let list=new ViewList(parent);this.lists.push(list);r.add(list,100);
      this.oscDimensions[s]=sourceSizeColumn(parent,list);
      r.add(this.oscDimensions[s]);
      list.onViewSelected=v=>{if(!d.updating&&!d.busy)d.assign(s,v);};
      let open=new ToolButton(parent);open.icon=this.scaledResource(":/icons/select-file.png");open.setScaledFixedSize(22,22);
      open.toolTip=tr("Ouvrir une image couleur","Open a color image");
      open.onClick=()=>d.run(()=>{
         var p=new OpenFileDialog;p.loadImageFilters();p.multipleSelections=false;
         if(!p.execute())return;
         var views=sourceWindowsForPath(p.filePath||p.fileName).windows.filter(w=>w.mainView.image.isColor);
         if(views.length!=1)throw Error(tr("Sélectionner la vue couleur dans la liste.","Select the color view from the list."));
         d.assign(s,views[0].mainView);
      });
      var clear=new ToolButton(parent);clear.icon=this.scaledResource(":/icons/clear.png");clear.setScaledFixedSize(22,22);
      clear.onClick=()=>d.assign(s,null);r.add(open);r.add(clear);parent.sizer.add(r);
   }
   this.starButton=makeButton(stars,tr("Générer les starless…","Generate starless images…"),()=>d.openStarGenerator());
   this.starButton.toolTip=tr("Traiter une copie des originaux avec StarXTerminator ou StarNet2.",
      "Process a copy of the originals with StarXTerminator or StarNet2.");
   this.outputSource=makeCombo(stars,[tr("Originaux","Originals"),tr("Images starless","Starless images")],
      oscP.exportStarless?1:0,index=>{
         if(oscP.exportStarless===(index==1))return;
         oscP.exportStarless=index==1;
         d.checkedMix=null;d.updateActions();
      });
   this.outputSource.toolTip=tr("Ce choix s’applique aux deux boutons de création. Gaia utilise les originaux avec étoiles.",
      "Applies to both creation buttons. Gaia uses the original images with stars.");
   var destination=row();destination.add(makeLabel(stars,tr("Sortie","Output")));destination.add(this.outputSource,100);destination.add(this.starButton);
   stars.sizer.add(destination);
   var qe=section(tr("3 · Extraction A (capteur) et B (Gaia/SP)","3 · Extraction A (sensor) and B (Gaia/SP)"));
   var sr=row();sr.add(makeLabel(qe,tr("A · Capteur","A · Sensor")));
   this.sensor=makeCombo(qe,oscSensors.map(p=>"Sony IMX"+p[0]),oscP.sensor,i=>{if(i!=oscP.sensor){oscP.sensor=i;d.invalidate();}});
   this.sensor.toolTip=tr("Profil QE indicatif. Fonctionne aussi sans solution astrométrique.","Approximate QE profile. Also works on unsolved images.");
   sr.add(this.sensor,100);qe.sizer.add(sr);
   var info=makeLabel(qe,tr("B · Gaia/SP · Largeurs à mi-hauteur (nm)","B · Gaia/SP · Filter FWHM (nm)"));
   info.toolTip=tr("DR4/SP si configuré, sinon DR3/SP. La calibration demande des originaux résolus avec étoiles.","DR4/SP if configured, otherwise DR3/SP. Calibration needs solved originals with stars.");
   qe.sizer.add(info);this.bandRows=[];
   for(let s=0;s<2;s++){
      let ga=new Control(qe);this.bandRows.push(ga);
      var wr=row();
      for(let j=2*s;j<2*s+2;j++){
         let ed=new NumericEdit(ga);ed.label.text=oscLineName(j);
         ed.setReal(true);ed.setRange(1,50);ed.setPrecision(1);ed.setValue(oscP.widths[j]);
         ed.onValueUpdated=v=>{if(v!=oscP.widths[j]){oscP.widths[j]=v;d.invalidate();}};
         this.widthEdits.push(ed);wr.add(ed,100);
      }
      ga.sizer=wr;qe.sizer.add(ga);
   }
   this.prepare=makeButton(qe,tr("Préparer et comparer A / B","Prepare and compare A / B"),()=>d.run(()=>d.prepareImages()));
   this.prepare.setScaledFixedHeight(28);qe.sizer.add(this.prepare);
   this.prepare.styleSheet="QPushButton:enabled{background-color:#185c95; color:white; border:1px solid #134f80; border-radius:3px; font-weight:bold;} QPushButton:hover{background-color:#216eaa;} QPushButton:pressed{background-color:#103d66;}";
   
   this.layerOptions=new Control(leftControl);
   this.layerOptions.sizer=stack();this.layerOptions.sizer.spacing=4;left.add(this.layerOptions);
   function layerSection(title){
      var group=new GroupBox(d.layerOptions);
      group.title=title;group.sizer=stack();group.sizer.margin=5;group.sizer.spacing=3;
      d.layerOptions.sizer.add(group);
      return group;
   }
   var cfg=layerSection(tr("4 · Méthode de sortie par couche","4 · Output method per layer"));
   cfg.sizer.add(this.layerHint=wrap(cfg,tr("Choisir A ou B par couche. « Voir » compare les deux méthodes.","Select A or B per layer. View compares both methods."),0));
   this.layerHintText=this.layerHint.text;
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
               d.seen[j]=true;
               if(d.items[j>>1]&&oscP.line==j)d.display();else d.updateActions();
            };
            choices.push(radio);line.sizer.add(radio,1);
         }
         var view=makeButton(line,tr("Voir","View"),()=>d.showLine(j,true));
         view.toolTip=tr("Afficher cette couche dans les deux aperçus.","Show this layer in the two preview panes.");
         line.sizer.add(view);filter.sizer.add(line);
         this.methods.push({buttons:choices,compareButton:view,row:line});
      }
   }
   let oxy=layerSection(tr("5 · Sortie OIII","5 · OIII output"));
   var oxyRow=row();oxy.sizer.add(oxyRow);
   this.oxygenView=makeButton(oxy,tr("Voir le mixage","View mix"),()=>{
      oscP.line=d.items[0]?1:3;d.display();
   });
   this.oxygenHint=wrap(oxy,"",19);oxy.sizer.add(this.oxygenHint);
   var out=this.outTitle=layerSection(tr("6 · Couches finales","6 · Output layers"));
   this.outText=wrap(out,"",24);out.sizer.add(this.outText);left.addStretch();
   var right=stack(),bar=row();this.current=makeLabel(d,"");this.current.useRichText=true;this.current.setScaledMinWidth(265);bar.add(this.current,100);
   this.previewStretchMode=makeCombo(d,[tr("STF indépendantes","Independent STFs"),tr("STF commune","Shared STF")],
      oscP.previewSTF[d.showingOxygen()?3:oscP.comparison].shared?1:0,index=>{
         if(d.updating)return;
         oscP.previewSTF[d.showingOxygen()?3:oscP.comparison].shared=index==1;
         d.display();
      });
   this.previewStretchMode.toolTip=tr("STF des deux aperçus pour la comparaison sélectionnée.","Display stretch for this comparison.");
   bar.add(this.previewStretchMode);
   bar.add(makeButton(d,tr("Ajuster","Fit"),()=>d.boxes.forEach(b=>b.zoomFit())));
   bar.add(makeButton(d,"100 %",()=>d.boxes.forEach(b=>b.zoomOne())));right.add(bar);
   var inspection=row();
   this.compareMode=makeCombo(d,[tr("Méthodes A et B","Methods A and B"),tr("Canal vert et canal bleu","Green and blue channels")],oscP.comparison,i=>{
      oscP.comparison=i;
      if(i!=0)oscP.line|=1;
      d.display();
   });
   this.oxygenCheck=new CheckBox(oxy);
   this.oxygenCheck.text=tr("Mixage OIII final","Final OIII mix");
   this.oxygenCheck.checked=oscP.oxygen.enabled;
   this.oxygenCheck.toolTip=tr("Mélanger QE, Gaia et le canal choisi. Hα et SII restent indépendants.",
      "Mix QE, Gaia and the selected channel. Hα and SII remain independent.");
   this.oxygenCheck.onCheck=on=>{
      if(d.updating)return;
      d.commitEdits();oscP.oxygen.enabled=on;d.checkedMix=null;
      if(!on){oscP.comparison=0;d.compareMode.currentItem=0;}
      oscP.line|=1;
      if(!d.items[oscP.line>>1]&&d.items.some(Boolean))oscP.line=d.items[0]?1:3;
      d.display();
   };
   oxyRow.add(this.oxygenCheck);oxyRow.addStretch();oxyRow.add(this.oxygenView);
   this.oxygenRef=makeCombo(d,[tr("Référence : QE","Reference: QE"),tr("Référence : Gaia","Reference: Gaia"),
      tr("Référence : canal","Reference: channel")],oscP.oxygen.reference,i=>{
         if(d.updating)return;
         oscP.oxygen.reference=i;d.display();
      });
   inspection.add(this.oxygenRef);
   inspection.add(this.compareMode);
   this.starlessCheck=new CheckBox(d);
   this.starlessCheck.text=tr("Contrôler sur la starless","Inspect starless image");
   this.starlessCheck.toolTip=tr("Aperçu seul. Choisir la source finale à l’étape 2.","Preview only. Select the output source in step 2.");
   this.starlessCheck.onCheck=checked=>{oscP.inspectStarless=checked;d.display();};
   inspection.add(this.starlessCheck);inspection.addStretch();
   this.previewSource=makeLabel(d,"");inspection.add(this.previewSource);right.add(inspection);
   this.redraw=new Timer;this.redraw.periodic=false;this.redraw.interval=.15;
   this.redraw.onTimeout=()=>{if(!d.busy&&d.visible)d.display();};
   var bal=this.balanceRow=new Control(d);bal.sizer=row();
   var caption=makeLabel(bal,tr("<b>5a · Balance OIII</b>","<b>5a · OIII balance</b>"));
   caption.useRichText=true;bal.sizer.add(caption);
   this.balanceEdits=[];
   for(let slot=0;slot<2;slot++){
      let ed=new NumericEdit(bal);
      ed.label.text=oscFilter(slot)+" (%)";
      ed.setReal(true);ed.setRange(0,100);ed.setPrecision(1);ed.enableFixedPrecision(true);
      ed.onValueUpdated=v=>d.setBalance(slot?Math.round(v*10):1000-Math.round(v*10));
      this.balanceEdits.push(ed);
   }
   bal.sizer.add(this.balanceEdits[0]);
   this.balanceSlider=new HorizontalSlider(bal);
   this.balanceSlider.setRange(0,1000);this.balanceSlider.stepSize=1;this.balanceSlider.pageSize=10;
   this.balanceSlider.setScaledMinWidth(100);
   this.balanceSlider.onValueUpdated=tick=>d.setBalance(tick);
   this.balanceSlider.toolTip=tr("À gauche, Ha + OIII. À droite, SII + OIII. Seul l’OIII est pondéré. Aux extrémités, le filtre choisi est utilisé seul, sans ajustement.",
      "Left for Ha + OIII, right for SII + OIII. Only OIII is weighted. At either endpoint only the selected filter is used, without matching.");
   for(let dir of [-1,1]){
      let btn=new ToolButton(bal);btn.setScaledFixedSize(20,20);btn.text=dir<0?"◀":"▶";
      btn.toolTip=tr("Ajouter 0,1 point à ","Add 0.1 percentage point to ")+oscFilter(dir>0?1:0);
      btn.onClick=()=>d.setBalance(oscP.filterBalance+dir);
      bal.sizer.add(btn);
      if(dir<0){this.balanceLeft=btn;bal.sizer.add(this.balanceSlider,100);}
      else this.balanceRight=btn;
   }
   bal.sizer.add(this.balanceEdits[1]);
   this.balanceReset=makeButton(bal,"50 / 50",()=>d.setBalance(500));
   this.balanceReset.setScaledFixedWidth(70);
   this.balanceReset.toolTip=tr("Rétablir la même contribution des deux filtres.","Restore equal filter weights.");
   bal.sizer.add(this.balanceReset);
   right.add(bal);
   var estimation=this.estimateRow=new Control(d);estimation.sizer=row();
   this.oxygenFilters=makeCombo(estimation,[tr("Moyenne simple","Simple mean"),tr("Moyenne ajustée","Matched mean")],oscP.oxygen.match?1:0,i=>{
      if(d.updating)return;
      oscP.oxygen.match=i==1;d.display();
   });
   this.oxygenFilters.toolTip=tr("Pour chaque contribution, la moyenne ajustée aligne le fond et l’amplitude du second filtre sur Ha + OIII.",
      "For each input, the matched mean aligns the second filter's background and amplitude to Ha + OIII.");
   estimation.sizer.add(this.oxygenFilters);
   this.estimateMode=makeCombo(estimation,[tr("Bruit","Noise"),tr("Rapport signal/bruit","Signal-to-noise ratio")],
      oscP.balanceMetric,i=>{
         if(d.updating||d.busy)return;
         oscP.balanceMetric=i;
         d.updateActions();
      });
   this.estimateMode.toolTip=tr("Bruit : poids en 1/σ². Rapport signal/bruit : poids en (contraste commun / σ)². Cliquer sur Estimer la balance pour appliquer.",
      "Noise uses 1/σ². SNR uses (shared contrast / σ)². Click Estimate balance to apply.");
   estimation.sizer.add(this.estimateMode);
   this.estimateButton=makeButton(estimation,tr("Estimer la balance","Estimate balance"),()=>{
      if(d.busy)return;
      d.commitEdits();d.redraw.stop();
      return d.run(()=>d.estimateBalance());
   });
   this.estimateButton.toolTip=tr(
      "Estimation ponctuelle sur les sources finales avant STF. La balance reste modifiable.",
      "Estimate once on the selected output sources before STF. The slider remains adjustable.");
   estimation.sizer.add(this.estimateButton);
   this.balanceReport=wrap(estimation,"",22);
   estimation.sizer.add(this.balanceReport,100);right.add(estimation);
   this.balanceEstimate=null;
   var panel=this.oxygenPanel=new Control(d);
   panel.sizer=stack();right.add(panel);
   var settings=row();panel.sizer.add(settings);
   this.mixTitle=makeLabel(panel,"");this.mixTitle.useRichText=true;
   settings.add(this.mixTitle);
   this.oxygenMode=makeCombo(panel,oxygenModes(),oscP.oxygen.mode,i=>{
      if(d.updating)return;
      d.commitEdits();oscP.oxygen.mode=i;d.display();
   });
   settings.add(this.oxygenMode);
   settings.add(makeLabel(panel,tr("Canal","Channel")));
   this.oxygenChannel=makeCombo(panel,oxygenChannels(),oscP.oxygen.channel,i=>{
      if(d.updating)return;
      oscP.oxygen.channel=i;d.display();
   });
   settings.add(this.oxygenChannel);
   settings.addStretch();
   this.mixEstimateButton=makeButton(panel,tr("Estimer le mixage","Estimate mix"),()=>{
      if(d.busy||!d.showingOxygen())return;
      d.commitEdits();d.redraw.stop();
      return d.run(()=>d.estimateMix());
   });
   this.mixEstimateButton.toolTip=tr(
      "Proposer des coefficients selon le contraste OIII et le bruit du mélange sur les sources finales. Conserve la balance. Ajustement manuel possible.",
      "Suggest coefficients from OIII contrast and mixed noise on the output sources. Preserves filter balance. Fine-tune manually afterwards.");
   settings.add(this.mixEstimateButton);
   this.mixEstimate=null;
   settings.add(makeButton(panel,tr("Réinitialiser","Reset"),()=>{
      var v=oxygenRaw();v[0]=100;v[1]=100;v[2]=0;d.mixEstimate=null;d.display();
   }));
   var sliders=row();panel.sizer.add(sliders);this.oxygenControls=[];
   for(let i=0;i<3;i++){
      let c=new NumericControl(panel);
      c.setReal(true);c.setPrecision(1);c.enableFixedPrecision(true);
      c.sliderValueToControl=t=>Math.round(t)/10;
      c.controlValueToSlider=v=>Math.round(v*10);
      c.slider.stepSize=1;c.slider.pageSize=10;
      c.onValueUpdated=v=>{
         if(d.updating)return;
         var n=Math.round(10*v)/10;
         if(oxygenRaw()[i]==n)return;
         oxygenRaw()[i]=n;
         d.redraw.stop();d.redraw.start();
      };
      for(let dir of [-1,1]){
         let button=new ToolButton(c);button.text=dir<0?"−":"+";
         button.setScaledFixedSize(20,20);
         button.toolTip=tr("Modifier de 0,1 point.","Adjust by 0.1 percentage point.");
         button.onClick=()=>{
            c.evaluate();
            var value=clamp(Math.round(c.value*10)+dir,0,oscP.oxygen.mode==2?1000:3000)/10;
            c.setValue(value);c.onValueUpdated(value);
         };
         c.sizer.add(button);if(dir>0)c.more=button;else c.less=button;
      }
      this.oxygenControls.push(c);sliders.add(c,100);
   }
   this.oxygenNote=wrap(panel,"",20);
   panel.sizer.add(this.oxygenNote);
   this.oxygenCache={};this.oxygenError="";


   var previews=row();
   this.previewTargets=[];
   for(let i=0;i<2;i++){
      var g=group(i?tr("B   ·   Calibration sur les étoiles","B   ·   Stellar calibration"):tr("A   ·   Profil du capteur","A   ·   Sensor profile"));
      this.panes.push(g);var box=new PreviewBox(g);this.boxes.push(box);box.setScaledMinSize(260,300);
      g.sizer.add(box,100);
      let target=new NumericControl(g);
      target.label.text=tr("Médiane cible STF","STF target median");
      target.setReal(true);target.setRange(0.05,0.50);target.setPrecision(2);
      // NumericControl normally rounds a 45-tick span to one decimal.
      // Store each position as an exact number of hundredths.
      target.enableFixedPrecision(true);
      target.slider.setRange(5,50);target.slider.stepSize=1;target.slider.pageSize=1;
      target.sliderValueToControl=tick=>clamp(Math.round(tick),5,50)/100;
      target.controlValueToSlider=value=>clamp(Math.round(value*100),5,50);
      target.toolTip=tr("Médiane STF de 0,05 à 0,50 par pas de 0,01. Affichage seul. Réglage mémorisé par comparaison.",
         "STF median from 0.05 to 0.50 in 0.01 steps. Display only. Each comparison remembers its setting.");
      target.onValueUpdated=value=>{
         if(d.updating)return;
         var prefs=oscP.previewSTF[d.showingOxygen()?3:oscP.comparison];
         var v=stfTargetValue(value);
         if(prefs.shared)prefs.commonTarget=v;
         else prefs.targets[i]=v;
         d.redraw.stop();d.redraw.start();
      };
      for(let direction of [-1,1]){
         let button=new ToolButton(target);
         button.text=direction<0?"−":"+";
         button.setScaledFixedSize(20,20);
         button.toolTip=tr("Un pas STF de 0,01.","One 0.01 STF step.");
         button.onClick=()=>{
            if(d.updating||d.busy||!target.enabled)return;
            target.evaluate();
            var value=target.sliderValueToControl(target.controlValueToSlider(target.value)+direction);
            if(value!=target.value){target.setValue(value);target.onValueUpdated(value);}
         };
         target.sizer.add(button);
         if(direction<0)target.decreaseButton=button;else target.increaseButton=button;
      }
      this.previewTargets.push(target);g.sizer.add(target);
      var note=wrap(g,"",44);this.notes.push(note);g.sizer.add(note);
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
   right.add(this.regionBar);
   right.add(previews,100);
   this.previewHelp=wrap(d,"",32);right.add(this.previewHelp);
   this.status=wrap(d,"",52);right.add(this.status);
   var columns=row();columns.add(leftControl);columns.add(right,100);
   var footer=row();
   var instance=new ToolButton(d);instance.icon=d.scaledResource(":/process-interface/new-instance.png");instance.setScaledFixedSize(24,24);
   instance.onMousePress=function(){if(d.busy)return;d.commitEdits();this.hasFocus=true;this.pushed=false;suiteExport(3);host.newInstance();};
   footer.add(instance);
   footer.add(makeButton(d,tr("Tout vider","Clear inputs"),()=>{oscP.ids=["",""];oscP.starlessIds=["",""];d.refreshSourceLists();d.invalidate();}));
   footer.addStretch();
   this.outputTag=makeLabel(d,"");footer.add(this.outputTag);

   this.createButton=makeButton(d,tr("Créer les couches retenues","Create selected layers"),()=>d.run(()=>d.create(false)));
   this.createButton.toolTip=tr("Créer les couches indiquées dans le résumé avec la méthode cochée pour chacune.",
      "Create the layers listed in the summary using the selected method for each.");
   this.oxygenOnly=makeButton(d,tr("Créer uniquement l’OIII","Create OIII only"),()=>d.run(()=>d.create(true)));
   this.oxygenOnly.toolTip=tr("Utilise uniquement les filtres de poids non nul.","Uses only filters with a nonzero weight.");
   footer.add(this.oxygenOnly);footer.add(this.createButton);footer.add(makeButton(d,tr("Fermer","Close"),()=>{if(!d.busy)host.ok();}));
   this.sizer=stack();this.sizer.margin=8;this.sizer.add(header);this.sizer.add(this.guide);this.sizer.add(columns,100);this.sizer.add(footer);
   this.refreshSourceLists();this.invalidate();
}
// OSC guide. "Seen" records a comparison, never a choice of extraction model.
// The output recipe stays entirely in oscP and is still evaluated by oscPlans().
buildOscGuide(){
   let guide=this.guide=new Control(this);
   guide.sizer=new VerticalSizer;guide.sizer.spacing=3;
   let bar=ctRow();guide.sizer.add(bar);
   this.guideSteps=[];
   for(let title of [tr("Filtres","Filters"),tr("Étoiles","Stars"),tr("Extraction","Extraction"),
                     tr("Choix A/B","A/B choices"),"OIII",tr("Création","Output")]){
      let label=makeLabel(guide,"");label.caption=title;label.useRichText=true;
      label.setScaledFixedHeight(23);label.textAlignment=TextAlignment.HorzCenter|TextAlignment.VertCenter;
      bar.add(label,100);this.guideSteps.push(label);
   }
   let next=ctRow();guide.sizer.add(next);
   this.hint=makeLabel(guide,"");this.hint.useRichText=true;this.hint.wordWrapping=true;
   this.hint.setScaledFixedHeight(29);next.add(this.hint,100);
   this.nextButton=makeButton(guide,"",()=>{
      if(!this.busy&&this.nextAction)this.nextAction();
   });
   next.add(this.nextButton);
   this.coach=suiteCoach(guide,this.guideSteps,3,tr,guide.sizer);
   this.seen=[];this.createdKey="";this.creationMessage="";
}
oscOutputKey(){
   let p=oscP.oxygen;
   return JSON.stringify([oscP.ids,oscP.starlessIds,oscP.exportStarless,oscP.choice,p.enabled,
      p.enabled?[p.channel,p.match,p.mode,oxygenRaw(),oscP.filterBalance]:null]);
}
sourceIssue(){
   let ids=oscP.ids.concat(oscP.starlessIds).filter(Boolean);
   if(new Set(ids).size!=ids.length)
      return tr("Utiliser une vue différente pour chaque entrée.","Use a different view for every input.");
   for(let i=0;i<2;++i){
      if(oscP.starlessIds[i]&&!oscP.ids[i])return oscFilter(i)+tr(" · Ajouter l’original associé."," · Add the matching original.");
      if(!oscP.ids[i])continue;
      let v=findView(oscP.ids[i]);
      if(!v||!v.image.isColor||v.image.isComplex||v.image.numberOfNominalChannels!=3)
         return oscFilter(i)+tr(" · Choisir une image RVB linéaire."," · Choose a linear RGB image.");
      if(oscP.starlessIds[i]){
         let sl=findView(oscP.starlessIds[i]);
         if(!sl||!sl.image.isColor||sl.image.isComplex||sl.image.numberOfNominalChannels!=3||
            sl.image.width!=v.image.width||sl.image.height!=v.image.height)
            return oscFilter(i)+tr(" · Vérifier les dimensions de la starless RVB."," · Check the RGB starless dimensions.");
      }
   }
   return "";
}
showLine(j,keepChannels=false){
   if(this.busy||!this.items[j>>1])return;
   this.commitEdits();oscP.line=j;
   if(!keepChannels||j%2==0){oscP.comparison=0;this.compareMode.currentItem=0;}
   this.display();
}
updateOscGuide(ready,valid,mixIssue,missing){
   let on=oscP.oxygen.enabled,show=this.showingOxygen(),slots=[0,1].filter(i=>oscP.ids[i]);
   let geometry=oscSizes(this);
   let dual=slots.length==2,issue=this.sourceIssue(),loaded=slots.length>0;
   let lines=[0,1,2,3].filter(j=>!!oscP.ids[j>>1]&&(!on||!(j%2)));
   let bad=ready?lines.find(j=>!this.items[j>>1]||!this.items[j>>1].models[oscP.choice[j]]):undefined;
   let next=lines.find(j=>!this.seen[j]);
   let finished=ready&&this.createdKey===this.oscOutputKey();
   let source=oscP.exportStarless?"Starless":tr("Originaux","Originals");
   let inspect=ready&&this.starlessCheck.checked;
   let inspected=inspect?"Starless":tr("Originaux","Originals");
   let singleOxygen=!!(ready&&on&&missing&&!this.missingStarless(true)&&!mixIssue);
   let action=null,caption="",message="",stage=0;
   let guideTo=j=>{
      caption=tr("Voir ","View ")+oscLineName(j);
      action=()=>this.showLine(j);
   };
   for(let i=0;i<2;i++){
      this.bandRows[i].visible=loaded?!!oscP.ids[i]:true;
      this.bandRows[i].enabled=!!oscP.ids[i];
   }
   this.prepare.enabled=loaded&&!issue;
   if(!ready&&!this.busy)this.prepare.toolTip=sourceHtml(issue||tr("Calcule A (QE) et tente B (Gaia) sur les originaux. Prépare aussi les starless associées.","Compute A (QE) and attempt B (Gaia) on the originals. Prepare paired starless images too."));
   this.starButton.enabled=loaded&&!issue;
   this.outputSource.enabled=loaded;
   if(this.outputSource.currentItem!==(oscP.exportStarless?1:0))this.outputSource.currentItem=oscP.exportStarless?1:0;
   this.oxygenCheck.enabled=loaded;
   this.outTitle.title=tr("6 · Couches finales","6 · Output layers")+" · "+source;
   this.outputTag.text=tr("Sortie · ","Output · ")+source;
   this.outputTag.toolTip=tr("Modifier la source à l’étape 2. La STF est réservée à l’aperçu.","Change the source at step 2. STF is for preview only.");
   this.oxygenHint.text=!on?(dual?tr("Deux OIII séparés, un par filtre.","Two separate OIII layers, one per filter."):
      tr("OIII extrait avec la méthode choisie en 4.","OIII uses the method chosen in step 4.")):
      (dual?tr("Balance des filtres puis mixage QE, Gaia et canal.","Balance filters, then mix QE, Gaia and channel."):
      tr("Un filtre · mixage QE, Gaia et canal.","One filter · mix QE, Gaia and channel."));
   this.oxygenHint.toolTip=this.oxygenHint.text;
   this.previewSource.text=ready?tr("Aperçu · ","Preview · ")+inspected+"     "+tr("Sortie · ","Output · ")+source:"";
   this.previewSource.styleSheet=ready&&inspect!=oscP.exportStarless?"QLabel {color:#924807; font-weight:bold;}":"";
   this.previewSource.toolTip=tr("Le contrôle sur la starless ne change pas la source finale. Les estimations OIII utilisent la source de sortie.",
     "Inspecting a starless image does not change the output source. OIII estimates use the output source.");
   if(!loaded||issue){
      stage=issue&&oscP.starlessIds.some(Boolean)&&loaded?2:1;
      message=issue||tr("Attribuer un original RVB linéaire à Ha + OIII, à SII + OIII ou aux deux filtres.","Assign a linear RGB original to Ha + OIII, SII + OIII or both filters.");
   }else if(finished){
      message=this.creationMessage;
   }else if(missing&&!singleOxygen){
      stage=2;message=missing+tr(". Associer les vues existantes, les générer ou choisir « Originaux ». ",". Pair existing views, generate them or choose Originals. ");
      caption=tr("Générer les starless…","Generate starless…");action=()=>this.openStarGenerator();
   }else if(!ready){
      stage=3;
      message=tr("Choisir le capteur et vérifier les largeurs de bande. Gaia utilise les originaux résolus avec étoiles. La méthode A reste disponible sans Gaia.",
         "Choose the sensor and check filter widths. Gaia uses solved originals with stars. Method A also works without Gaia.");
   }else if(!valid&&bad!==undefined){
      stage=4;message=oscLineName(bad)+tr(" · Gaia indisponible. Choisir A pour cette couche ou revoir la calibration."," · Gaia unavailable. Select A for this layer or check calibration.");
      guideTo(bad);
   }else if(mixIssue){
      stage=5;message=mixIssue;
      if(on&&!show){caption=tr("Voir le mixage OIII","View OIII mix");action=()=>this.oxygenView.onClick();}
   }else if(singleOxygen){
      stage=2;message=tr("L’OIII seul est prêt. Pour toutes les couches, ","OIII alone is ready. For all layers, ")+missing;
    }else if(show&&this.checkedMix!==this.oscOutputKey()){
      stage=5;message=dual?tr("5a · Équilibrer les filtres. 5b · Doser QE, Gaia et le canal choisi. Réglage manuel ou estimations sur la source de sortie.",
         "5a · Balance the filters. 5b · Mix QE, Gaia and the selected channel. Adjust by hand or estimate on the output source."):
         tr("Un filtre · Doser QE, Gaia et le canal choisi, ou utiliser « Estimer le mixage ». La référence de gauche sert uniquement à comparer.",
            "One filter · Mix QE, Gaia and the selected channel or use Estimate mix. The left reference is for comparison only.");
      if(next!==undefined){guideTo(next);}
      else{
         caption=tr("Vérifier la sortie","Review output");
         action=()=>{this.commitEdits();this.checkedMix=this.oscOutputKey();this.display();};
      }
   }else if(next!==undefined){
      stage=4;
      message=tr("Vérifier la méthode retenue pour chaque couche. « Voir » compare sans changer la sélection. Les choix affichés sont déjà actifs.",
         "Review each output method. View compares without changing the selection. The displayed choices are already active.");
      guideTo(next);
   }else if(on&&!show&&this.checkedMix!==this.oscOutputKey()){
      stage=5;message=dual?tr("Régler la balance des deux filtres puis le mixage OIII. Les deux estimations restent facultatives.",
         "Balance the two filters, then mix OIII. Both estimates are optional."):
         tr("Un seul filtre. Régler le mixage OIII à la main ou utiliser « Estimer le mixage ».","One filter. Set the OIII mix manually or use Estimate mix.");
      caption=tr("Voir le mixage OIII","View OIII mix");action=()=>this.oxygenView.onClick();
   }else{
      stage=6;
      message=on?(dual?tr("Vérifier la balance et les coefficients du mixage, puis créer l’OIII seul ou toutes les couches.","Check the balance and mix weights, then create OIII alone or all layers."):
         tr("Vérifier les coefficients du mixage puis choisir l’OIII seul ou toutes les couches.","Review the mix weights, then create OIII alone or all layers.")):
         (dual?tr("Deux OIII distincts sont prévus. Pour une seule couche OIII, activer le mixage en 5.","Two separate OIII layers are selected. For one OIII layer, enable mixing in step 5."):
         tr("Vérifier les couches et la source de sortie. Le mixage OIII est facultatif.","Review the layers and output source. OIII mixing is optional."));
      if(!show&&oscP.comparison==1)message=tr("La comparaison vert / bleu ne change pas les sorties. Vérifier les méthodes retenues avant de créer.","Green/blue comparison does not change output. Check selected methods before creating layers.");
   }
   if(stage==6&&ready&&inspect!=oscP.exportStarless&&this.starlessCheck.enabled){
      message=tr("L’aperçu et la sortie utilisent des sources différentes. Vérifier la source finale de l’étape 2.",
          "Preview and output use different sources. Check the output source in step 2.");
      caption=tr("Afficher la source finale","Preview output source");
      action=()=>{oscP.inspectStarless=oscP.exportStarless;this.display();};
   }
   if(geometry){
      message=geometry;
      if(!issue){
         stage=5;message+=tr(" Séparer les OIII ou choisir un seul filtre."," Keep separate OIII images or select one filter.");
      }
   }
   if(this.busy&&this.progressStage){stage=this.progressStage;message=this.progressMessage;action=null;}
   this.guideStage=stage;this.nextAction=action;
   this.coach(stage);
   this.nextButton.visible=!!action;
   if(action)this.nextButton.text=caption;
   this.hint.text=(stage?"<b>"+tr("Étape ","Step ")+stage+"/6</b>   ":"<b>✓</b>   ")+sourceHtml(message);
   this.hint.toolTip=sourceHtml(message);
   this.hint.visible=true;
   this.guideSteps.forEach((label,i)=>{
      let active=stage==i+1,done=!active&&(!stage||stage>i+1);
      let title=label.caption;
      if(i==4&&loaded)title=on?tr("Mixage OIII","OIII mix"):dual?tr("OIII séparés","Separate OIII"):tr("OIII direct","Direct OIII");
      label.text="<b>"+(done?"✓  ":"")+(i+1)+" · "+title+"</b>";
      let style=active?"#185c95;color:#ffffff":done?"#dcf2eb;color:#125b49":"#e6e9ec;color:#4a5260";
      if(style!==label.lastStyle){label.styleSheet="QLabel {background-color:"+style+"; border-radius:3px;}";label.lastStyle=style;}
   });
   let key=[stage,!!action,dual,slots.join(),show,on,ready,!!this.balanceEstimate,!!missing,!!this.mixEstimate].join("/");
   if(this.guideLayout!==key){this.guideLayout=key;this.ensureLayoutUpdated();}
}


sourceIOBusy(){return this.busy;}
commitEdits(){
   for(var e of this.widthEdits)e.evaluate();
   if(this.balanceRow.visible)for(var e of this.balanceEdits)e.evaluate();
   if(this.showingOxygen()){
      for(var c of this.oxygenControls)if(c.enabled)c.evaluate();
   }
   for(var control of this.previewTargets)if(control.enabled)control.evaluate();
}
run(fn){
   if(this.busy)return;
   this.busy=true;this.enabled=false;this.blink.stop();
   try{return fn();}
   catch(e){this.status.text=errText(e);console.criticalln(errText(e));if(e.stack)console.writeln(e.stack);showError(this,errText(e));}
   finally{this.enabled=true;this.busy=false;this.progressStage=0;this.updateActions();}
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
         refreshImageRow(this.lists[s],this.oscDimensions[s],v);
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
   this.seen=[];this.checkedMix=null;this.createdKey="";this.creationMessage="";
   this.oxygenCache={};this.oxygenError="";this.balanceEstimate=null;this.mixEstimate=null;
   this.redraw.stop();this.items=[null,null];this.blink.clear();if(this.region)this.region.clear();this.boxes.forEach(b=>b.setBitmap(null));
   this.notes.forEach(n=>n.text="");this.current.text=tr("<b>Comparaison des raies</b>","<b>Line comparison</b>");
   this.status.text=tr("Choisir les sources et le capteur, puis cliquer sur Préparer et comparer A / B.","Choose inputs and sensor, then click Prepare and compare A / B.");
   this.updateActions();
}
notify(msg){
   this.status.text=msg;
   if(this.progressStage){
      this.progressMessage=msg;
      this.hint.text="<b>"+tr("Étape ","Step ")+this.progressStage+"/6</b>   "+sourceHtml(msg);
   }
   CoreApplication.processEvents();if(console.abortRequested)throw Error(tr("Interrompu.","Aborted."));}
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
   this.progressStage=2;this.progressMessage=tr("Génération des starless…","Generating starless images…");this.updateActions();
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
   this.progressStage=3;this.progressMessage=tr("Préparation des couches…","Preparing layers…");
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
   // Begin a new comparison on the first red line. The selected output
   // methods and OIII recipe are independent of this preview choice.
   if(!reuseOriginals){
      oscP.line=items[0]?0:2;
      oscP.comparison=0;this.compareMode.currentItem=0;
   }else if(!items[oscP.line>>1])oscP.line=items[0]?0:2;
   this.progressStage=0;
   this.display();
   this.status.text=items.filter(Boolean).map(it=>oscFilter(it.slot)+" · "+it.view.id+" · "+(it.error?it.error:
      it.models[1].release+format(tr(" · %d étoiles · résidu RVB %.2f %%"," · %d stars · RGB residual %.2f%%"),it.models[1].stars,100*it.models[1].rms))).join("\n");
}
retainPane(side){
   if(oscP.comparison!=0||this.showingOxygen()||!this.boxes[side].bitmap)return;
   oscP.choice[oscP.line]=side;
   this.display();
}
balanceRecipeKey(){
   var p=oscP.oxygen;
   return JSON.stringify([oscP.ids,oscP.starlessIds,oscP.exportStarless,oscP.balanceMetric,p.mode,p.match,p.channel,oxygenRaw()]);
}
mixKey(){
   var p=oscP.oxygen,dual=!!(oscP.ids[0]&&oscP.ids[1]);
   return JSON.stringify([oscP.ids,oscP.starlessIds,oscP.exportStarless,p.mode,p.channel,dual&&p.match,dual&&oscP.filterBalance]);
}
outputInputs(onlyOxygen){
   var missing=this.missingStarless(onlyOxygen);
   if(missing)throw Error(missing);
   if(!this.items.some(Boolean))throw Error(tr("Préparer la comparaison.","Prepare comparison first."));
   return (onlyOxygen?oscOxygenActive(this.items):this.items).map((original,slot)=>{
      if(!original)return null;
      oscVerifyPrepared(original,oscP.ids[slot]);
      if(!oscP.exportStarless)return original;
      var starless=original.inspection;
      oscVerifyPrepared(starless,oscP.starlessIds[slot]);
      return starless;
   });
}
estimateMix(){
   var key=this.mixKey();
   try{
      var result=oxygenEstimateMix(this.outputInputs(true));
      var v=oxygenRaw();
      for(var i=0;i<3;i++)v[i]=result.values[i];
      var msg=(oscP.exportStarless?"Starless":tr("Originaux","Originals"))+" · "+
         (result.gaia?"":tr("Gaia indisponible · ","Gaia unavailable · "))+
         tr("Estimation ","Estimate ")+oxygenNames().map((n,i)=>n.replace("OIII ","")+" "+v[i].toFixed(1)+" %").join("  ·  ");
      this.mixEstimate={key:key,values:v.join(),text:msg};
      this.display();
      console.writeln("OIII · "+msg+" · "+result.count+tr(" zones"," patches")+" · "+oxygenModes()[oscP.oxygen.mode]);
      return result;
   }catch(e){
      this.mixEstimate={key:key,failed:true,values:oxygenRaw().join(),text:tr("Coefficients conservés · ","Coefficients unchanged · ")+errText(e)};
      console.warningln(this.mixEstimate.text);this.display();return null;
   }
}
estimateBalance(){
   var key=this.balanceRecipeKey();
   try{
      if(!this.items[0]||!this.items[1])throw Error(tr("Préparer les deux filtres.","Prepare both filters."));
      var missing=this.missingStarless();if(missing)throw Error(missing);
      var items=this.items.map((it,i)=>{
         oscVerifyPrepared(it,oscP.ids[i]);
         if(!oscP.exportStarless)return it;
         oscVerifyPrepared(it.inspection,oscP.starlessIds[i]);
         return it.inspection;
      });
      var result=oscEstimateNoiseBalance(items);
      var label=oscP.exportStarless?"Starless":tr("Originaux","Originals");
      var field=result.snr?tr("S/B","SNR"):"σ",values=result.snr||result.noise;
      var info=label+" · "+field+" Ha + OIII "+values[0].toPrecision(4)+" · "+field+" SII + OIII "+values[1].toPrecision(4)
         +tr(" · estimation "," · estimate ")+((1000-result.tick)/10).toFixed(1)+" % / "+(result.tick/10).toFixed(1)+" %";
      var detail=result.snr?tr("Contraste estimé","Estimated contrast")+" "+result.signal.map(x=>x.toPrecision(5)).join(" / ")+
         " · σ "+result.noise.map(x=>x.toPrecision(5)).join(" / ")+" · "+result.cells+tr(" cellules communes au minimum"," shared cells or more"):"";
      this.balanceEstimate={key:key,tick:result.tick,text:info,detail:detail};
      this.setBalance(result.tick);
      this.display();
      if(detail)console.writeln("OIII · "+detail);
      console.writeln("OIII · "+info+" · "+result.patches+tr(" zones communes"," common patches"));
      return result;
   }catch(e){
      var message=tr("Balance conservée · ","Balance unchanged · ")+errText(e);
      this.balanceEstimate={key:key,text:message};
      console.warningln(message);
      this.display();
      return null;
   }
}
syncBalance(){
   var prev=this.updating;this.updating=true;
   try{
      var os=oscP.filterBalance;
      this.balanceSlider.value=os;
      this.balanceEdits[0].setValue((1000-os)/10);
      this.balanceEdits[1].setValue(os/10);
   }finally{this.updating=prev;}
}
setBalance(tick){
   if(this.updating)return;
   tick=clamp(Math.round(tick),0,1000);
   if(tick==oscP.filterBalance)return;
   oscP.filterBalance=tick;
   this.syncBalance();
   this.oxygenCache={};this.oxygenError="";
   if(this.showingOxygen()&&this.items.some(Boolean)){
      this.redraw.stop();this.redraw.start();
   }else this.updateActions();
}
showingOxygen(){return oscP.oxygen.enabled&&oscP.line%2==1;}
oxygenInspect(){
   return oscP.inspectStarless&&oscOxygenActive(this.items).every(it=>!it||!!it.inspection);
}
oxygenUI(ready,dual){
   var p=oscP.oxygen,on=p.enabled,show=this.showingOxygen(),gaia=oxygenHasGaia(this.items);
   this.previewHelp.text=tr("La STF modifie uniquement les aperçus. Gaia utilise les étoiles des originaux.",
      "STF affects previews only. Gaia uses the stars in the originals.")+
      (show?tr(" Le canal couleur peut aussi contenir du signal Hα ou SII."," The colour channel may also contain Hα or SII signal."):
       tr(" La comparaison vert/bleu ne modifie aucune couche."," Green/blue comparison does not change any output."));
   this.oxygenPanel.visible=this.oxygenRef.visible=show&&ready;
   this.oxygenPanel.enabled=this.oxygenRef.enabled=ready;
   this.oxygenFilters.visible=dual;
   this.oxygenFilters.enabled=!dual||oscOxygenSlot(oscP.ids)<0;
   this.balanceRow.visible=this.estimateRow.visible=dual&&show&&ready;
   this.balanceRow.enabled=ready;
   var hasBoth=!!(this.items[0]&&this.items[1]);
   var missingPair=oscP.exportStarless&&hasBoth&&this.items.some(it=>!it.inspection);
   var hint=!hasBoth?tr("Préparer les deux filtres.","Prepare both filters."):
      missingPair?tr("Ajouter les deux starless ou choisir les originaux.","Add both starless images or select originals."):"";
   this.mixTitle.text="<b>"+(dual?"5b · ":"5 · ")+tr("Mixage OIII","OIII mix")+"</b>";
   this.mixEstimateButton.enabled=show&&ready&&!this.missingStarless(true);
   if(this.mixEstimate&&(this.mixEstimate.key!=this.mixKey()||this.mixEstimate.failed&&this.mixEstimate.values!=oxygenRaw().join()))this.mixEstimate=null;
   this.estimateMode.currentItem=oscP.balanceMetric;
   this.estimateMode.enabled=this.estimateButton.enabled=dual&&show&&hint=="";
   if(this.balanceEstimate&&this.balanceEstimate.key!=this.balanceRecipeKey())this.balanceEstimate=null;
   var report=this.balanceEstimate;
   this.balanceReport.visible=!!(hint||report);
   this.balanceReport.toolTip=hint||(report&&report.detail?report.detail:"");
   this.balanceReport.text=hint||(report?report.text+
      (report.tick!==undefined&&report.tick!=oscP.filterBalance?tr(" · réglage manuel"," · manual override"):""):"");
   this.syncBalance();
   this.compareMode.visible=!on;
   this.oxygenView.visible=on;
   this.oxygenView.enabled=ready;
   for(var j of [1,3])this.methods[j].row.visible=!on;
   this.starlessCheck.toolTip=show?tr("Aperçu seul. Il faut une starless par filtre. Choisir la source finale à l’étape 2.",
      "Preview only. Each filter needs a starless image. Select the output source in step 2."):
      tr("Aperçu seul. Choisir la source finale à l’étape 2.","Preview only. Select the output source in step 2.");
   this.oxygenOnly.visible=on;
   this.oxygenCheck.checked=on;
   this.oxygenRef.currentItem=p.reference;
   this.oxygenMode.currentItem=p.mode;this.oxygenChannel.currentItem=p.channel;
   this.oxygenFilters.currentItem=p.match?1:0;
   var max=p.mode==2?100:300,names=oxygenNames(),v=oxygenRaw();
   for(var i=0;i<3;i++){
      var c=this.oxygenControls[i];
      c.label.text=names[i].replace("OIII ","")+" (%)";
      c.enabled=ready&&(i!=1||gaia);
      c.setRange(0,max);c.slider.setRange(0,10*max);
      c.setValue(i==1&&ready&&!gaia?0:v[i]);
      c.toolTip=i==1&&!gaia?tr("Calibration Gaia requise sur chaque filtre qui contribue à l’OIII.","Each contributing filter needs Gaia calibration."):
         [tr("Poids relatif, divisé par la somme des poids.","Relative weight divided by the sum of weights."),
          tr("Gain appliqué avant le maximum pixel par pixel.","Gain applied before the pixel-wise maximum."),
          tr("Opacité de 0 à 100 %. Échelle commune si nécessaire.","Opacity from 0 to 100%. Shared rescaling if needed.")][p.mode];
   }
   for(var b of this.keep)b.visible=!show&&oscP.comparison==0;
   var reportMix=this.mixEstimate;
   this.oxygenNote.text=!ready?tr("Préparer les filtres pour afficher le mélange.","Prepare the filters to preview the mix."):
      this.missingStarless(true)||(reportMix&&reportMix.failed?reportMix.text:this.oxygenError)||
      (reportMix?reportMix.text+(reportMix.values!=oxygenRaw().join()?tr(" · réglage manuel"," · manual override"):""):
      (gaia?"":tr("Gaia indisponible · poids nul. ","Gaia unavailable · zero weight. "))+
      [tr("Poids normalisés.","Normalised weights."),tr("Maximum après application des gains.","Maximum after applying gains."),
       tr("Opacités · mise à l’échelle commune si nécessaire.","Opacities · shared rescaling if needed.")][p.mode]);
}
oxygenPreview(){
   var inspect=this.oxygenInspect(),p=oscP.oxygen;
   var items=oscOxygenActive(this.items).map(it=>it&&inspect?it.inspection:it);
   var key=items.filter(Boolean);
   if(!this.oxygenCache.items||key.length!=this.oxygenCache.items.length||key.some((it,i)=>it!==this.oxygenCache.items[i])||
      this.oxygenCache.match!==p.match||this.oxygenCache.channel!==p.channel||this.oxygenCache.balance!==oscP.filterBalance)
      this.oxygenCache={items:key,match:p.match,channel:p.channel,balance:oscP.filterBalance};
   var plan=oxygenPlan(items,this.oxygenCache),mix=plan.oxygen;
   var refIndex=p.reference;
   // An unusable comparison must never change or veto a valid output.
   var ref=null,refError="";
   try{ref=mix.reference(refIndex);}
   catch(e){refError=errText(e);}
   var data=plan.source.data,lo=Infinity,hi=-Infinity;
   for(var x of data){lo=Math.min(lo,x);hi=Math.max(hi,x);}
   var t=normalizationForExport(lo,hi);
   if(t.applied)data=data.map(v=>(v+t.addition)*t.scale);
   var final={data:data,stats:oscSummary(data)};
   var pair=[ref,final],prefs=oscP.previewSTF[3],source=plan.source.item;
   var stretches=[];
   var shared=prefs.shared?oscSTF([(ref||final).stats],prefs.commonTarget):null;
   var label=key.length==2?oscRatioLabel():oscFilter(source.slot);
   this.panes[0].title=tr("Référence · ","Reference · ")+oxygenNames()[refIndex];
   this.panes[1].title=tr("OIII final · ","Final OIII · ")+oxygenModes()[p.mode];
   for(var i=0;i<2;i++){
      var a=pair[i];
      this.boxes[i].setBitmap(a?renderMonoBitmap(source.w,source.h,a.data,stretches[i]=shared||oscSTF([a.stats],prefs.targets[i]),null):null);
      this.notes[i].text=a?(inspect?"Starless":"Original")+" · "+label+
         format(tr("\nMédiane %.6f · bruit estimé %.6f","\nMedian %.6f · estimated noise %.6f"),a.stats.mid,a.stats.noise):
         refError;
   }
   if(this.region)oscRegion(this,source,pair,stretches,3,plan,t,refIndex);
}

display(){
   this.redraw.stop();this.blink.clear();
   this.oxygenError="";
   var j=oscP.line,item=this.items[j>>1];
   if(!item){this.updateActions();return;}
   if(this.showingOxygen()){
      try{this.oxygenPreview();this.blink.pair(this.boxes[0],this.boxes[1],this.panes.map(g=>g.title));}
      catch(e){
         this.oxygenError=errText(e);if(this.region)this.region.clear();
         for(var i=0;i<2;++i){
            this.boxes[i].setBitmap(null);this.notes[i].text=this.oxygenError;
            this.panes[i].title=i?tr("OIII final","Final OIII"):tr("Référence","Reference");
         }
      }
      this.updateActions();return;
   }
   var inspecting=oscP.inspectStarless&&item.inspection;
   var source=inspecting?item.inspection:item;
   var mode=oscP.comparison,results=source.results[j%2];
   if(mode==0)this.seen[j]=true;
   var pair,titles,footnote=["",""];
   if(mode==1){
      pair=source.channels;
      titles=[tr("Canal vert","Green channel"),tr("Canal bleu","Blue channel")];
   }else{
      pair=results;
      titles=[tr("A · Profil du capteur","A · Sensor profile"),tr("B · Calibration Gaia","B · Gaia calibration")];
      footnote[0]="Sony IMX"+oscSensors[oscP.sensor][0]+" · ";
      if(item.models[1])footnote[1]=format(tr("%d étoiles · ","%d stars · "),item.models[1].stars);
   }
   var prefs=oscP.previewSTF[mode],commonSTF=null;var stretches=[];
   if(prefs.shared){
      var stats=pair.filter(Boolean).map(entry=>entry.stats);
      if(stats.length)commonSTF=oscSTF(stats,prefs.commonTarget);
   }
   for(var i=0;i<2;i++){
      var entry=pair[i];
      this.panes[i].title=titles[i];
      if(entry){
         var stretch=commonSTF||oscSTF([entry.stats],prefs.targets[i]);stretches[i]=stretch;
         this.boxes[i].setBitmap(renderMonoBitmap(item.w,item.h,entry.data,stretch,null));
      }else this.boxes[i].setBitmap(null);
      if(entry){
         var s=entry.stats;
         this.notes[i].text=source.view.id+" · "+footnote[i]+format(tr("Médiane %.6f\nBruit estimé %.6f · sous zéro %.3f %%","Median %.6f\nEstimated noise %.6f · below zero %.3f%%"),s.mid,s.noise,s.negative);
      }else this.notes[i].text=item.error;
   }
   if(this.region)oscRegion(this,source,pair,stretches,mode,null,null,null);
   this.blink.pair(this.boxes[0],this.boxes[1],titles);
   this.updateActions();
}
updateActions(){
   var dual=!!(oscP.ids[0]&&oscP.ids[1]),ready=this.items.some(Boolean),valid=true;
   var on=oscP.oxygen.enabled,show=this.showingOxygen();
   this.layerHint.text=on?tr("Choisir A/B pour les raies rouges. Régler l’OIII en 5.","Select A/B for the red lines. Adjust OIII in step 5."):this.layerHintText;
   this.emptyFilters.visible=!oscP.ids.some(Boolean);
   for(var slot=0;slot<2;slot++)this.filterGroups[slot].visible=!!oscP.ids[slot];
   var active=this.items[oscP.line>>1];
   this.compareMode.enabled=ready;
   var canInspect=show?ready&&oscOxygenActive(this.items).every(it=>!it||!!it.inspection):!!(active&&active.inspection);
   this.starlessCheck.enabled=canInspect;
   this.starlessCheck.checked=canInspect&&oscP.inspectStarless;
   var updating=this.updating;this.updating=true;
   try{
      this.oxygenUI(ready,dual);
      var prefs=oscP.previewSTF[this.showingOxygen()?3:oscP.comparison];
      this.previewStretchMode.currentItem=prefs.shared?1:0;
      this.previewStretchMode.enabled=ready;
      for(var side=0;side<2;side++){
         this.previewTargets[side].setValue(prefs.shared?prefs.commonTarget:prefs.targets[side]);
         this.previewTargets[side].enabled=!!this.boxes[side].bitmap&&(!prefs.shared||side==0||!this.boxes[0].bitmap);
      }
   }finally{this.updating=updating;}
   for(var j=0;j<4;j++){
      var item=this.items[j>>1],needed=!(on&&j%2);
      var methodRow=this.methods[j];
      methodRow.enabled=!!item&&needed;
      for(var m=0;m<2;m++){
         var radio=methodRow.buttons[m];
         radio.visible=!(on&&j%2);radio.enabled=methodRow.enabled&&!!item.models[m];
         if(oscP.choice[j]==m&&!radio.checked)radio.checked=true;
      }
      methodRow.compareButton.enabled=!!item;
      if(item&&needed&&!item.models[1]&&oscP.choice[j])valid=false;
   }
   if(show){
      this.current.text="<b>"+tr("OIII final","Final OIII")+"</b> · "+(dual?"Ha + OIII / SII + OIII":oscFilter(oscP.line>>1));
   }else if(active){
      var j=oscP.line,chosen=oscP.choice[j];
      this.current.text="<b>"+oscLineName(j)+"</b>  ·  "+active.w+" × "+active.h+
         (this.methods[j].enabled?tr("  ·  Choix ","  ·  Selected ")+(chosen?"B":"A")+(active.models[chosen]?"":" ⚠"):"");
   }
   var labels=[tr("Retenir A pour cette couche","Use A for this layer"),tr("Retenir B pour cette couche","Use B for this layer")];
   var selected=oscP.choice[oscP.line];
   for(var side=0;side<2;side++){
      this.keep[side].enabled=!!active&&!!this.boxes[side].bitmap&&this.methods[oscP.line].enabled;
      this.keep[side].text=(this.keep[side].enabled&&selected==side?"✓ ":"")+labels[side];
   }

   var missing=this.missingStarless();
   var mixIssue=this.oxygenError;
   if(on&&ready&&!mixIssue)try{
      oxygenInputs(this.items);oxygenWeights(this.items);
   }catch(e){mixIssue=errText(e);}
   this.oxygenOnly.enabled=on&&ready&&!this.missingStarless(true)&&!mixIssue;
   this.createButton.enabled=ready&&valid&&!missing&&!mixIssue;
   this.updateOscGuide(ready,valid,mixIssue,missing);
   if(mixIssue){this.outText.text=mixIssue;this.ensureLayoutUpdated();return;}
   var desc=ready?this.selectedLayersSummary():tr("Préparer les filtres à l’étape 3.","Prepare filters in step 3.");
   if(missing){
      this.outText.text=missing;this.ensureLayoutUpdated();
      return;
   }
   this.outText.text=!valid?tr("B indisponible sur une couche. Sélectionner A.","B unavailable for a layer. Select A."):desc;
   this.ensureLayoutUpdated();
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
   if(oscP.oxygen.enabled)return red+"\nOIII · "+(this.items.some(Boolean)?oxygenSummary(this.items):tr("Mixage final","Final mix"))+
      (first&&second?"\n"+oscRatioLabel():"");
   if(!first||!second)return red+"     "+layer("OIII",first?1:3);
   var firstOxygen=layer(oscLineName(1),1),secondOxygen=layer(oscLineName(3),3);
   return red+"\n"+firstOxygen+"\n"+secondOxygen;
}
missingStarless(onlyOxygen=false){
   if(!oscP.exportStarless)return "";
   var filters=[];
   for(var slot=0;slot<2;slot++){
      if(onlyOxygen&&oscOxygenSlot(oscP.ids)>=0&&slot!=oscOxygenSlot(oscP.ids))continue;
      if(oscP.ids[slot]&&!oscP.starlessIds[slot])filters.push(oscFilter(slot));
   }
   return filters.length?tr("Ajouter la starless pour ","Add the starless image for ")+filters.join(", "):"";
}
create(onlyOxygen=false){
   this.commitEdits();
   var inputs=this.outputInputs(onlyOxygen);
   var plans=onlyOxygen?[oxygenPlan(inputs,{})]:oscPlans(inputs,oscP.choice,oscP.oxygen.enabled);
   this.progressStage=6;this.progressMessage=tr("Création des couches…","Creating layers…");this.updateActions();
   var result=oscRender(plans,msg=>this.notify(msg));
   this.createdKey=this.oscOutputKey();
   this.creationMessage=(onlyOxygen?tr("OIII créé","OIII created"):tr("Couches créées","Layers created"))+" · "+result.map(w=>w.mainView.id).join(", ");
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
   this.ctReports=[];this.continuumMeasurementIds=sessionMeasurementIds;
   this.histogramMinimum=0;this.histogramMaximum=1;


   this.titleLabel=suiteHeading(this);
   this.languageCombo = makeCombo(this,["Français","English"],P.language == "en" ? 1 : 0,function(index){
      if ( self.updating || self.busy ) return;
      var language = index == 1 ? "en" : "fr";
      if ( language == P.language ) return;
      self.timer.stop(); P.language = language; self.relaunch = true; self.host.ok();
   });
   var header = new HorizontalSizer; header.spacing = 8;
   header.add(suiteTabs(this,P.operation+1,P.language)); header.addSpacing(8); header.add(this.titleLabel); header.addStretch(); suiteBlink(this,tr,header); header.add(this.languageCombo);
   this.helpButton=suiteHelpButton(this);
   header.add(this.helpButton);
   this.mixGuide=suiteMixerGuide(this,tr,true);
   this.continuumInputRow=new Control(this);
   this.continuumInputRow.sizer=new HorizontalSizer;
   this.continuumInputRow.sizer.spacing=6;
   this.continuumInputRow.sizer.add(makeLabel(this.continuumInputRow,tr("1 · Sources","1 · Inputs")));
   this.continuumInputCombo=makeCombo(this.continuumInputRow,[tr("Starless (sans étoiles)","Starless"),tr("Avec étoiles","With stars")],
      P.continuumStarless?0:1,function(index)
      {
         if ( self.updating || self.busy || P.operation!=1 ) return;
         var ids=P.ids.concat(P.rgbIds),next=ids.map((id,i)=>ctId(i,index==0));
         if(ids.every((id,i)=>!id||findView(next[i]))){
            P.ids=next.slice(0,3);P.rgbIds=next.slice(3);
         }else if(P.ct.links.some(link=>!!link)){
            self.continuumInputCombo.currentItem=P.continuumStarless?0:1;
            showError(self,tr("Paires incomplètes. Utiliser Traitement pour changer de sortie, ou compléter les associations.","Incomplete pairs. Switch output with Processing, or complete the pairings."));return;
         }
         P.continuumStarless=index==0;self.refreshSourceLists();self.invalidatePreview();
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
   var shoLabel=tr("SHO couleur","Color SHO");
   this.rgbSourceLabel=tr("RVB couleur","Color RGB");
   this.sourceLabelWidth=Math.max(this.font.width(shoLabel),this.font.width(this.rgbSourceLabel))+this.logicalPixelsToPhysical(2);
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
   this.shoDimensions=sourceSizeColumn(this.sourcesGroup,this.shoColorList);
   shoRow.add(sourceColumn(this.sourcesGroup,shoLabel,this.sourceLabelWidth));
   shoRow.add(this.shoColorList,100);shoRow.add(this.shoDimensions);shoRow.add(shoBrowse);shoRow.add(shoClear);
   ss.add(shoRow);
   for ( let s = 0; s < 3; ++s )
   {
      let row = new HorizontalSizer;
      row.spacing = 4;
      let label = sourceColumn(this.sourcesGroup,SOURCE_NAMES[s],this.sourceLabelWidth);
      let list = new ViewList(this.sourcesGroup);
      list.getMainViews();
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
      let dimensions = sourceSizeColumn(this.sourcesGroup,list);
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
      self.commitEdits(); self.timer.stop(); P.combination=index;self.mixGuide.choose();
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
         if ( self.updating || !findView(P.ids[s]) ) return;
         self.mixGuide.choose();activeWeights()[s] = Math.round(clamp(value,0,P.combination==2?100:300)*10)/1000;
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
   this.monoPresets=[];
   this.presetCombo = makeCombo(this.weightsGroup,[tr("Personnalisé","Custom")],0,function(index){
      if(!self.updating){
         self.presetButton.enabled=!!self.monoPresets[index];self.mixGuide.pending=self.presetButton.enabled?"preset":"";
         self.updateMixGuide();
      }
   });
   this.presetButton = makeButton(this.weightsGroup,tr("Appliquer","Apply"),function(){
      var preset=self.monoPresets[self.presetCombo.currentItem];
      if(preset){self.mixGuide.choose();self.setWeights(preset);}
   });
   var presets = new HorizontalSizer; presets.spacing=5; presets.add(this.presetCombo,100); presets.add(this.presetButton);
   weightsSizer.insert(2,presets);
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
   this.copyFootButton=makeButton(this.advancedGroup,tr("Copier le pied vers les couches chargées","Copy foot to loaded layers"),function(){
      self.commitEdits();self.updating=true;
      try{for(var s=0;s<3;++s)if(findView(P.ids[s])){P.footTargets[s]=P.histFloorTarget;self.sourceFloorControls[s].setValue(P.histFloorTarget);}}
      finally{self.updating=false;}
      self.schedulePreview();
   });
   advancedSizer.add(this.copyFootButton);this.advancedGroup.sizer=advancedSizer;

   this.displayGroup=new GroupBox(this);
   this.displayGroup.title=tr("Affichage de l'aperçu","Preview display");
   this.shoDisplaySource=new Control(this.displayGroup);
   this.sourceModeCombo=makeCombo(this.shoDisplaySource,[tr("Linéaires","Linear"),tr("Non linéaires","Nonlinear")],P.sourceMode,function(index){
      if(self.updating||self.busy)return;
      P.sourceMode=index;P.useSTF=index==0;self.mixGuide.modeChosen=true;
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
   var histogramRow = new HorizontalSizer; histogramRow.spacing=3;
   histogramRow.add(this.histScaleCombo); histogramRow.addStretch(); histogramRow.add(this.histZoomCombo); histogramRow.add(this.histStartControl);
   this.shoHistSelector.sizer=histViewRow;
   this.continuumRangeCombo=makeCombo(this.histGroup,[tr("0–1 étendu","Extended 0–1"),
      tr("Mesurée","Measured")],P.continuumMeasuredRange?1:0,function(index)
   {
      if ( self.updating || self.busy || P.operation!=1 ) return;
      P.continuumMeasuredRange=index==1;
      self.updateSelectedHistogram();
   });
   this.continuumRangeCombo.toolTip=tr("Plage 0–1 étendue : inclut aussi les valeurs sous 0 ou au-dessus de 1. Plage mesurée : zoome sur les données et le zéro.",
                                      "Extended 0–1 range: also includes values below 0 or above 1. Measured range: fits the data and zero.");
   histogramSizer.add(this.shoHistSelector);histogramRow.insert(0,this.continuumRangeCombo);histogramSizer.add(histogramRow);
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
   ctBuild(this,right);right.add(this.advancedGroup);right.add(this.statusLabel);
   var left=new VerticalSizer; left.spacing=4;
   left.add(this.continuumInputRow);left.add(this.sourcesGroup);left.add(this.rgbGroup);left.add(this.displayGroup);left.add(this.weightsGroup);
   left.add(this.ctLineGroup);left.add(this.ctEstGroup);left.add(this.ctStarGroup);
   this.leftStack=left;this.ctDisplayMoved=false;
   left.add(this.histGroup,100);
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
      var links=P.ct.links.slice(),extracted=P.ct.extracted.slice(),starless=P.continuumStarless;
      P=cloneDefaults();P.ids=ids;P.rgbIds=rgb;P.language=language;P.operation=operation;
      P.ct.links=links;P.ct.extracted=extracted;P.continuumStarless=starless;self.ctReports=[];self.ctManual=[];self.ctError=[];self.ctExplicitRef=false;
      self.mixGuide.restart();self.refreshControls(); self.invalidatePreview();
   });
   this.applyButton=makeButton(this,tr("Créer la luminance","Create luminance"),function(){
      self.runBusy(function()
      {
         self.commitEdits();
         if ( P.operation==1 ){renderContinuumLayers(self,[P.continuumView]);self.ctDone=ctFlowKey(self);}
         else{
            self.mixGuide.choose();self.mixGuide.inProgress=6;self.updateMixGuide();
            let output=fullRender(self);self.mixGuide.created=output.mainView.id;
         }
         saveSettings();
      });
   });
   this.shoApplyHelp=tr(
      "Crée une image monochrome 32 bits depuis les sources originales. La STF est transmise pour l'affichage seulement ; les pixels ne sont pas étirés. Une translation et une remise à l'échelle préservent les écarts si la sortie dépasse [0,1].",
      "Creates a 32-bit grayscale image from the original sources. STF is transferred for display only; pixels are not stretched. A shift and rescaling preserve differences if the output exceeds [0,1].");
   this.continuumBatchButton=makeButton(this,tr("Créer les couches cochées","Create checked layers"),function()
   {
      self.runBusy(function(){self.commitEdits();renderContinuumLayers(self,self.checkedContinuumLines());self.ctDone=ctFlowKey(self);saveSettings();});
   });
   this.closeButton=makeButton(this,tr("Fermer","Close"),function(){if(self.busy)return;self.commitEdits();self.timer.stop();self.host.ok();});
   var buttons=new HorizontalSizer; buttons.spacing=6;
   buttons.add(this.newInstanceButton);buttons.add(this.resetButton);
   this.ctSummary=makeLabel(this,"");this.ctSummary.wordWrapping=true;
   this.ctSummary.setScaledFixedHeight(30);buttons.add(this.ctSummary,100);
   this.monoSpacer=this.mixGuide.summary;buttons.add(this.monoSpacer,100);
   buttons.add(this.applyButton);buttons.add(this.continuumBatchButton);buttons.add(this.closeButton);
   this.sizer=new VerticalSizer; this.sizer.margin=8; this.sizer.spacing=6;
   this.sizer.add(header);this.sizer.add(this.mixGuide);this.sizer.add(this.ctGuide);this.sizer.add(columns,100);this.sizer.add(buttons);

   this.timer=new Timer;this.timer.periodic=false;this.timer.interval=P.previewDelay;
   this.timer.onTimeout=function(){if(P.previewAuto)self.refreshPreview();};
   // Leave room for both optional continuum controls in a short window.
   var compact=null;
   this.onResize=function(w,h) {
      var tight=h<self.logicalPixelsToPhysical(1000);
      if(tight===compact)return;
      compact=tight;
      self.sizer.spacing=tight?4:6;
      left.spacing=tight?3:6;
      for(var group of [self.sourcesGroup,self.rgbGroup,self.continuumGroup,self.displayGroup,self.histGroup]){
         group.sizer.margin=tight?3:6;
         group.sizer.spacing=tight?2:(group===self.displayGroup||group===self.histGroup?5:4);
      }
      if(P.operation==1)self.ensureLayoutUpdated();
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
   this.rgbLists=[];this.rgbDimensions=[];
   for ( let c of [3,0,1,2] )
   {
      let all=c==3;
      var row=new HorizontalSizer;row.spacing=4;
      var label=sourceColumn(this.rgbGroup,all?this.rgbSourceLabel:rgbLabel(c),this.sourceLabelWidth);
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
      this.rgbDimensions[c]=sourceSizeColumn(this.rgbGroup,list);
      row.add(label);row.add(list,100);row.add(this.rgbDimensions[c]);row.add(browse);row.add(clear);
      this.rgbGroup.sizer.add(row);
   }
   var choices=this.ctLineGroup=new GroupBox(this);
   choices.title=tr("2 · Raies et références","2 · Lines and references");
   choices.sizer=ctRow();choices.sizer.margin=5;
   this.continuumGroup=new GroupBox(this);
   this.continuumGroup.title=tr("Dosage par raie et fond","Line amounts and background");
   this.continuumGroup.sizer=new VerticalSizer;
   this.continuumGroup.sizer.margin=6;this.continuumGroup.sizer.spacing=4;
   this.continuumControls=[];
   for ( let line=0; line<3; ++line )
   {
      let settings=P.continuum[line];
      let select=new CheckBox(choices);
      select.text=SOURCE_NAMES[line]+(ctRedOnly(line)?" → R":"");
      select.checked=settings.selected;
      select.toolTip=tr("Activer la soustraction et la création pour cette raie. Décocher affiche la couche originale.",
                        "Enable subtraction and output for this line. Uncheck to display the original layer.");
      select.onCheck=function(value)
      {
         if ( self.updating || self.busy ) return;
         P.continuum[line].selected=value;
         if(value)P.continuumView=line;
         self.updateContinuumActions();
         if ( line==P.continuumView ) self.schedulePreview();
      };
      var reference=makeCombo(choices,ctRedOnly(line)?["R"]:ctRefNames(),
         ctRedOnly(line)?0:OIII_REFS.indexOf(settings.reference),function(index)
         {
            if ( self.updating || self.busy || ctRedOnly(line) || !P.continuum[line].selected || !Number.isInteger(OIII_REFS[index]) ) return;
            self.ctExplicitRef=true;self.ctAutoRef=false;self.ctError[line]="";P.continuum[line].reference=OIII_REFS[index];P.continuum[line].w=null;P.continuumView=line;self.updateContinuumActions();
            if ( line==P.continuumView ) self.schedulePreview();
         });
      let amount=new NumericControl(this.continuumGroup);
      amount.label.text=tr("Appliqué (%)","Applied (%)");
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
         P.continuum[line].percent=percent;P.continuum[line].needRed=P.continuum[line].needGB=false;
         self.ctError[line]="";self.ctManual[line]=ctSignature(line);
         if(line==P.continuumView)self.updateContinuumActions();else ctRefreshGuide(self);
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
      choices.sizer.add(select);
      if(line==2)choices.sizer.add(reference,100);else{reference.visible=false;choices.sizer.addSpacing(8);}
      let title=makeLabel(this.continuumGroup,SOURCE_NAMES[line]);title.setScaledFixedWidth(30);
      let measured=makeLabel(this.continuumGroup,"—");measured.setScaledFixedWidth(110);
      let restore=makeButton(this.continuumGroup,tr("Revenir à k","Restore k"),()=>{
         if(self.busy||!ctEstimateValid(self,line))return;
         let value=ctEstimatedPercent(self,line);
         amount.setValue(value);amount.onValueUpdated(value);
         self.ctManual[line]=null;self.updateContinuumActions();
      });
      row.add(title);row.add(makeLabel(this.continuumGroup,tr("Estimé","Estimate")));row.add(measured);
      row.add(amount,100);row.add(restore);row.add(estimate);
      this.continuumGroup.sizer.add(row);
      this.continuumControls.push({select,reference,amount,estimate,measured,restore});
   }
   this.continuumBackgroundCombo=makeCombo(this.continuumGroup,
      [tr("Libre","Unadjusted"),tr("Négatifs → médiane","Negatives → median"),
       tr("Aligner au pied de l’original","Match the original histogram foot"),tr("Protection des creux","Protect dark patches"),tr("Centré sur la médiane","Median centred"),tr("Centré sur le fond mesuré (P10)","Measured sky (P10)")],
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
      P.continuum[P.continuumView].matchStars=value;self.updateContinuumActions();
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
   this.continuumDisplay=makeCombo(this.continuumPreviewTools,ctViews(),0,
      function(){if(!self.updating&&!self.busy)self.schedulePreview();});
   this.continuumDisplay.toolTip=tr("Choisir la couche à afficher.","Choose the layer to display.");
   this.continuumPreviewTools.sizer.add(this.continuumDisplay);
}

estimateContinuumAmount(line){this.ctEstimate([line]);}
ctEstimate(lines,method,guided=false){
 if(this.busy)return;
 if(!lines.length){this.statusLabel.text=tr("Cocher une raie attribuée.","Check an assigned line.");return;}
 var errors=[],count=0;
 this.runBusy(()=>{
    this.commitEdits();
    for(let line of lines){
       var old=P.ct.method;
       try{
          this.statusLabel.text=SOURCE_NAMES[line]+" · "+tr("Mesure des étoiles…","Measuring stars…");
          CoreApplication.processEvents();
          if(method!==undefined)P.ct.method=method;
          this.ctError[line]="";
          var result=ctMeasure(line,(n,total)=>{
             let msg=SOURCE_NAMES[line]+tr(" · Toute l’image · zone "," · Whole image · tile ")+n+" / "+total;
             this.statusLabel.text=msg;
             if(this.ctRunning){this.ctProgress=msg;this.ctGuide.hint.text=msg;}
          }),s=P.continuum[line],best=result.best;
          var percent=continuumTick(100*best.k)/10;
          if(percent*ctFluxCoefficient(s)>90)throw Error(tr("Réduire c.","Reduce c."));
          s.percent=percent;s.w=best.w;s.reference=best.ref;s.needRed=s.needGB=false;
          P.ct.method=old;
          result.key=ctSignature(line);this.ctReports[line]=result;this.ctManual[line]=null;
          if(P.ct.variable&&best.spatial){
             let model=best.spatial;
             console.writeln(SOURCE_NAMES[line]+" · "+ctModelMode(P.ct.kModel)+" → "+
                (model.reason?ctModelName(0)+" · "+ctSpatialReason(model.reason):ctSpatialLabel(ctScaleSurface(model,percent)))+
                (model.fallback?" · "+ctSpatialReason(model.fallback):""));
          }
          console.writeln(SOURCE_NAMES[line]+" · "+ctMethods()[best.m]+" · "+percent+" % · "+best.kept+" stars · "+best.w.join(" / "));
          count++;
       }catch(e){this.ctError[line]=errText(e);errors.push(SOURCE_NAMES[line]+" · "+errText(e));if(console.abortRequested)break;}
       finally{P.ct.method=old;}
    }
    if(lines.length==1)P.continuumView=lines[0];
    this.updateContinuumActions();
 });
 if(count&&!guided)this.schedulePreview();
 if(errors.length){this.statusLabel.text=errors.join(" / ");showError(this,errors.join("\n"));}
 return !errors.length&&count===lines.length;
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
         if(ctRedOnly(line))ctRedReset(settings);else ctOxygenReset(settings);
         row.reference.enabled=!ctRedOnly(line)&&available[line]&&settings.selected;
         row.amount.enabled=row.estimate.enabled=available[line]&&settings.selected;
         row.select.checked=available[line]&&settings.selected;
         row.reference.currentItem=ctRedOnly(line)?0:OIII_REFS.indexOf(settings.reference);
         row.amount.setValue(settings.percent);
      }
      var canDisplay=available[P.continuumView]&&P.continuum[P.continuumView].selected;
      this.continuumDisplay.enabled=canDisplay;
      this.applyButton.enabled=canDisplay&&!P.continuum[P.continuumView].needRed&&!P.continuum[P.continuumView].needGB;
      this.continuumBackgroundCombo.enabled=canDisplay;
      var setting=P.continuum[P.continuumView];
      ctSync(this);this.continuumMatchStars.visible=ctMode()==0;
      this.continuumMatchStars.enabled=ctMode()==0&&canDisplay;
      this.continuumMatchStars.checked=setting.matchStars;
      this.continuumBackgroundCombo.currentItem=setting.background;
      this.continuumPreserve.visible=setting.background==CONTINUUM_PROTECT;
      this.continuumPreserve.enabled=setting.background==CONTINUUM_PROTECT&&canDisplay;
      this.continuumPreserve.setValue(setting.preserve);
      this.continuumBatchButton.enabled=this.checkedContinuumLines().length>0;
      if(this.dimensionIssue){
         for(let line of this.checkedContinuumLines()){
            try{continuumPair(line);}
            catch(e){
               this.continuumBatchButton.enabled=false;
               if(line==P.continuumView)this.applyButton.enabled=false;
            }
         }
      }
      if(P.ct.variable){
         let waiting=this.checkedContinuumLines().filter(i=>P.continuum[i].percent>0&&ctSpatialState(this,i).reason=="stale");
         if(waiting.length){
            this.continuumBatchButton.enabled=false;
            if(waiting.includes(P.continuumView))this.applyButton.enabled=false;
            this.continuumBatchButton.toolTip=waiting.map(i=>SOURCE_NAMES[i]).join(", ")+tr(" · Tout estimer"," · Estimate all");
         }else this.continuumBatchButton.toolTip="";
      }else this.continuumBatchButton.toolTip="";
      let layoutKey=[ctMode(),P.ct.dual,P.ct.shared,P.continuumStarless,setting.background==CONTINUUM_PROTECT,
                     P.continuumView==2&&setting.reference>=3].join("/");
      if(this.ctLayoutKey!==layoutKey){
         this.ctLayoutKey=layoutKey;
         this.ensureLayoutUpdated();
      }
      var stale=this.checkedContinuumLines().filter(i=>P.continuum[i].needRed||P.continuum[i].needGB);
      if(stale.length){
         this.continuumBatchButton.enabled=false;
         this.ctNote.text=stale.map(i=>SOURCE_NAMES[i]).join(" / ")+tr(" · ancienne référence incompatible. Réestimer k ou régler le dosage."," · incompatible old reference. Re-estimate k or set amount.");
      }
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
   this.clipLabel.setScaledMinHeight(continuum?29:0);
   this.continuumInputRow.visible=continuum;if(!continuum)ctSync(this);
   var updating=this.updating;this.updating=true;
   this.continuumRangeCombo.currentItem=P.continuumMeasuredRange?1:0;
   this.continuumSTFCombo.currentItem=P.continuumFixedSTF?1:P.continuumOpenShadows?2:0;
   this.continuumInputCombo.currentItem=P.continuumStarless?0:1;
   this.updating=updating;
   this.histControl.showZero=continuum;
   if(this.blink.lastOperation!==P.operation){
      if(this.blink.lastOperation!==undefined)this.blink.stfChoice[this.blink.lastOperation]=this.blink.shared.checked;
      else this.blink.stfChoice=[true,false];
      this.blink.shared.checked=this.blink.stfChoice[P.operation];
      this.blink.lastOperation=P.operation;
   }
   this.blink.shared.visible=!continuum||!P.ct.dual;
   this.mixGuide.visible=!continuum;
   this.sourcesGroup.title=continuum?tr("Sources SHO","SHO sources"):tr("1 · Sources SHO","1 · SHO sources");
   this.prepareButton.text=continuum?tr("Préparer / rafraîchir","Prepare / refresh"):tr("4 · Préparer / rafraîchir","4 · Prepare / refresh");
   suiteMixerButton(this.prepareButton,!continuum);
   this.ctGuide.visible=this.ctSummary.visible=continuum;this.ctLayoutKey="";this.monoSpacer.visible=!continuum;
   if(continuum!=this.ctDisplayMoved){
      if(continuum){this.leftStack.remove(this.displayGroup);this.ctDisplaySlot.add(this.displayGroup);}
      else{this.ctDisplaySlot.remove(this.displayGroup);this.leftStack.insert(3,this.displayGroup);}
      this.ctDisplayMoved=continuum;
   }

   this.displayGroup.title=continuum?tr("5 · Aperçu et comparaison","5 · Preview and comparison"):tr("2 · Données et affichage","2 · Data and display");
   this.applyButton.text=continuum?tr("Créer cette couche","Create this layer"):tr("6 · Créer la luminance","6 · Create luminance");
   this.applyButton.toolTip=continuum?tr("Exporter la couche affichée en monochrome 32 bits.","Export the displayed layer as a 32-bit monochrome image."):this.shoApplyHelp;
   this.prepareButton.enabled=this.updatePreviewButton.enabled=this.applyButton.enabled=true;
   if(!continuum)this.updateCombinationControls();
   this.updateFootControls();
   this.updateSTFControls();
   this.updateContinuumActions();
   this.updateSelectedHistogram();this.updateMixGuide();
}

updateMixGuide(){
   if(P.operation!=0||!this.mixGuide||!this.timer)return;
   if(this.previewDirty)this.blink.clear();
   let g=this.mixGuide,present=monoAvailability(),loaded=present.some(Boolean);
   let mode=combinationLabels()[P.combination];
   if(P.combination==0)mode=P.normalizeWeights?tr("Moyenne","Mean"):tr("Somme","Sum");
   let names=SOURCE_NAMES.filter((n,i)=>present[i]&&(P.combination==MULTISCALE?
      P.detailWeights[i]>0||P.broadWeights[i]>0:activeWeights()[i]>0));
   let mix=[
      P.normalizeWeights?tr("Moyenne · les poids sont normalisés.","Mean · weights are normalized."):tr("Somme · les coefficients sont appliqués directement.","Sum · coefficients are applied directly."),
      tr("Maximum · le gain de chaque source est appliqué avant le maximum.","Maximum · each gain is applied before taking the maximum."),
      tr("Écran · ajuster chaque opacité de 0 à 100 % sur des données comprises entre 0 et 1.","Screen · adjust each opacity from 0 to 100% on data in the range [0,1]."),
      tr("Moyenne puissance · augmenter p pour renforcer les valeurs élevées.","Power mean · raise p to emphasize brighter values."),
      tr("Fusion multiscale · régler les poids des détails fins puis ceux des grandes structures.","Multiscale fusion · adjust fine detail weights and then large structure weights.")
   ][P.combination];
   suiteMixerProgress(this,tr,{
      inputs:JSON.stringify(P.ids),loaded:loaded,auto:P.previewAuto,prepared:CACHE!=null,
      current:!this.previewDirty&&!!this.lastMix&&!!this.previewBox.bitmap,
      first:tr("Charger une image SHO couleur ou des couches SII, Ha ou OIII alignées. Les couches absentes sont ignorées.",
         "Load a colour SHO image or registered SII, Ha or OIII layers. Missing layers are ignored."),
      data:P.sourceMode?tr("Images déjà étirées · affichage direct. Vérifier que les couches sont au même stade de traitement.","Stretched images · direct display. Check that the layers are at the same processing stage."):
         tr("Vérifier le mode des sources. Pour les données linéaires, la STF ne change que l’affichage.","Check the source mode. For linear data, STF affects display only."),
      mix:mix+" "+tr("Choisir un préréglage ou régler les poids.","Select a preset or edit the weights."),
      problem:this.monoMixError,
      pendingText:tr("Cliquer sur « Appliquer » pour charger les poids sélectionnés.","Click Apply to load the selected weights."),
      applyText:this.presetButton.text,apply:this.presetButton.enabled?()=>this.presetButton.onClick():null,
      check:tr("Comparer la luminance et les sources dans l’histogramme. Vérifier les poids et le pied avant la création.",
               "Compare luminance and sources in the histogram. Check weights and the histogram foot before creating the image."),
      output:tr("Vérifier le résumé et cliquer sur « Créer la luminance » pour le rendu monochrome en pleine résolution.",
                "Check the summary and click Create luminance for a full-resolution monochrome image."),
      summary:loaded?tr("6 · Luminance","6 · Luminance")+"   |   "+mode+"   ·   "+(names.join(" + ")||"—")+"   ·   "+
         (P.separateFootTargets?tr("Pieds séparés","Separate feet"):P.alignHistogramFoot?tr("Pied commun","Common foot"):tr("Pied libre","No foot adjustment")):""
   });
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
      if(this.host.section==2||this.host.active)ctEnsureMono();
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
         refreshImageRow(this.rgbLists[c],this.rgbDimensions[c],view);
      }
      var sho=findView(P.ids[0]);
      refreshImageRow(this.shoColorList,this.shoDimensions,
         sho!=null&&sho.image.isColor&&P.ids.every(id=>id==sho.id)?sho:ctColorParent(0));
      var rgb=findView(P.rgbIds[0]);
      refreshImageRow(this.rgbLists[3],this.rgbDimensions[3],
         rgb!=null&&rgb.image.isColor&&P.rgbIds.every(id=>id==rgb.id)?rgb:ctColorParent(3));
   }
   finally { this.updating = previous; }
   this.updateSourceMetadata();
   if(P.operation==0){this.updateCombinationControls();this.updateFootControls();}
   if(P.operation==1){
      let s=P.continuum[2],green=!!findView(P.rgbIds[1]),blue=!!findView(P.rgbIds[2]);
      let key=P.ids.concat(P.rgbIds).join("/");
      if(this.ctInputsKey!==key){
         this.ctError=[];
         if(!this.ctExplicitRef&&(s.reference==3||this.ctAutoRef)&&!s.percent&&!s.needGB&&!this.ctReports[2]&&findView(P.ids[2])){
            this.ctAutoRef=green!=blue;s.reference=this.ctAutoRef?(green?1:2):3;s.w=null;
         }
         let available=[0,1,2].filter(i=>!!findView(P.ids[i]));
         if(available.length==1&&this.ctInputsKey!==undefined){
            let i=available[0],only=ctRequired([i]).all;
            if(only.every(j=>!!findView(ctPrimary(j)))&&only.some(j=>this.ctInputsKey.split("/")[j]!=ctPrimary(j))){
               P.continuum[i].selected=true;P.continuumView=i;
            }
         }
         this.ctInputsKey=key;
      }
   }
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
   if(P.operation==1)ctAssignMono(channel==3?3:channel+3,view,channel==3);
   else if(channel==3)P.rgbIds=[id,id,id];else P.rgbIds[channel]=id;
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
   if(P.operation==1)ctAssignMono(0,view,true);else P.ids=[id,id,id];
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
   var problem = sourceAssignmentProblem(id == "" ? null : view,index,P.ids,true);
   if ( problem ) throw new Error(problem);
   var changed=P.ids[index]!=id;
   if(P.operation==1)ctAssignMono(index,view,false);else P.ids[index]=id;
   this.refreshSourceLists();
   if ( changed ) this.invalidateSourcePreview();
   return changed;
}

clearSourceAssignments()
{
   if ( this.sourceIOBusy() ) return;
   P.ids = ["","",""];
   if ( P.operation==1 ){P.rgbIds=["","",""];P.ct.links=[];this.ctReports=[];this.ctManual=[];this.ctError=[];this.ctExplicitRef=false;}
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
   if(image.isColor&&P.operation==1&&supportedSourceImage(image)){
      var hint=window.mainView.id+" "+(window.filePath?File.extractName(window.filePath):"");
      var isSHO=/(^|[^a-z0-9])sho([^a-z0-9]|$)/i.test(hint),isRGB=/(^|[^a-z0-9])(rgb|rvb)([^a-z0-9]|$)/i.test(hint);
      if(isSHO!=isRGB&&!/(starless|_sxt|_sn2|_stars)/i.test(hint)){
         var group=isSHO?P.ids:P.rgbIds;
         if(group.every(id=>!findView(id))){
            if(isSHO)this.assignSHOView(window.mainView);else this.assignReferenceView(3,window.mainView);
            lines.push(label+" → "+(isSHO?P.ids:P.rgbIds).join(" / "));return 3;
         }
         return 0;
      }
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
                  var problem=sourceAssignmentProblem(view,targetIndex,P.ids,true);
                  if ( problem ) throw new Error(problem);
                  if(P.operation==1)ctAssignMono(targetIndex,view,false);else P.ids[targetIndex]=view.id;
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
      if(this.ctRight.visible)this.ctRight.evaluate();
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
      if(!findView(P.ids[s]))continue;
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
      if(!findView(P.ids[s]))continue;
      this.sourceFloorControls[s].evaluate();P.footTargets[s]=Math.round(clamp(this.sourceFloorControls[s].value,0,0.5)*10000)/10000;
   }
   this.updateFormula();
}

runBusy( callback )
{
   if(this.busy)return;
   var wasScheduled=this.timer.isRunning;
   this.timer.stop();this.previewPending=false; this.busy=true; this.enabled=false;this.blink.stop();
   var completed=false;
   try { callback();completed=true; }
   catch(e) { this.statusLabel.text=errText(e); showError(this,errText(e)); }
   finally
   {
      this.enabled=true;this.busy=false;
      if(P.operation==1)this.updateContinuumActions();
      else{this.mixGuide.inProgress=false;this.updateMixGuide();}
      if ( completed && wasScheduled && this.previewDirty && P.previewAuto ) this.schedulePreview();
   }
}

invalidatePreview()
{
   if(this.timer)this.timer.stop(); CACHE=null; this.lastMix=null;this.previewPending=false;
   this.previewDirty=true;
   this.continuumCache={};this.blink.clear();if(this.region)this.region.clear();this.continuumPSFCache={};this.continuumPrepared=false;this.lastContinuum=null;
   this.ctDone="";
   if(P.operation==1)ctRefreshGuide(this);else{this.mixGuide.edit();this.updateMixGuide();}
   if(this.previewBox)this.previewBox.setBitmap(null);if(this.ctSecond)this.ctSecond.setBitmap(null);
   if(this.histControl)this.histControl.setData([new Uint32Array(HIST_BINS)]);
   if(this.histControl)
   {
      this.histogramMinimum=0;this.histogramMaximum=1;this.histControl.setDomain(0,1);
      this.setHistogramViewport(P.histZoomIndex,P.histStart);
   }
   if(this.clipLabel)this.clipLabel.text=tr("Aucun aperçu à jour.","No current preview.");
   if(this.statusLabel)this.statusLabel.text=P.operation==0&&this.monoMixError?this.monoMixError:P.previewAuto ?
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
         else{
            self.mixGuide.choose();self.mixGuide.inProgress=4;self.updateMixGuide();
            buildPreviewCache(self,force!==false);
         }
         self.renderPreview();
      }
      catch ( e ) { self.clearPreviewResult();if(!P.operation)self.mixGuide.error=errText(e);throw e; }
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
   if(P.operation==1)ctRefreshGuide(this);else{this.mixGuide.edit();this.updateMixGuide();}
   if(this.busy){this.previewPending=true;return;}
   this.timer.stop();
   if(P.operation==0 && this.monoMixError)
   {
      this.clearPreviewResult();
      this.statusLabel.text=this.monoMixError;
      return;
   }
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
      ctDisplay(this,pair,preview);
      this.updateSelectedHistogram();
      if ( preview.match ) this.statusLabel.text+="\n"+continuumPSFLabel(pair,preview.match);
      this.previewDirty=false;
      this.previewPending=false;ctRefreshGuide(this);if(this.region)this.region.update();
      return;
   }
   if(CACHE==null)return;
   var start=Date.now(),key=luminanceDataKey(),mix=this.lastMix;
   if(mix==null||mix.cacheReference!==CACHE||mix.dataKey!==key)
   {
      mix=mixReduced(CACHE);mix.cacheReference=CACHE;mix.dataKey=key;
   }
   this.previewBox.setBitmap(previewBitmap(CACHE,mix));this.lastMix=mix;monoBlink(this,CACHE,mix);this.updateSelectedHistogram();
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
   this.previewPending=false;this.mixGuide.error="";this.updateMixGuide();if(this.region)this.region.update();
}

clearPreviewResult()
{
   this.previewDirty=true;
   this.previewBox.setBitmap(null);this.blink.clear();this.ctSecond.setBitmap(null);if(this.region)this.region.clear();this.lastMix=null;this.lastContinuum=null;
   if(P.operation==1)ctRefreshGuide(this);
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
      this.statusLabel.text=errText(e);if(!P.operation){this.mixGuide.error=errText(e);this.updateMixGuide();}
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
         if(!findView(P.ids[s]))continue;
         target[s]=clamp(values[s],0,P.combination==2?1:3);
         this.weightControls[s].setValue(target[s]*100);
      }
   }
   finally { this.updating=false; }
   this.mixGuide.choose();this.updateFormula(); this.schedulePreview();
}

updateFormula()
{
   if(P.operation!=0)return;
   var present=monoAvailability(), values=activeWeights(), presets=this.monoPresets;
   var index=presets.findIndex(row=>row.every((v,s)=>!present[s] || Math.abs(v-values[s])<1e-9));
   if(this.mixGuide.pending&&this.presetCombo.currentItem!=(index<0?presets.length:index))this.mixGuide.pending="";
   this.presetCombo.currentItem=index<0?presets.length:index;
   this.presetButton.enabled=index>=0;
   var previousError=this.monoMixError;
   this.monoMixError="";
   function parts(weights,term,join){
      return weights.map((w,i)=>w>0?term(w,SOURCE_NAMES[i]):"").filter(Boolean).join(join);
   }
   function shares(weights){
      return parts(weights,(w,name)=>name+format(" %.2f %%",100*w)," · ");
   }
   try
   {
      var text;
      if(P.combination==MULTISCALE)
      {
         var bands=fusionWeights(present), labels=fusionBandLabels();
         text=labels[0]+" · "+shares(bands.fine)+"\n"+labels[1]+" · "+shares(bands.broad);
      }
      else
      {
         var weights=weightsForCalculation(present);
         var term=(w,name)=>format("%.3f ",w)+name;
         if(P.combination==1)text="L = max("+parts(weights,term," ; ")+")";
         else if(P.combination==2)text="L = 1 − "+parts(weights,(w,n)=>"(1 − "+term(w,n)+")","");
         else if(P.combination==POWER_MEAN)text="L = ("+parts(weights,(w,n)=>term(w,n)+"^p"," + ")+")^(1/p)";
         else text=P.normalizeWeights?tr("Contributions · ","Shares · ")+shares(weights):"L = "+parts(weights,term," + ");
      }
      this.formulaLabel.text=text;
   }
   catch(e){this.formulaLabel.text=this.monoMixError=errText(e);}
   if(P.operation==0&&monoSizes(this))this.monoMixError=this.dimensionIssue;
   this.prepareButton.enabled=this.updatePreviewButton.enabled=this.applyButton.enabled=!this.monoMixError;
   this.updateMixGuide();
   if(previousError && this.statusLabel.text==previousError && !this.monoMixError)
      this.statusLabel.text=tr("Préparer ou actualiser l’aperçu.","Prepare or update the preview.");
}

updateCombinationControls()
{
   var wasUpdating=this.updating;this.updating=true;
   try
   {
      var screen=P.combination==2, limit=screen?100:300, values=activeWeights();
      var present=monoAvailability(), count=present.filter(Boolean).length;
      this.weightsGroup.title=tr("3 · Mixage ","3 · Mix ")+count+" → 1";
      if(P.operation==0 && P.histView>0 && P.histView<=3 && !present[[1,2,0][P.histView-1]])
         this.histViewCombo.currentItem=P.histView=0;
      this.combinationCombo.currentItem=P.combination;
      for(var s=0;s<3;++s)
      {
         var control=this.weightControls[s];
         control.setRange(0,limit);control.slider.setRange(0,limit*10);control.setValue(present[s]?values[s]*100:0);
         control.enabled=present[s];
         control.label.text=SOURCE_NAMES[s]+(present[s]?" (%) :":tr(" (abs.)"," (n/a)"));
         control.toolTip=!present[s]?tr("Couche absente. Son poids sera rétabli dès sa réattribution.","No layer assigned. Its weight will be restored on reassignment."):screen ? tr("Opacité de 0 à 100 %. Zéro exclut la source. Les pixels de la source doivent être dans [0,1].","Opacity from 0 to 100%. Zero excludes the source. Source pixels must be in [0,1].") :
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
      this.monoPresets=[];
      var labels=screen ? ["100 / 100 / 100", "50 / 100 / 50", "33.3 / 100 / 33.3", "0 / 100 / 100"] :
         [tr("Égal : 1 / 1 / 1","Equal: 1 / 1 / 1"),"Ha ×2 : 1 / 2 / 1","Ha ×3 : 1 / 3 / 1","HO : 0 / 1 / 1"];
      labels=labels.concat([tr("SII seule","SII only"),tr("Ha seule","Ha only"),tr("OIII seule","OIII only")]);
      activePresets().forEach((preset,i)=>{
         if(i==0 && count<2 || (i==1 || i==2) && (count<2 || !present[1]) ||
            i==3 && count!=3 || i>=4 && !present[i-4])return;
         var text=labels[i];
         if(count==2 && i<3)
            text=preset.map((v,j)=>present[j]?SOURCE_NAMES[j]+" "+(screen?format("%.1f %%",v*100):"×"+v):"").filter(Boolean).join(" + ");
         this.monoPresets.push(preset);
         this.presetCombo.addItem(text);
      });
      this.presetCombo.addItem(count?tr("Personnalisé","Custom"):tr("Aucune source","No sources"));
      this.presetCombo.enabled=count>0;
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
      var preview=this.lastContinuum;
      var histogram=preview?continuumHistogram(preview):null;
      ctHistogramHeading(this);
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
   this.histGroup.title=tr("5 · Histogramme — ","5 · Histogram — ")+labels[P.histView]+tr(" (avant STF)"," (before STF)");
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
   var present=monoAvailability();
   this.copyFootButton.enabled=P.separateFootTargets && present.some(Boolean);
   for(var s=0;s<3;++s)this.sourceFloorControls[s].enabled=P.separateFootTargets && present[s];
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
            ctReports:dialog.ctReports,ctManual:dialog.ctManual,ctError:dialog.ctError,ctExplicitRef:dialog.ctExplicitRef,continuumMeasurementIds:dialog.continuumMeasurementIds,
            lastContinuum:dialog.lastContinuum,continuumDisplay:dialog.continuumDisplay.currentItem,
            lastMix:dialog.lastMix,bitmap:dialog.previewBox.bitmap,previewDirty:dialog.previewDirty,
            fit:dialog.previewBox.fit,zoom:dialog.previewBox.zoom,x:dialog.previewBox.horizontalScrollPosition,y:dialog.previewBox.verticalScrollPosition};
}
function restoreMono(dialog,state) {
         if(state!=null)
         {
            dialog.sourceReportLines=state.sourceReportLines||[];dialog.sourceReportSummary=state.sourceReportSummary||"";
            dialog.sourceDetailsButton.enabled=dialog.sourceReportLines.length>0;
            dialog.ctReports=state.ctReports||[];dialog.ctManual=state.ctManual||[];dialog.ctError=state.ctError||[];dialog.ctExplicitRef=state.ctExplicitRef;dialog.continuumMeasurementIds=state.continuumMeasurementIds;

            if(state.preset>=0 && state.preset<=dialog.monoPresets.length){
               dialog.presetCombo.currentItem=state.preset;
               dialog.presetButton.enabled=!!dialog.monoPresets[state.preset];
            }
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
               if(P.operation==0&&state.lastMix&&state.lastMix.cacheReference)monoBlink(dialog,state.lastMix.cacheReference,state.lastMix);
               dialog.updateSelectedHistogram();
               dialog.statusLabel.text=!P.previewAuto&&state.previewDirty ? dialog.manualPreviewMessage() :
                  tr("Aperçu prêt.","Preview ready.");
               dialog.previewBox.fit=state.fit;dialog.previewBox.zoom=state.zoom;
               if(state.fit)dialog.previewBox.zoomFit(); else dialog.previewBox.updateRange();
               dialog.previewBox.horizontalScrollPosition=state.x; dialog.previewBox.verticalScrollPosition=state.y;
            }
            if(P.operation==0)dialog.updateMixGuide();
            if(P.operation==1){dialog.updateContinuumActions();if(dialog.continuumPrepared&&!dialog.previewDirty)dialog.renderPreview();}
            if ( dialog.previewDirty && P.previewAuto && dialog.previewPrepared() ) dialog.schedulePreview();
         }

}
return {load:loadSettings, save:saveSettings, state:function(){return P;}, key:INSTANCE_KEY,
         clear:function(){CACHE=null;}, panel:function(host){return new LuminanceDialog(host);},
         openProjectImage:sourceWindowsForPath,
         extractForProject:(v,i)=>{
            let saved=P.ct.extracted,created=[];
            try{
               P.ct.extracted=[];
               let child=findView(ctMonoId(v,i,created));
               created.forEach(w=>{w.show();w.zoomToFit();});
               return child;
            }finally{P.ct.extracted=saved;}
         },
         capture:captureMono,restore:restoreMono,render:fullRender,estimate:estimateContinuum,layers:renderContinuumLayers,
         nb:{panel:host=>new NBPanel(host),load:nbLoad,save:nbSave,state:()=>nbP,
            export:()=>Parameters.set(nbKey,JSON.stringify(nbP))},
         osc:{panel:host=>new OscPanel(host),load:oscLoad,save:oscSave,state:()=>oscP,
            export:()=>Parameters.set(oscKey,JSON.stringify(oscP))}};
})();

function suiteExport(section) {
   Parameters.set(suiteSectionKey,String(section));
   suiteMono.osc.export();suiteMono.nb.export();
   for(var m of [suiteRGB,suiteMono]) Parameters.set(m.key,JSON.stringify(m.state()));
}
function suiteInitialSection() {
   var instance=Parameters.isGlobalTarget||Parameters.isViewTarget;
   var saved=instance&&Parameters.has(suiteSectionKey)?Parameters.getString(suiteSectionKey):
      instance&&Parameters.has(suiteRGB.key)?"0":
      instance&&Parameters.has(suiteMono.key)?String(1+suiteMono.state().operation):
      suiteRead("section");
   return saved==="4"?4:saved==="3"?3:saved==="1"?1:saved==="2"?2:0;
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
   this.nb=suiteMono.nb.panel(this);
   let tr=(fr,en)=>suiteRGB.state().language=="en"?en:fr;
   suiteBindResets(this,tr);
   suiteRegion(this.rgb,[this.rgb.previewBox],tr);
   suiteRegion(this.mono,[this.mono.previewBox,this.mono.ctSecond],tr);
   suiteRegion(this.osc,this.osc.boxes,tr);
   suiteRegion(this.nb,[this.nb.previewBox],tr);
   suiteExplain(this,tr);
   this.active=section==4?this.nb:section==3?this.osc:section==0?this.rgb:this.mono;
   this.sizer=new VerticalSizer;
   this.sizer.margin=this.sizer.spacing=0;
   this.sizer.add(this.rgb,100);
   this.sizer.add(this.mono,100);
   this.rgb.visible=section==0;
   this.sizer.add(this.osc,100);
   this.mono.visible=section==1||section==2;
   this.osc.visible=section==3;
   this.sizer.add(this.nb,100);this.nb.visible=section==4;
   this.setScaledMinSize(1320,900);
   for(let panel of [this.rgb,this.mono,this.osc,this.nb]){
      if(panel.nextButton)panel.nextButton.setScaledMaxWidth(270);
      if(panel.mixGuide)panel.mixGuide.button.setScaledMaxWidth(270);
   }
   this.ensureLayoutUpdated();
   this.adjustToContents();
   this.resize(this.logicalPixelsToPhysical(1320),this.logicalPixelsToPhysical(984));
   if(restore) {
      this.resize(restore.width,restore.height);
      if(section==0)this.rgb.restoreInterfaceState(restore.state);
      else if(section==3){
         this.osc.items=restore.state;
         if(this.osc.items.some(Boolean)){this.osc.display();this.osc.status.text=suiteMono.state().language=="en"?"Comparison ready.":"Comparaison prête.";}
      } else if(section!=4)suiteMono.restore(this.mono,restore.state);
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
   if(this.switching||index==this.section||index<0||index>4||this.active.updating||this.active.sourceIOBusy())return;
   this.switching=true;
   try {
      this.active.blink.stop();
      if(this.active.region.drag)this.active.region.cancel();
      this.commitActive();
      var side=index==4?3:index==3?2:index==0?0:1, next=[this.rgb,this.mono,this.osc,this.nb][side];
      if(!this.visited[side]){if(side<2)suiteSeed(!side);this.visited[side]=true;}
      if(side==1 && suiteMono.state().operation!=index-1) {
         suiteMono.state().operation=index-1;
         this.mono.invalidatePreview();
         if(index==2)this.mono.refreshSourceLists();
         this.mono.updateOperation();
      }
      if(next!==this.active) {
         next.refreshSourceLists();

         this.active.visible=false;
         next.visible=true;
         this.active=next;
      }
      next.sectionTabs.selectTab(index);
      this.section=index;
      if(next.previewDirty && (side==3?suiteMono.nb.state().delay>=0:(side?suiteMono:suiteRGB).state().previewAuto))next.schedulePreview();
   } finally { this.switching=false; }
}
releasePanels() {
   for(let panel of [this.rgb,this.mono,this.osc,this.nb]){if(panel.region)panel.region.clear();panel.blink.dispose();panel.initialRGB=null;}
   this.nb.dispose();
   this.osc.oxygenCache={};this.osc.redraw.stop();this.osc.redraw.onTimeout=null;this.osc.sectionTabs.onPageSelected=null;this.osc.items=[];this.osc.boxes.forEach(b=>b.setBitmap(null));
   for(var pane of [this.rgb,this.mono]){
      pane.timer.stop();pane.timer.onTimeout=null;
      pane.previewBox.setBitmap(null);if(pane.ctSecond)pane.ctSecond.setBitmap(null);pane.lastMix=null;
      pane.sectionTabs.onPageSelected=null;
   }
   this.mono.continuumCache={};this.mono.continuumPSFCache={};this.mono.lastContinuum=null;
}
};
function suiteMain() {
   suiteRGB.load();suiteMono.load();suiteMono.osc.load();suiteMono.nb.load();
   var projectOptions=null;
   var section=suiteInitialSection(),visited=[section==0,section==1||section==2,section==3,section==4],restore=null;
   var lang=(section==0?suiteRGB:suiteMono).state().language;
   try {
      for(;;) {
         suiteRGB.state().language=suiteMono.state().language=lang;
         if(section==1||section==2)suiteMono.state().operation=section-1;
         var host=new SuiteWindow(section,visited,restore);
         if(projectOptions){
            host.resize(projectOptions.width,projectOptions.height);
            suiteProjectInterface(host,projectOptions.data);projectOptions=null;
         }
         restore=null;
         try {
            host.execute();
            host.commitActive();
            section=host.section;
            if(host.projectPending){
               let project=host.projectPending;
               projectOptions={width:host.width,height:host.height,data:project};
               suiteProjectApply(project);section=project.section;visited=[true,true,true,true];
               continue;
            }
            if(!host.active.relaunch)break;
            lang=(section==0?suiteRGB:suiteMono).state().language;
            restore={width:host.width,height:host.height,state:section==4?null:section==3?host.osc.items:section==0?host.rgb.relaunchState:suiteMono.capture(host.mono)};
            (section==0?suiteMono:suiteRGB).clear();
         } finally { host.releasePanels(); }
      }
      if(visited[0])suiteRGB.save();
      if(visited[1]||visited[2]||visited[3])suiteMono.save();
      if(visited[2])suiteMono.osc.save();
      if(visited[3])suiteMono.nb.save();
      Settings.write(suiteRoot+"section",DataType.String,String(section));
   } finally {suiteRGB.clear();suiteMono.clear();}
}
if(typeof SHORGB_SUITE_NO_MAIN=="undefined"||!SHORGB_SUITE_NO_MAIN)suiteMain();
