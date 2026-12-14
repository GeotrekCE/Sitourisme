'use strict';

const path = require('path'),
  _ = require('lodash'),
  Apidae = require(path.resolve('./library/export/apidae.js')),
  ApidaeLib = new Apidae(),
  config = require(path.resolve('./config/config.js'));

class ExportApidae
{
    constructor(entity)
    {
        this.entity = entity;
    }
  
    async __exportSitra(entities, options, callback)
    {
      let finalData;
      for (const entity of entities) {
        console.log('-> Export vers APIDAE id : ' + entity.specialId + 'type = ' + entity.type);
        const { error, data } = await new Promise((resolve) => {
          ApidaeLib.__getSitraToken(ApidaeLib, entity, null, (accessToken) => {
            if (!accessToken) {
              return resolve({ error: new Error('Token OAuth Apidae non obtenu') });
            }
            ApidaeLib.__doExport(this.entity, entity, accessToken, options, (error, data) => {
              resolve({ error, data });
            });
          });
        });

        if (error) console.error('Erreur export Apidae :', entity.specialId, error);
        if (data) finalData = _.merge(finalData || {}, data);
      }

      console.log("fin de l'envoi a apidae!");
      callback?.(finalData);
      return finalData;
    }

    async __deleteSitra(entity, options, callback) {
      console.log('-> Suppression APIDAE id : ' + entity.specialId + ' / sitra : ' + entity.specialIdSitra)

      if (!entity.specialIdSitra) {
        if (callback) callback(null, { skipped: 'pas de specialIdSitra' })
        return;
      }

      ApidaeLib.__getSitraToken(ApidaeLib, entity, null, function (accessToken) {
        if (!accessToken) return callback?.(new Error('Token OAuth Apidae non obtenu'));
        ApidaeLib.__deleteSitra(entity, accessToken, function (err, result) {
          if (callback) callback(err, result)
        })
      })
    }
    
    async __exportSitraAuto(type, options, callback)
    {
      
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const Entity = this.entity,
        importType = type.toUpperCase();
    
      console.log('Members to export : ', options.membersToImport, 'importType = ',importType)
    
      try {
        let entities = await Entity.find({
          $or: [
            {
              importType: importType,
              proprietaireId: { $in: options.membersToImport },
              lastUpdate: { $gte: today },
              statusImport: { $in: [0, 1, 2] }
            },
            {
              importType: importType,
              proprietaireId: { $in: options.membersToImport },
              statusImport: { $in: [-1, 4] }
            }
          ]
        }).sort({ 'linkedObject.isFather': -1 })

        if (config.debug && config.debug.logs) {
          console.log('Import type =', importType)
          console.log('Import lastdate =', today)
          console.log('Import products =', entities.length)
        }

        /*if (process.env.NODE_ENV === 'production') {
          console.log('Option Member2Imp = ', options.membersToImport)
          entities = entities.filter(prod => {
            console.log('prod = ', prod.proprietaireId)
            options.membersToImport.includes(prod.proprietaireId)
            }
          )

          if (config.debug && config.debug.logs) {
            console.log('Import entities for instance =', entities.length)
          }
        }*/

        const total = entities.length
        console.log(`${total} à exporter vers APIDAE`)

        if (total > 0) {
          await Entity.exportSitra(entities, options)
        }
      } catch (err) {
        console.error('Error in exportSitraAuto:', err)
      }

      if (callback) {
        callback()
      }
    }
}

module.exports = ExportApidae;