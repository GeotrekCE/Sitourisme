const { exit } = require('process');

const path = require('path'),
    log = require(path.resolve('./library/data/log.js')),
    axios = require('axios'),
    striptags = require('striptags'),
    he = require('he'),
    _ = require('lodash'),
    Import = require(path.resolve('./library/import/geotrek.js')),
    config = require(path.resolve('./config/config.js')),
    configImportGEOTREK = require(path.resolve('./config/configImport_GEOTREK.js')),
    exportApidae = require(path.resolve('./library/modules/server/models/export.model.js'))

class ImportGeotrekApi extends Import
{
  constructor(options)
  {
    super(options);
    if (config.debug && config.debug.logs)
      console.log('ImportGeotrekApi constructor')

    this.importType = options.importType
      ? options.importType.toUpperCase()
      : null
    this.user = options.user ? options.user : null
    this.lang = options.lang ? options.lang : 'fr'
    this.importInstance = options.importInstance ? parseInt(options.importInstance, 10) : 0
    this.importApi = options.importApi

    this.Model = options.Model
    this.moduleName = options.moduleName
    this.EntityServer = options.EntityServer
    this.cgt = options.cgt

    this.labels = {}
    this.difficulties = {}
    this.trekAccessibilities = {}
    this.trekAccessibilityLevels = {}
    
    this.importModule = require(path.resolve('./modules/' + options.moduleName + '/server/models/import.model.js'))
  }
  
  import(data, next)
  {
    if (config.debug && config.debug.logs)
      console.log('ImportGeotrekApi.import', this.importInstance)

    const me = this

    Object.keys(configImportGEOTREK.geotrekInstance).forEach(function (
      instance
    ) {
      if (instance == me.importInstance) {
        console.log(
          'Instance = ',
          instance,
          ' - GeoAdmin URL = ',
          configImportGEOTREK.geotrekInstance[instance].geotrekUrl
        )

        if (me.importApi == 'trek') {
          me.getLabels(
            configImportGEOTREK.geotrekInstance[instance].geotrekUrl,
            instance
          )
          .catch((err) => {
            console.error('>>> LABELS ERR = ', err, 'For instance = ', instance)
            return false
          })

          me.getDifficulty(
            configImportGEOTREK.geotrekInstance[instance].geotrekUrl,
            instance
          )
          .catch((err) => {
            console.error('>>> DIFFICULTY ERR = ', err, 'For instance = ', instance)
            return false
          })

          me.getTrekAccessibility(
            configImportGEOTREK.geotrekInstance[instance].geotrekUrl,
            instance
          )
          .catch((err) => {
            console.error('>>> TREK ACCESSIBILITY ERR = ', err, 'For instance = ', instance)
            return false
          })

          me.getTrekAccessibilityLevel(
            configImportGEOTREK.geotrekInstance[instance].geotrekUrl,
            instance
          )
          .catch((err) => {
            console.error('>>> TREK ACCESSIBILITY LEVEL ERR = ', err, 'For instance = ', instance)
            return false
          })
        }
        if (config.debug && config.debug.logsFile) log.writeLog('before executeQuery from import')

        me.executeQuery(
          1,
          configImportGEOTREK.geotrekInstance[instance].geotrekUrl,
          instance
        ).catch((err) => {
          console.error('Objet introuvable pour l’instance', instance, err)
          return false
        })
      }
    })
  }

