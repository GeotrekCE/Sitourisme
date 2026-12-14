'use strict';

const assert = require('node:assert/strict');
const { test } = require('node:test');
const mongoose = require('mongoose');
require('../../modules/users/server/models/user.server.model');
const {
  changePassword
} = require('../../modules/users/server/controllers/users/users.profile.server.controller');
const userResponse = require('../../modules/users/server/controllers/users/user-response');

const User = mongoose.model('User');
const profile = {
  username: 'user-test',
  firstName: 'Camille',
  lastName: 'Test',
  email: 'camille@example.com',
  password: 'previous-password',
  provider: 'local'
};

test('a new account is hashed and editing its profile preserves the hash', async (t) => {
  const insert = t.mock.method(User.collection, 'insertOne', async (user) => {
    assert.notEqual(user.password, profile.password);
    assert.ok(user.salt);
    return { acknowledged: true, insertedId: user._id };
  });
  const update = t.mock.method(
    User.collection,
    'updateOne',
    async (_filter, changes) => {
      assert.equal(changes.$set.firstName, 'Dominique');
      assert.equal(Object.hasOwn(changes.$set, 'password'), false);
      assert.equal(Object.hasOwn(changes.$set, 'salt'), false);
      return { acknowledged: true, matchedCount: 1, modifiedCount: 1 };
    }
  );

  const user = await new User(profile).save();
  const original = { password: user.password, salt: user.salt };
  user.firstName = 'Dominique';
  await user.save();

  assert.equal(insert.mock.callCount(), 1);
  assert.equal(update.mock.callCount(), 1);
  assert.equal(user.password, original.password);
  assert.equal(user.salt, original.salt);
  assert.equal(user.authenticate(profile.password), true);
  assert.equal(user.authenticate('incorrect-password'), false);
});

test('session data contains only fields used by the interface', () => {
  const user = new User({
    ...profile,
    providerData: { accessToken: 'private-token' },
    resetPasswordToken: 'private-reset-token'
  });

  assert.equal(userResponse(null), null);
  assert.deepEqual(Object.keys(userResponse(user)).sort(), [
    '_id',
    'displayName',
    'email',
    'firstName',
    'lastName',
    'profileImageURL',
    'provider',
    'roles',
    'username'
  ]);
});

test('changing a password checks the old password and updates only the matching credentials', async (t) => {
  const user = new User(profile);
  Object.assign(user, user.createPasswordCredentials(profile.password));
  t.mock.method(User, 'findById', async (id) => {
    assert.equal(id, user.id);
    return user;
  });
  const update = t.mock.method(User, 'updateOne', async (filter, changes) => {
    assert.deepEqual(filter, {
      _id: user._id,
      password: user.password,
      salt: user.salt
    });
    const next = changes.$set;
    assert.notEqual(next.salt, user.salt);
    assert.equal(
      next.password,
      user.hashPassword('updated-password', next.salt)
    );
    return { matchedCount: 1 };
  });

  const req = {
    user,
    body: {
      currentPassword: 'incorrect-password',
      newPassword: 'updated-password',
      verifyPassword: 'updated-password'
    },
    logIn(authenticatedUser, done) {
      assert.equal(authenticatedUser, user);
      done();
    }
  };
  const res = {
    statusCode: 200,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(value) {
      this.body = value;
    }
  };

  await changePassword(req, res, assert.ifError);
  assert.equal(res.statusCode, 400);
  assert.equal(update.mock.callCount(), 0);

  req.body.currentPassword = profile.password;
  res.statusCode = 200;
  await changePassword(req, res, assert.ifError);
  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.body, { message: 'Password updated' });
  assert.equal(update.mock.callCount(), 1);
});
