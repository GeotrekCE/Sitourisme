'use strict'

const path = require('path'),
    EntityServer = require(path.resolve('./library/modules/server/models/entity.server.model.js')),
    EventSchema = require(path.resolve('./modules/events/server/models/event.schema.js')),
    genericServerController = require(path.resolve('./library/modules/server/controllers/generic.server.controller.js')),
    cleanupServerController = require(path.resolve('./library/modules/server/controllers/cleanup.server.controller.js')),
    eventsApi = 'touristicevent',
    moduleName = 'events'
    
let entityServer = null,
    entityModel = null,
    cgt = 'CGT events'

exports.init = function() {
    if (entityModel) return
    entityServer = new EntityServer('Event', EventSchema)
    entityModel = entityServer.getModel()
}
     
exports.list = async function (req, res) {
    return genericServerController.list(req, res, entityModel)
}

exports.import = function (req, res) {
    console.log('controller events import > entity model = ', entityServer.entity)
    return genericServerController.import(req, res, {
        Model: entityModel,
        Api: eventsApi,
        ModuleName: moduleName,
        EntityServer: entityServer,
        CGT: cgt
    })
}

exports.cleanup = function (req, res) {
    console.log('controller events cleanup > entity model = ', entityServer.entity)
    return cleanupServerController.run(req, res, {
        Model: entityModel,
        importApi: eventsApi,
        moduleName: moduleName
    })
}

exports.delete = function (req, res) {
    console.log('controller events delete > entity model = ', entityServer.entity)
    return genericServerController.delete(req, res, entityModel)
}