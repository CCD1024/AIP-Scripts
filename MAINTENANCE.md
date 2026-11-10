# Maintenir AIP-Scripts

- Dépôt GitHub : https://github.com/CCD1024/AIP-Scripts
- Dépôt de mises à jour : https://ccd1024.github.io/AIP-Scripts/
- Publication GitHub Pages : branche `main`, dossier `/docs`.

## Ajouter ou mettre à jour un script

1. Placer son code dans `src/`, avec un numéro de version explicite.
2. Construire une nouvelle archive ZIP sous `docs/packages/`. Son contenu doit reproduire les chemins d'installation PixInsight, par exemple `src/scripts/SHORGB-AIP/SHORGB-AIP.js`.
3. Ajouter ou mettre à jour l'entrée correspondante dans `docs/updates.xri`, avec le nom de l'archive, son empreinte SHA-1, la date de publication, la description et les versions PixInsight ciblées.
4. Mettre à jour le README et le CHANGELOG.
5. Vérifier l'archive, les chemins déployés et l'installation avant de diffuser la mise à jour.

Le code seul est déployé dans src/scripts. Les icônes SVG sont déployées dans rsc/icons/script/<identifiant>/ avec #feature-icon @script_icons_dir/AIP.svg ; les notices et mentions tierces dans doc/scripts/<nom-du-script>/. Le texte MIT de Badassium238 1.2.3 doit rester intégré aux deux fichiers JavaScript et à toutes les archives.

Les utilisateurs conservent la même adresse pour tous les scripts du dépôt. Les numéros de version et les archives sont propres à chaque script. Ne pas modifier une archive déjà publiée sous le même nom.

## Signatures

Les scripts et le catalogue sont signés avec l’identité CPD CCD1024. Pour signer une prochaine publication : utiliser une identité de développeur certifiée PixInsight, signer le script, ajouter sa signature `.xsgn` dans une nouvelle archive versionnée, remplacer l’entrée précédente du script dans `updates.xri` avec la nouvelle empreinte (une seule entrée active par script), puis signer le manifeste en dernier. Ne jamais publier les clés privées de signature.

## Versions ciblées

Le manifeste initial couvre PixInsight 1.9.4 à 1.9.6. Les dernières vérifications du script ont été faites avec PixInsight 1.9.6 sous macOS. La déclaration multiplateforme ne constitue pas un compte rendu de test sous Windows et Linux.

Les variantes manuelles dont la directive d’icône diffère doivent être signées séparément. Ne jamais modifier les fichiers JavaScript après signature. Les archives publiées sont immuables : employer un nouveau nom pour chaque nouvelle archive.
