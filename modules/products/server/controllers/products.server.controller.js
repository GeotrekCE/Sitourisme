'use strict'

const path = require('path'),
    EntityServer = require(path.resolve('./library/modules/server/models/entity.server.model.js')),
    ProductSchema = require(path.resolve('./modules/products/server/models/product.schema.js')),
    genericServerController = require(path.resolve('./library/modules/server/controllers/generic.server.controller.js')),
    cleanupServerController = require(path.resolve('./library/modules/server/controllers/cleanup.server.controller.js')),
    productsApi = 'trek',
    moduleName = 'products'
    
let entityServer = null,
    entityModel = null,
    cgt = 'CGT products'

exports.init = function() {
    if (entityModel) return
    entityServer = new EntityServer('Product', ProductSchema)
    entityModel = entityServer.getModel()
}
    
exports.list = async function (req, res) {
    return genericServerController.list(req, res, entityModel)
}

exports.import = function (req, res) {
    console.log('controller product import > entity model = ', entityServer.entity)
    return genericServerController.import(req, res, {
        Model: entityModel,
        Api: productsApi,
        ModuleName: moduleName,
        EntityServer: entityServer,
        CGT: cgt
    })
}

exports.cleanup = function (req, res) {
    console.log('controller product cleanup > entity model = ', entityServer.entity)
    return cleanupServerController.run(req, res, {
        Model: entityModel,
        importApi: productsApi,
        moduleName: moduleName
    })
}

exports.delete = function (req, res) {
    console.log('controller product delete > entity model = ', entityServer.entity)
    return genericServerController.delete(req, res, entityModel)
}