  async getLabels(instanceGeo, instance)
  {
    if (config.debug && config.debug.logs)
      console.log('ImportGenericGeotrekApi.prototype.getLabels')

    this.instanceApi = axios.create({
      baseURL: instanceGeo,
      validateStatus(status) {
        return status < 500
      }
    })
    
    const { data, status } = await this.instanceApi.get('/label?format=json')
    if (status === 200) {
      data.results.forEach(item => {
        
        let labelMappingId = null
        let typologieMappingId = null

        if (configImportGEOTREK.geotrekInstance[instance].trek_label && 
          configImportGEOTREK.geotrekInstance[instance].trek_label[item.id]) {
            labelMappingId = configImportGEOTREK.geotrekInstance[instance].trek_label[item.id]
        }

        const geotrekConf = configImportGEOTREK.geotrekInstance[instance]
        typologieMappingId =
          process.env.NODE_ENV === 'development' && geotrekConf.trek_typologieCooking?.[item.id]
            ? geotrekConf.trek_typologieCooking[item.id]
            : geotrekConf.trek_typologie?.[item.id]

        this.labels[item.id] = {
          fr: item.name.fr ? he.decode(striptags(item.name.fr)) + ' : ' +  he.decode(striptags(item.advice.fr)).replace(/[\r\n]+/g, '') : null,
          en: item.name.en ? he.decode(striptags(item.name.en)) + ' : ' +  he.decode(striptags(item.advice.en)).replace(/[\r\n]+/g, '') : null,
          es: item.name.es ? he.decode(striptags(item.name.es)) + ' : ' +  he.decode(striptags(item.advice.es)).replace(/[\r\n]+/g, '') : null,
          it: item.name.it ? he.decode(striptags(item.name.it)) + ' : ' +  he.decode(striptags(item.advice.it)).replace(/[\r\n]+/g, '') : null,
          de: item.name.de ? he.decode(striptags(item.name.de)) + ' : ' +  he.decode(striptags(item.advice.de)).replace(/[\r\n]+/g, '') : null,
          nl: item.name.nl ? he.decode(striptags(item.name.nl)) + ' : ' +  he.decode(striptags(item.advice.nl)).replace(/[\r\n]+/g, '') : null,
          labelMappingId: labelMappingId,
          typologieMappingId: typologieMappingId,
        }
      })
    }
  }

  async getDifficulty(instanceGeo, instance)
  {
    if (config.debug && config.debug.logs)
      console.log('ImportGenericGeotrekApi.prototype.getDifficulty')

    this.instanceApi = axios.create({
      baseURL: instanceGeo,
      validateStatus(status) {
        return status < 500
      }
    })
    const { data, status } = await this.instanceApi.get('/trek_difficulty?format=json')
    if (status === 200) {
      data.results.forEach(item => {
        if (configImportGEOTREK.geotrekInstance[instance].trek_difficulty && 
          configImportGEOTREK.geotrekInstance[instance].trek_difficulty[item.id]) {
            this.difficulties[item.id] = configImportGEOTREK.geotrekInstance[instance].trek_difficulty[item.id] 
        } else {  
          this.difficulties[item.id] = configImportGEOTREK.trek_difficulty[item.id] 
        }
        if (process.env.NODE_ENV == 'development') {
          this.difficulties[item.id] = configImportGEOTREK.trek_difficultyCooking[item.id] 
        }
      })
    }
  }

  async getTrekAccessibility(instanceGeo, instance) {
    if (config.debug && config.debug.logs) {
      console.log('ImportGenericGeotrekApi.prototype.getTrekAccessibility')
    }

    this.instanceApi = axios.create({
      baseURL: instanceGeo,
      validateStatus(status) {
        return status < 500
      }
    })

    const { data, status } = await this.instanceApi.get('/trek_accessibility?format=json')

    if (status === 200 && data.results) {
      data.results.forEach(item => {
        const label =
          item.label ||
          item.name ||
          item.nom ||
          item.value ||
          ''

        /*if (
          configImportGEOTREK.geotrekInstance[instance].trek_accessibility &&
          configImportGEOTREK.geotrekInstance[instance].trek_accessibility[item.id]
        ) {
          this.trekAccessibilities[item.id] =
            configImportGEOTREK.geotrekInstance[instance].trek_accessibility[item.id]
        } else if (
          configImportGEOTREK.trek_accessibility &&
          configImportGEOTREK.trek_accessibility[item.id]
        ) {
          this.trekAccessibilities[item.id] =
            configImportGEOTREK.trek_accessibility[item.id]
        } else {*/
          this.trekAccessibilities[item.id] = label
        //}
      })
    }
  }

