'use strict';

const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { test } = require('node:test');

test('API, sessions MongoDB et navigation Angular sur la même origine', {
  skip: process.env.MONGO_TEST_URI ? false : 'MONGO_TEST_URI est requis',
  timeout: 30000
}, async t => {
  const uri = new URL(process.env.MONGO_TEST_URI);
  uri.pathname = '/sitourisme_test_' + randomUUID().replaceAll('-', '');
  process.env.MONGO_URL = uri.href;
  process.env.NODE_ENV = 'test';
  const { connect } = require('../config/lib/mongoose');
  const connection = await connect();
  t.after(async () => {
    try {
      await connection.dropDatabase();
    } finally {
      await connection.close();
    }
  });

  const { init } = require('../config/lib/express');
  const server = init(connection).listen(0, '127.0.0.1');
  t.after(() => new Promise((resolve, reject) => {
    server.close(error => error ? reject(error) : resolve());
  }));
  await new Promise((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });
  const base = 'http://127.0.0.1:' + server.address().port;
  const call = (url, options = {}) => fetch(base + url, options);
  const json = (body, method = 'POST') => ({
    method,
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body)
  });

  const home = await call('/products');
  assert.equal(home.status, 200);
  assert.match(await home.text(), /<app-root/);
  assert.match(home.headers.get('content-security-policy'), /script-src 'self'/);
  assert.equal((await call('/fichier-manquant.js')).status, 404);
  const unknown = await call('/api/missing');
  assert.equal(unknown.status, 404);
  assert.match(unknown.headers.get('content-type'), /application\/json/);
  assert.equal((await call('/api/products')).status, 403);
  assert.equal(await (await call('/api/users/me')).json(), null);

  const account = {
    firstName: 'Camille',
    lastName: 'Test',
    email: 'camille@example.test',
    username: 'camille',
    password: 'demo-password-123',
    roles: ['admin']
  };
  const signup = await call('/api/auth/signup', json(account));
  assert.equal(signup.status, 200);
  const accountResponse = await signup.json();
  assert.deepEqual(accountResponse.roles, ['user']);
  assert.equal(accountResponse.password, undefined);

  const signin = await call('/api/auth/signin', json({
    username: account.username, password: account.password
  }));
  assert.equal(signin.status, 200);
  const cookie = signin.headers.get('set-cookie').split(';', 1)[0];
  const user = await (await call('/api/users/me', { headers: { cookie } })).json();
  assert.equal(user.username, account.username);
  assert.equal(user.salt, undefined);
  assert.equal((await call('/api/products', { headers: { cookie } })).status, 200);
  assert.equal((await call('/api/events', { headers: { cookie } })).status, 200);

  const signout = await call('/api/auth/signout', {
    headers: { cookie },
    redirect: 'manual'
  });
  assert.equal(signout.status, 302);
  assert.equal(await (await call('/api/users/me', { headers: { cookie } })).json(), null);
});
