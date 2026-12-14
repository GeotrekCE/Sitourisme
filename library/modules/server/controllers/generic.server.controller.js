'use strict'

const path = require('path'),
  errorHandler = require(path.resolve('./modules/core/server/controllers/errors.server.controller')),
  config = require(path.resolve('config/config.js')),
  configImportGEOTREK = require(path.resolve('config/configImport_GEOTREK.js'))

exports.list = async function (req, res, Model) {
  try {
    const results = await Model.find({}).sort('-created').lean()
    return res.json(results)
  } catch (err) {
    return res.status(400).send({
      message: errorHandler.getErrorMessage(err)
    })
  }
}

exports.import = function (req, res, { Model, Api, ModuleName, EntityServer, CGT }) {
  const type = req.query && req.query.type ? req.query.type : null,
    instance = req.query && req.query.instance ? req.query.instance : null
  
  if (config.debug && config.debug.logs)
    console.log('Begin import auto for', type, instance)

  if (!type)
    throw 'Unable to determine type'
  
  if (configImportGEOTREK.geotrekInstance[instance] === undefined)
    throw 'Instance not found'

  try {
    res.json({ message: 'Importing ' + type + ' flux in progress from ' + configImportGEOTREK.geotrekInstance[instance].geotrekUrl })
    console.log('Model generic server = ', Model.modelName, CGT)
    Model.import(type, instance, null, Api, ModuleName, Model, EntityServer, CGT)
  } catch (err) {
    console.log('err = ', err)
  }
}

exports.delete = async function (req, res, Model) {
  const id = req.query && req.query.id
  const key = req.query && req.query.instanceStructureGeotrekId
  if (!id && !key)
    return res.status(400).send({ message: 'id ou instanceStructureGeotrekId requis' })

  try {
    const doc = id
      ? await Model.findById(id)
      : await Model.findOne({ instanceStructureGeotrekId: key })
    if (!doc) return res.status(404).send({ message: 'Fiche introuvable' })

    const { err, result } = await new Promise((resolve) => {
      Model.deleteSitra(doc, {}, (err, result) => resolve({ err, result }))
    })
    if (err) return res.status(502).send({ message: 'Échec suppression Apidae', err })

    await Model.updateOne(
      { _id: doc._id },
      { $set: { statusImport: 3, state: 'HIDDEN', lastUpdate: new Date() } }
    )
    return res.json({ message: 'Fiche supprimée (logique)', id: doc._id, specialIdSitra: doc.specialIdSitra, result })
  } catch (err) {
    return res.status(400).send({ message: errorHandler.getErrorMessage(err) })
  }
}
