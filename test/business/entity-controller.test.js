'use strict'

const assert = require('node:assert/strict')
const { test } = require('node:test')
const controller = require('../../library/modules/server/controllers/generic.server.controller')

test('La suppression asynchrone conserve le modèle de sa propre requête', async () => {
  const { promise: productCallback, resolve: waitForProduct } = Promise.withResolvers()
  const updates = []
  const products = {
    findById: async (id) => ({ _id: id, specialIdSitra: 12 }),
    deleteSitra: (doc, options, callback) => waitForProduct(callback),
    updateOne: async ({ _id }) => updates.push(['products', _id])
  }
  const events = {
    findById: async (id) => ({ _id: id, specialIdSitra: 34 }),
    deleteSitra: (doc, options, callback) => callback(null, { status: 'DEMANDE_SUPPRESSION_SENT' }),
    updateOne: async ({ _id }) => updates.push(['events', _id])
  }
  const res = { json: (body) => body }

  const productDeletion = controller.delete({ query: { id: 'product' } }, res, products)
  const completeProduct = await productCallback
  const eventResponse = await controller.delete({ query: { id: 'event' } }, res, events)
  completeProduct(null, { status: 'DEMANDE_SUPPRESSION_SENT' })
  const productResponse = await productDeletion

  assert.equal(eventResponse.id, 'event')
  assert.equal(productResponse.id, 'product')
  assert.deepEqual(updates, [['events', 'event'], ['products', 'product']])
})