  async getTrekAccessibilityLevel(instanceGeo, instance) {
    if (config.debug && config.debug.logs) {
      console.log('ImportGenericGeotrekApi.prototype.getTrekAccessibilityLevel')
    }

    this.instanceApi = axios.create({
      baseURL: instanceGeo,
      validateStatus(status) {
        return status < 500
      }
    })

    const { data, status } = await this.instanceApi.get('/trek_accessibility_level?format=json')

    if (status === 200 && data.results) {
      data.results.forEach(item => {
        const label =
          item.label ||
          item.name ||
          item.nom ||
          item.value ||
          ''

        /*if (
          configImportGEOTREK.geotrekInstance[instance].trek_accessibility_level &&
          configImportGEOTREK.geotrekInstance[instance].trek_accessibility_level[item.id]
        ) {
          this.trekAccessibilityLevels[item.id] =
            configImportGEOTREK.geotrekInstance[instance].trek_accessibility_level[item.id]
        } else if (
          configImportGEOTREK.trek_accessibility_level &&
          configImportGEOTREK.trek_accessibility_level[item.id]
        ) {
          this.trekAccessibilityLevels[item.id] =
            configImportGEOTREK.trek_accessibility_level[item.id]
        } else {*/
          this.trekAccessibilityLevels[item.id] = label
        //}
      })
    }
  }
  

  async executeQuery(page, instanceGeo, instance)
  {
    if (config.debug && config.debug.logs)
      console.log('ImportGenericGeotrekApi.prototype.executeQuery')

    const lastSync = await this.getLastSync(instance)

    let syncFrom = new Date(
      Date.now() - 86400000
    ).toLocaleDateString('en-CA')

    if (lastSync && lastSync.lastSyncDate) {
      syncFrom = new Date(
        new Date(lastSync.lastSyncDate).getTime() - 86400000
      ).toLocaleDateString('en-CA')
    }
    
    if (config.debug && config.debug.logs)
      console.log('InstanceSync = ', instance, syncFrom)

    let trekFiltering = null
    if (this.importApi == 'trek' && configImportGEOTREK.geotrekInstance[instance].trek_filtering) {
      console.log('ImportGenericGeotrekApi.prototype.executeQuery - Trek Filtering on ', configImportGEOTREK.geotrekInstance[instance].trek_filtering)
      trekFiltering = configImportGEOTREK.geotrekInstance[instance].trek_filtering
    }

    let geoTrekPath = '/' + this.importApi + '?format=json&' + trekFiltering + '&updated_after=' + syncFrom

    if (configImportGEOTREK.geotrekInstance[instance].syncFrom) {
      geoTrekPath = '/' + this.importApi + '?format=json&' + trekFiltering + '&updated_after=' + configImportGEOTREK.geotrekInstance[instance].syncFrom
    }
    if (configImportGEOTREK.geotrekInstance[instance].syncFull) {
      geoTrekPath = '/' + this.importApi + '?format=json&' + trekFiltering
    }
    let urlNext = ''

    if (config.debug != undefined && config.debug.idGeo != 0) {
      geoTrekPath = '/'+ this.importApi +'/' + config.debug.idGeo + '?format=json'
      if (config.debug && config.debug.logs)
        console.log('GeoPath = ', geoTrekPath)
    } else {
      urlNext = '&page=' + page
    }

    if (config.debug && config.debug.logsFile) log.writeLog('before axios = ' + geoTrekPath + urlNext)

    this.instanceApi = axios.create({
      baseURL: instanceGeo,
      validateStatus(status) {
        return status < 500
      }
    })
    
    this.importData = new this.importModule(this.instanceApi)
    
    try {
      console.log("Axios connexion = ", geoTrekPath + urlNext)
      const { data, status } = await this.instanceApi.get(geoTrekPath + urlNext)
      if (status === 200) {
        if (config.debug && config.debug.logs) console.log('Import page ' + page)

        if (config.debug != undefined && config.debug.idGeo != 0) {
          data.results = data
        }
        if (config.debug && config.debug.logsFile) log.writeLog('before importDatas = ' + data.results.length)

        await this.importDatas(data.results, instance, this.labels, this.difficulties, this.trekAccessibilities, this.trekAccessibilityLevels)

        if (config.debug && config.debug.seeData) console.log('Data = ', data)

        await this.updateInstanceSync(instance)

        if (
          (data.next && config.debug == undefined) ||
          (data.next && config.debug.allpages == true && config.debug.idGeo == 0)
        ) {
          page++
          await this.executeQuery(page, instanceGeo, instance)
        } else {
          const membersToImport = []
          Object.keys(configImportGEOTREK.geotrekInstance[instance].structures).forEach(function (
            structure
          ) {
            if (process.env.NODE_ENV === 'production' || configImportGEOTREK.geotrekInstance[instance].structures[structure].proprietaireIdCooking === undefined) {
              membersToImport.push(configImportGEOTREK.geotrekInstance[instance].structures[structure].proprietaireId) // memberId
            } else {
              membersToImport.push(configImportGEOTREK.geotrekInstance[instance].structures[structure].proprietaireIdCooking)
            }
          })
          console.log("Members To Import = ", membersToImport)

          const options = {
            exportType: 'AUTO',
            membersToImport: membersToImport
          }

          const ExportApidae = new exportApidae(this.Model)
          ExportApidae.__exportSitraAuto('geotrek-api', options, () => {
            if (config.debug && config.debug.logs)
              console.log('end of export sitra auto!')
            return
          })
        }
      } else {
        throw 'Erreur de connexion à Geotrek'
      }
    } catch (error) {
      // TODO REPORT ERROR
      console.error('Erreur interne:', error.message)
      
    }
  }
  
