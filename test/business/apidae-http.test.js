'use strict'

const assert = require('node:assert/strict')
const { once } = require('node:events')
const { createServer } = require('node:http')
const { test } = require('node:test')
const { putMultipart } = require('../../library/export/apidae.http')

test('Les écritures Apidae conservent les champs, pièces jointes et réponses HTTP', async (t) => {
  let received
  let writes = 0
  const server = createServer(async (req, res) => {
    if (req.url === '/moved') {
      res.writeHead(307, { Location: '/ecriture' }).end('Moved')
      return
    }

    try {
      const request = new Request('http://localhost' + req.url, {
        method: req.method,
        headers: req.headers,
        body: req,
        duplex: 'half'
      })
      received = { method: req.method, headers: req.headers, form: await request.formData() }
      writes++
      res.writeHead(200, { 'Content-Type': 'application/json' }).end('{"id":8123}')
    } catch (error) {
      res.writeHead(400).end(error.message)
    }
  }).listen(0, '127.0.0.1')
  t.after(() => new Promise((resolve) => server.close(resolve)))
  await once(server, 'listening')

  const url = `http://127.0.0.1:${server.address().port}`
  const image = Buffer.from([0x00, 0xff, 0xd8, 0x00])
  const result = await putMultipart(url + '/ecriture', {
    mode: 'CREATION',
    proprietaireId: 7,
    'root.fieldList': '["ouverture"]',
    'multimedia.illustration-1': {
      value: image,
      options: { filename: 'test.jpg', contentType: 'image/jpeg' }
    },
    'multimedia.plan-0': {
      value: '<gpx></gpx>',
      options: { filename: 'test.gpx', contentType: 'application/gpx+xml' }
    }
  }, 'test-token')

  assert.deepEqual(result, { statusCode: 200, body: { id: 8123 } })
  assert.equal(received.method, 'PUT')
  assert.equal(received.headers.authorization, 'Bearer test-token')
  assert.equal(received.headers.accept, 'application/json')
  assert.equal(received.form.get('mode'), 'CREATION')
  assert.equal(received.form.get('proprietaireId'), '7')
  assert.equal(received.form.get('root.fieldList'), '["ouverture"]')
  const illustration = received.form.get('multimedia.illustration-1')
  assert.equal(illustration.name, 'test.jpg')
  assert.equal(illustration.type, 'image/jpeg')
  assert.deepEqual(Buffer.from(await illustration.arrayBuffer()), image)
  const plan = received.form.get('multimedia.plan-0')
  assert.equal(plan.name, 'test.gpx')
  assert.equal(plan.type, 'application/gpx+xml')
  assert.equal(await plan.text(), '<gpx></gpx>')

  const redirect = await putMultipart(url + '/moved', { mode: 'DEMANDE_MASQUAGE', id: 8123 }, 'test-token')
  assert.deepEqual(redirect, { statusCode: 307, body: 'Moved' })
  assert.equal(writes, 1)
})
