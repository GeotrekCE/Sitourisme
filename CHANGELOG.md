## [3.0.0]
- Interface Angular 22 servie par Express et installée via npm. Retrait de Bower et AngularJS.
- Node.js 26 LTS, Express 5, Mongoose 9 et MongoDB 9.0. Mise à jour des clients Geotrek et Apidae.
- Script de sauvegarde MongoDB pour Docker et guide de migration par version.

## [2.7.0]
- Suppression dans APIDAE si suppression dans Geotrek [#54] (https://github.com/GeotrekCE/Sitourisme/issues/54)
- Déplacer les étiquettes dans Prestation > Complément accueil (#128 bis) [#128] (https://github.com/GeotrekCE/Sitourisme/issues/128)

## [2.6.4]
- Configuration Mont d'Ardèche
- Arrêt synchronisation du Var
- Activité Alpinisme en pause de synchronisation

## [2.6.3]
- Geotrek > Erreur 401 en écriture 

## [2.6.2]
- Geotrek Tarn > Faire remonter les PDF présents dans les fichiers liés [#98] (https://github.com/GeotrekCE/Sitourisme/issues/98)
- Quick Fix Apidae logging

## [2.6.1]
- Ajout entête curl sur récupération des visuels, erreur 403 sur le Var
- Fix process de détection des fiches en synchronisation courante

## [2.6.0]
- Configuration - Ajout de la synchronisation des structures de Serre Chevalier et Terres de Gap
- Amélioration du mapping des pratiques des itinéraires de rando [#144](https://github.com/GeotrekCE/Sitourisme/issues/144)
- Synchroniser les infos sur l'accessibilité handicap des treks sur Apidae [#120](https://github.com/GeotrekCE/Sitourisme/issues/120)
- Faire remonter les traductions des réseaux de randonnée (balisage) [#119](https://github.com/GeotrekCE/Sitourisme/issues/119)
- Renseignement du champs Apidae "Animaux acceptés" : Oui / Non selon le mapping optionnel configuré par instance basé sur les étiquettes Geotrek. (PNE & Guadeloupe) [#126](https://github.com/GeotrekCE/Sitourisme/issues/126)
- "Recommandation" & "Matériel" (Itinéraires Geotrek) synchronisés vers "Prestations > ComplémentAccueil" (Apidae) [#128](https://github.com/GeotrekCE/Sitourisme/issues/128)
- Suppression des fiches APIDAE supprimées dans Geotrek [#54](https://github.com/GeotrekCE/Sitourisme/issues/54)
- Erreur de synchronisation sur une fiche avec même identifiant dans 2 structures différentes [#132](https://github.com/GeotrekCE/Sitourisme/issues/132)
- Fix problème images

## [2.5.2]
- Import randos / Intégrer les lieux de renseignement dans les contacts [#52](https://github.com/GeotrekCE/Sitourisme/issues/52)
- Erreur de synchronisation sur une fiche avec même identifiant dans 2 structures différentes [#132](https://github.com/GeotrekCE/Sitourisme/issues/132)

## [2.5.1]
- Import différentiel [#53] (https://github.com/GeotrekCE/Sitourisme/issues/53)
- Config Trek Ht Loire Ajout itinéraire Gravel

## [2.5.0]
- Import différentiel [#53] (https://github.com/GeotrekCE/Sitourisme/issues/53)
- Apidae Cooking > Entité de gestion et propriétaires [#130](https://github.com/GeotrekCE/Sitourisme/issues/130)
- Import randos / Intégrer les lieux de renseignement dans les contacts [#52](https://github.com/GeotrekCE/Sitourisme/issues/52)
- Champs dureeJournaliere deprecie [#123](https://github.com/GeotrekCE/Sitourisme/issues/123)
- Erreur sur l'entité de gestion [#131](https://github.com/GeotrekCE/Sitourisme/issues/131)

## [2.4.1]
- Listes numérotées dans le champs "Description" non prises en compte [#93](https://github.com/GeotrekCE/Sitourisme/issues/93)
- Ne plus faire appel au service wsrv.nl pour retailler les photos [#118](https://github.com/GeotrekCE/Sitourisme/issues/118)
- Randos / Difficultés - Ne pas doublonner l'info ? [#115](https://github.com/GeotrekCE/Sitourisme/issues/115)
- Indication tarif : mettre "Accès libre" plutôt que "Gratuit" [#113](https://github.com/GeotrekCE/Sitourisme/issues/113)
- Evol Apidae : ne plus utiliser prestations.labelsTourismeHandicap [#125](https://github.com/GeotrekCE/Sitourisme/issues/125)
- Amélioration de la configuration entre env de production / cooking [#116](https://github.com/GeotrekCE/Sitourisme/issues/116)
- Synchroniser les latitudes et longitudes sur Apidae Cooking [#121](https://github.com/GeotrekCE/Sitourisme/issues/121)
- Fix conf, Gpx, geoloc, console

## [2.4.0](https://github.com/GeotrekCE/Sitourisme/releases/tag/2.4.0) - December 2025
- EVO 5.4 - Uploader les GPX sur Apidae [#49](https://github.com/GeotrekCE/Sitourisme/issues/49)
- EVO 5.2 - Ajouter des critères internes à Apidae [#57](https://github.com/GeotrekCE/Sitourisme/issues/57)
- EVO 3.4 - Mapping des lieux > Changement d'ID [#](https://github.com/GeotrekCE/Sitourisme/commit/c7f1e555138e572fc788717b716b79349626d3e4)
- EVO 3.3 - Déplacer les Recommandations et ajouter le texte des étiquettes [#50](https://github.com/GeotrekCE/Sitourisme/issues/50)
- EVO 3.2 - Revoir le mapping des champs ambiances et descriptif [#43](https://github.com/GeotrekCE/Sitourisme/issues/43)
- EVO 3.1.1 - Updating Config for Monts d'Ardeche [#](https://github.com/GeotrekCE/Sitourisme/commit/9eaeb96b40e3a6429138021e42e649336ef9b33b)
- EVO 2.1 - Geotrek Events - Apidae Fix expiration [#](https://github.com/GeotrekCE/Sitourisme/commit/4487eac1c358ed573a76e47d136ec5fd6c1017db)
- EVO - Import randos / Mieux gérer les niveaux de difficulté [#22](https://github.com/GeotrekCE/Sitourisme/issues/22)
- EVO - Supporter les images en PNG / WEBP [#41](https://github.com/GeotrekCE/Sitourisme/issues/41)
- EVO - Import randos / Amélioration du mapping indications Localisation [#67](https://github.com/GeotrekCE/Sitourisme/issues/67), [#](https://github.com/GeotrekCE/Sitourisme/commit/974d89a992e5e7f70e41a955ae4719727bfc2fe4)
- EVO - Take care of new geotrek admin API to handle city codes [@submarcos](https://github.com/GeotrekCE/Sitourisme/commits?author=submarcos)
- Conf - Guadeloupe [#](https://github.com/websenso-team/Sitourisme/commit/b26d595fe68fd67a8ccbefb7e6d50000976469d8)
- Conf - Var [#](https://github.com/GeotrekCE/Sitourisme/commit/3caa78e1f0b8ac8b7090872a5b5181e03920569b), [#](https://github.com/GeotrekCE/Sitourisme/commit/a4311536bb7b7ec3ddf3b3f0f786a05421b6c732), [#](https://github.com/GeotrekCE/Sitourisme/commit/01631c0765e938393d5fbe8dbe68e8d2c2bbeaf7)
- Conf - Gravel Bike Activity added to configSitraRef [#](https://github.com/GeotrekCE/Sitourisme/commit/392cb8dcca60814d9ea8d40eb1faaecd0e76896a)
- Conf - Update configImport_GEOTREK.js [@raphaeldoisy](https://github.com/GeotrekCE/Sitourisme/commits?author=raphaeldoisy), [@CedricGilbert1979](https://github.com/GeotrekCE/Sitourisme/commits?author=CedricGilbert1979) [#](https://github.com/GeotrekCE/Sitourisme/commit/8a5b6a5fe7dd4fe70997cd616fc895005f63f39b), [#](https://github.com/GeotrekCE/Sitourisme/commit/703f60a0915d916df9cf819bc2b9ee5dab68005b), [#](https://github.com/GeotrekCE/Sitourisme/commit/600d06af2ff392b76eeeaff3af1d7104fb4d4caa), [#](https://github.com/GeotrekCE/Sitourisme/commit/89f09402f7f8a40ae0e91a9db7673ca83aa8e7df)
- Fix - Var > MEP Fix API timeout
- Adding Mapping Events informations about District, Place and Geotrek Cities
- Improve Geotrek events mapping and import 

## [2.3.1](https://github.com/GeotrekCE/Sitourisme/releases/tag/2.3.1) - June 2025
- EVO 0.1 - Upgrades to Mongoose 7.8.7, Connect-Mongo 4.6, Express Session 1.18.1, support NodeJS 18.2

## [2.3.0](https://github.com/GeotrekCE/Sitourisme/releases/tag/2.3.0) - May 2025
- EVO 3.5 - Events - Entite de gestion et d'information [#](https://github.com/GeotrekCE/Sitourisme/commit/62d5af588d4f526db812d1c99a48236422add1a2)
- EVO 3.4 - Mapping des lieux d'évènements sur Apidae [#](https://github.com/GeotrekCE/Sitourisme/commit/61d568face4b93e715f64cf97ae8d033696c01bb), [#](https://github.com/GeotrekCE/Sitourisme/commit/5a99a3e98097c2d2770d999cb466ca19199c0e43)
- EVO 3.2 - Revoir le mapping des champs ambiances et descriptif [#](https://github.com/GeotrekCE/Sitourisme/commit/eb1ea386b5b8a5e302387b6ce1daeb444c9002de), [#](https://github.com/GeotrekCE/Sitourisme/commit/7b0c4d9253c8e7c02955068f746933bd31ae0de6)
- EVO 3.1.1 - Monts d'Ardeche - Instance Trek filtering on Geotrek import [#](https://github.com/GeotrekCE/Sitourisme/commit/717d21367e160f4675e41572fe47e8f32777d456), [#56](https://github.com/GeotrekCE/Sitourisme/issues/56)
- EVO 2.1 - Geotrek:Touristicevent objects [#](https://github.com/GeotrekCE/Sitourisme/commit/06f7d6cb69c903ff46819caa0af195de8b0949cb), [#](https://github.com/GeotrekCE/Sitourisme/commit/02321068d4fff7e8e8730de32e076da465cbf4c9), [#](https://github.com/GeotrekCE/Sitourisme/commit/f4f9fe97e7c86afbad8ad1906c2192f3e88e7b26), [#](https://github.com/GeotrekCE/Sitourisme/commit/7ca472b07705b8f5f8fb1b2bbc12b1c38cb4a3ea), [#](https://github.com/GeotrekCE/Sitourisme/commit/3c4c9f27a45a76e282d91de25c8c20225742dc32), [#](https://github.com/GeotrekCE/Sitourisme/commit/1767dfdbd3bc88f80ce6ad785f84cdb00c6e91fd), [#](https://github.com/GeotrekCE/Sitourisme/commit/5665dc1b2ff7f65efdbc1b03274f8f59fb81f1f4), [#](https://github.com/GeotrekCE/Sitourisme/commit/57675290de9226872afbe55afab78565ca1037c8), [#](https://github.com/GeotrekCE/Sitourisme/commit/f869140a8486b7e83c76f3ffca494cbbb46d1b58), [#](https://github.com/GeotrekCE/Sitourisme/commit/f19554538357517edd4bf137e142d79f958833d5), [#](https://github.com/GeotrekCE/Sitourisme/commit/45fbd2a0da6d41b17d54821da3e3690903341db5), [#](https://github.com/GeotrekCE/Sitourisme/commit/5be130b3a5210263c89b8fec496c630987e16966), [#](https://github.com/GeotrekCE/Sitourisme/commit/f32fe1edf94e05868beaa6cc8024d343e846a7d0), [#](https://github.com/GeotrekCE/Sitourisme/commit/937717836070a8871a4a65d8d2878bf8412a06c3), [#](https://github.com/GeotrekCE/Sitourisme/commit/d254288456417db7300c7489d2afc953d5c09da1), [#](https://github.com/GeotrekCE/Sitourisme/commit/c3e03979b9e1cf31b2d310f79fc4e55a3f2ce8b8), [#](https://github.com/GeotrekCE/Sitourisme/commit/8e1abcdbc3f5ef266aa7b41696ddf2f9c9f95610), [#](https://github.com/GeotrekCE/Sitourisme/commit/3707a68afc746bd1c4c4d3c54e221babab7ac8a5), [#](https://github.com/GeotrekCE/Sitourisme/commit/3707a68afc746bd1c4c4d3c54e221babab7ac8a5), [#](https://github.com/GeotrekCE/Sitourisme/commit/faa61ae27bb5f43660da535788e1b4e7c955107e), [#](https://github.com/GeotrekCE/Sitourisme/commit/02dcd9a677d55d458e7a6b8d165cd85428afec7c), [#](https://github.com/GeotrekCE/Sitourisme/commit/93ac368d4742abb0cb86e7095a052679b1dc7b88)
- EVO 0.1 - Upgrades to Mongoose 7.8.7, Connect-Mongo 4.6, Express Session 1.18.1, support NodeJS 18.2 [#](https://github.com/GeotrekCE/Sitourisme/commit/628b1dc47f9bbdb4b60c3d13302ce9c23371d319), [#](https://github.com/GeotrekCE/Sitourisme/commit/fc489ba035fe4ece7eeb91022590a017091d82ea), [#](https://github.com/GeotrekCE/Sitourisme/commit/8e88c86a2019da343eb8294293818ea9aacb7920), [#](https://github.com/GeotrekCE/Sitourisme/commit/0b9c03fd66b7245edd8d3edf20882db937881f7f), [#](https://github.com/GeotrekCE/Sitourisme/commit/2e190008d1a92420325a2cfcd9cf16242a1b76cb), [#](https://github.com/GeotrekCE/Sitourisme/commit/163897cefcc0c4cbedd21e2d0c231f91c2318940)
- EVO - Moved activity & itineraireType config fields to the structure level [#](https://github.com/GeotrekCE/Sitourisme/commit/f8486b45fc860fa696885d42582ba25aa3bcda12)
- Conf - Add PNR Sainte-Baume trek import [#](https://github.com/GeotrekCE/Sitourisme/commit/386276c2a9e18733da4e21616b0b08cac77555d0), [#](https://github.com/GeotrekCE/Sitourisme/commit/04cf2c82fe02a235b1415864697735ec4b8a9003)
- Conf - Import_GEOTREK - Fix PNE Geotrek-rando new URL [#](https://github.com/GeotrekCE/Sitourisme/commit/b28436ef0a43697a86a8d6771c8d8931c0e3e1b5), [#](https://github.com/GeotrekCE/Sitourisme/commit/55cd74707e644a42cc526f837d2beca6be96e0d2)
- Conf - OT Hautes Vallées arrêt [#](https://github.com/GeotrekCE/Sitourisme/commit/bd4b168ce95059818aa13bb0a08025246eb3ad3f), [#](https://github.com/GeotrekCE/Sitourisme/commit/2df94b230acde3e23c3da73eb92730054c288949)
- Conf - PNPC [#66](https://github.com/GeotrekCE/Sitourisme/pull/66)
- Conf - Events Type mapping - Reference nd instance 0 config [#](https://github.com/GeotrekCE/Sitourisme/commit/9002d1866ad91f4c201e40fc0c44beaca624c292)
- Conf - Tarn structures configuration [#](https://github.com/GeotrekCE/Sitourisme/commit/f56bc0f16078880050e82cf5944c281f1c793543), [#](https://github.com/GeotrekCE/Sitourisme/commit/a8408107434566a6896953e22bd561a09e2e511f)
- Conf - MaJ mapping activity Haute-Loire [#](https://github.com/GeotrekCE/Sitourisme/commit/1c548fcfdf24a8d211fe0f5686be0d3e00e55fd7)
- Conf - Tmp - Deactivate Geotrek ambiance field to the Apidae themed description [#](https://github.com/GeotrekCE/Sitourisme/commit/466027677e1133c17927ca4a774928bbcbab50c6)
- Fix - title on header [#](https://github.com/GeotrekCE/Sitourisme/commit/6eb79c036279eb06bf07604094e6cae4b8fbb5cf)
- Fix - Removing field localisation.perimetreGeographique from Apidae Export [#](https://github.com/GeotrekCE/Sitourisme/commit/5ee282b83d8b5c2102b3e739bea26829b9d1a6c9)
- Fix - Fix sync failure on API with getaddrinfo ENOTFOUND api.apidae-tourisme.com [#](https://github.com/GeotrekCE/Sitourisme/commit/71663b7e1dc316bf683d3b2dba7643d076e79733), [#](https://github.com/GeotrekCE/Sitourisme/commit/99b90516062f54c376c9970d015c70382ca65673)
- Fix - __getImageSize function [#](https://github.com/GeotrekCE/Sitourisme/commit/153d27401a089dde49f54723e5c5812ce566bfd8)
- Fix - Ajout la Geolocalisation sur les fiches Apidaé [#](https://github.com/GeotrekCE/Sitourisme/commit/99ced1f02824c79b17e7f129b282c8bc25666e70)
- Doc - Add ArchitecturePasserelle-Geotrek-Apidae.pdf [@CedricGilbert1979](https://github.com/websenso-team/Sitourisme/commits?author=CedricGilbert1979), [#](https://github.com/GeotrekCE/Sitourisme/commit/c5deba1e29ea82f9cf2e01eb65742020c5282b80)
- Doc - Enrichissement historique et deploiement mutualise [@raphaeldoisy](https://github.com/GeotrekCE/Sitourisme/commits?author=raphaeldoisy)
- Doc - Update README.md [#](https://github.com/GeotrekCE/Sitourisme/commit/6e708c946488a4a49a3c95b221e2c7464029f962), [#](https://github.com/GeotrekCE/Sitourisme/commit/b67e5aa0d98dd10fcace22827982b8423510c774)
- Doc - Fix MAPPING.md [#](https://github.com/GeotrekCE/Sitourisme/commit/b4b12feb6be88669a93c7f2e2f6c38efa8c7cd37), [#](https://github.com/GeotrekCE/Sitourisme/commit/5c779189ba89a8ed12e8f79c134e11db2a9cf3c6), [#](https://github.com/GeotrekCE/Sitourisme/commit/d1b6a6cfe1944457ba89cbd97583b990b341edc1)

## 2.2 - August 2024
- Apidae: Continuous writing in case of error
- Apidae: Synchronization of perimetreGeographique field stopped, due to technical limitations of Apidae members
- Various logs added to track synchronization errors
- Optimization of images import
- Support for line breaks in Apidae records
- Addition of Haute-Loire

## [2.1](https://github.com/GeotrekCE/Sitourisme/releases/tag/2.1.0)
- Fix picture'author recording to author record in place of description
- Library classes refactoring
- Server controller refactoring
- Models classes, entity model, entity factory & generic import refactoring
- Removing old unused method
- Product & Event Schema updated

## [1.1](https://github.com/GeotrekCE/Sitourisme/releases/tag/1.1.0) & [1.2](https://github.com/GeotrekCE/Sitourisme/releases/tag/1.2.0)
- EVO Write on Apidae Multimember project
- EVO New Geotrek configuration file with Axios renew connection
- EVO New Geotrek configuration file to customize activities depending of Geotrek instance
- EVO Config/Apidae - Json Activity from Apidae
- EVO FO removing auto inscription and unused views
- EVO FO listing products - Adding status / ID Geotrek - Apidae / Errors
- Class ImportGenericGeotrekApi refactored with deprecated Util.inherits removed by ES6 extends Geotrek import class
- Depcheck install & clean dependencies modules from npm project (async, elasticsearch, json2csv, mongodb, q, slug, xml2json)
- Tests Lint Done
- Removing unused routes & methods from controller / models
- Removing old Geotrek import 
- Removing old RegionDo import
- Removing unused ElasticSearch on Api Geotrek import
- Removing Ecosystem / PM2 old hosting configuration

## [1.0](https://github.com/GeotrekCE/Sitourisme/releases/tag/1.0.0)
- FO Angular 1.4.14 managed by Bower
- MongoDB 4.4.6
- ElasticSearch
- Geotrek / Geotrek API / RegioDo