  doUpsert(datas, specialId, importType, instanceStructureGeotrekId)
  {
    if (config.debug && config.debug.logs)
      console.log('importGeneric - doUpsert',datas.name, this.cgt, ' SpecialId = ', specialId, ' instanceStructureGeotrekId = ', instanceStructureGeotrekId)
  
    return new Promise((resolve) => {
      this.Model.doUpsert(datas, specialId, instanceStructureGeotrekId, importType, this.Model, this.EntityServer, this.cgt, function (err, data) {
        if (config.debug && config.debug.logs) console.log('>>> cb doUpsert')
        if (err) {
          console.log('Error in doUpsert() : Upsert failed for event : ', datas.specialId)
        }
        if (config.debug && config.debug.logs) console.log('Next ! ')
        resolve(data)
      })
    })
  }
  
  async importDatas(listElement, structure, labels, difficulties, trekAccessibilities, trekAccessibilityLevels)
  {
    if (config.debug && config.debug.logs)
      console.log(
        'ImportGenericGeotrekApi.prototype.importDatas',
        listElement.id,
        listElement.length
      );

    if (
      (listElement && listElement.length > 0) ||
      listElement.id != undefined
    ) {
      if (config.debug && config.debug.logs)
        console.log('ImportGenericGeotrekApi.prototype.importDatas next');

      let element = listElement;
      if (config.debug == undefined || config.debug.idGeo == 0) {
        element = listElement.shift();
        if (config.debug && config.debug.logs)
          console.log(
            'ImportGenericGeotrekApi.prototype.importDatas - shift products'
          );
      }

      if (this.moduleName == 'products') {
        delete element.steps;
        delete element.geometry;
      }

      if (config.debug && config.debug.logsFile) log.writeLog('importDatas IMPORT GEOTREK = ' + element.id)
      
      console.log(
        'struc = ', structure, ' elem = ', element.structure
      );
      
      try {
        this.member =
          configImportGEOTREK.geotrekInstance[structure].structures[
            element.structure
          ].memberId;
      } catch (err) {
        this.member = null;
        console.error('Member inconnu !!!');
      }

      console.log('Member = ', this.member);

      if (process.env.NODE_ENV == 'development' && config.debug != undefined) {
        this.member = 3568;
        console.log('DEV MODE - Member = ', this.member, ' moduleName = ', this.moduleName);
      }


      if (this.member && 
        (configImportGEOTREK.geotrekInstance[structure].structures[element.structure].production.syncTrek ||
        configImportGEOTREK.geotrekInstance[structure].structures[element.structure].production.syncEvent ||
        configImportGEOTREK.geotrekInstance[structure].structures[element.structure].production.syncTouristiccontent)
      ) {
        this.configData = {
          specialId: null,
          codeType: (this.moduleName == 'events') ? 'F&M' : 'EQU',
          subType: (this.moduleName == 'events') ? '1974' : '2988', // 1974="Distractions et loisirs" 2988="Loisirs sportifs"
          member: this.member
        }

        let additionalInformation = {}
        if (element.information_desks && element.information_desks.length) {
          const { data } = await this.instanceApi.get(
            `/informationdesk/${_.last(element.information_desks)}/?format=json`
          )
          if (data) {
            additionalInformation = data
          }
        }
        
        additionalInformation.labels = labels
        additionalInformation.difficulties = difficulties
        additionalInformation.trekAccessibilities = trekAccessibilities
        additionalInformation.trekAccessibilityLevels = trekAccessibilityLevels

        const proprietaireId =
          process.env.NODE_ENV === 'development' &&
          configImportGEOTREK.geotrekInstance[structure].structures[element.structure].proprietaireIdCooking
            ? configImportGEOTREK.geotrekInstance[structure].structures[element.structure].proprietaireIdCooking
            : configImportGEOTREK.geotrekInstance[structure].structures[element.structure].proprietaireId
        
        let product = await this.importData.formatDatas(
          element, 
          additionalInformation, 
          structure, 
          proprietaireId, 
          this.importType, 
          this.configData, 
          this.user
        )
        console.log('ok importData formatDatas')
        
        if (this.moduleName == 'events') {
          product.legalEntity = this.getLegalEntity(element, product, structure, product.district)
          product.gestionSitraId = product.district
        } else {
          product.legalEntity = this.getLegalEntity(element, product, structure, 0)
          if (process.env.NODE_ENV == 'development' && configImportGEOTREK.geotrekInstance[structure].structures[element.structure].specialIdSitraCooking) {
            product.gestionSitraId = configImportGEOTREK.geotrekInstance[structure].structures[element.structure].specialIdSitraCooking
          } else {
            product.gestionSitraId = configImportGEOTREK.geotrekInstance[structure].structures[element.structure].specialIdSitra
          }
        }
        if (process.env.NODE_ENV == 'development' && configImportGEOTREK.geotrekInstance[structure].structures[element.structure].specialIdSitraCooking) {
          product.informationSitraId = configImportGEOTREK.geotrekInstance[structure].structures[element.structure].specialIdSitraCooking
        } else {
          product.informationSitraId = configImportGEOTREK.geotrekInstance[structure].structures[element.structure].specialIdSitra
        }
        product.rateCompletion = this.calculateRateCompletion(product);

        if (config.debug && config.debug.seeData) console.log(`GeoTrek API => import specialId : ${product.specialId}`, product)
        if (config.debug && config.debug.logsFile) log.writeLog('IMPORT GEOTREK = ' + product.specialId)

        await this.doUpsert(
          product,
          product.specialId,
          product.importType,
          product.instanceStructureGeotrekId,
        )
      } else {
        console.log(
          `GeoTrek API => NOT import structure : ${element.structure}`
        );
      }
      if (config.debug == undefined || config.debug.idGeo == 0) {
        return await this.importDatas(listElement, structure, labels, difficulties, trekAccessibilities, trekAccessibilityLevels)
      } else {
        return
      }
    } else {
      console.log("Fin de l'import")
      return
    }
  }
  
