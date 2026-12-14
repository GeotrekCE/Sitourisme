'use strict'

const assert = require('node:assert/strict')
const { test } = require('node:test')
const mongoose = require('mongoose')
const Apidae = require('../../library/export/apidae')
const config = require('../../config/config')
const productSchema = require('../../modules/products/server/models/product.schema')

test('Les exports simultanés gardent leurs pièces jointes et attendent la réponse Apidae', async (t) => {
  const Product = mongoose.model('TestExportProduct', new mongoose.Schema(productSchema.defaultSchema))
  const previousApi = config.sitra.api
  config.sitra.api = { host: 'apidae.example.invalid', path: '/ecriture' }
  t.after(() => {
    config.sitra.api = previousApi
    mongoose.deleteModel('TestExportProduct')
  })

  t.mock.method(console, 'log', () => {})
  const firstGpxStarted = Promise.withResolvers()
  const firstGpx = Promise.withResolvers()
  const attachments = []
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    if (url.endsWith('/premier.gpx')) {
      firstGpxStarted.resolve()
      return firstGpx.promise
    }
    if (url.endsWith('/deuxieme.gpx')) return new Response('<gpx id="deuxieme"/>')

    assert.equal(url, 'https://apidae.example.invalid/ecriture')
    const plan = options.body.get('multimedia.plan-0')
    assert.equal(options.body.get('multimedia.plan-1'), null)
    attachments.push({ name: plan.name, data: await plan.text() })
    return Response.json({ id: 100 + attachments.length })
  })
  const updates = []
  t.mock.method(Product, 'updateOne', async (filter, update) => updates.push({ filter, update }))

  const apidae = new Apidae()
  const exportProduct = (name) => {
    const product = new Product({
      name,
      type: 'EQUIPEMENT',
      importType: 'GEOTREK-API',
      proprietaireId: '7',
      specialIdSitra: '',
      gpx: [`https://geotrek.example.invalid/${name}.gpx`]
    })
    return apidae.__doExport(Product, product, 'test-token', {}, (error, result) => {
      if (error) throw error
      return result[product.id].specialIdSitra
    })
  }

  const firstExport = exportProduct('premier')
  await firstGpxStarted.promise
  const secondId = await exportProduct('deuxieme')
  firstGpx.resolve(new Response('<gpx id="premier"/>'))
  assert.equal(await firstExport, '102')
  assert.equal(secondId, '101')

  assert.deepEqual(attachments, [
    { name: 'deuxieme.gpx', data: '<gpx id="deuxieme"/>' },
    { name: 'premier.gpx', data: '<gpx id="premier"/>' }
  ])
  assert.deepEqual(updates.map(({ update }) => update.$set.statusImport), [2, 2])
})