  getLegalEntity(element, product, structure, district)
  {
    if (config.debug && config.debug.logs)
      console.log('ImportGeotrekApi.getLegalEntity pour la structure = ', structure);
      
    let legalEntity = null;
    const listLegalEntity = [];

    const conf = configImportGEOTREK.geotrekInstance[structure].structures[
      element.structure
    ]
      ? configImportGEOTREK.geotrekInstance[structure].structures[
          element.structure
        ]
      : null;

    if (conf) {
      
      const effectiveSpecialIdSitra =
        district > 0
          ? district
          : conf.specialIdSitra

      legalEntity = {
        specialId: conf.specialId,
        importType: product.importType,
        importSubType: product.importSubType,
        type: 'STRUCTURE',
        name: conf.name,
        address: {
          address1: conf.address1,
          address2: conf.address2,
          city: conf.city,
          insee: conf.insee
        },
        specialIdSitra:  (process.env.NODE_ENV == 'development' && conf.specialIdSitraCooking) ? conf.specialIdSitraCooking : effectiveSpecialIdSitra,
        statusImport: conf.statusImport
      };
    }
    if (legalEntity) {
      listLegalEntity.push({
        type: 'information',
        product: legalEntity
      });
      listLegalEntity.push({
        type: 'gestion',
        product: legalEntity
      });
    }

    return listLegalEntity;
  }
}

module.exports = ImportGeotrekApi;
