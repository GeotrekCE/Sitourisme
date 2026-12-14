'use strict';

const mongoose = require('mongoose');
const passport = require('passport');
const {
  getErrorMessage
} = require('../../../../core/server/controllers/errors.server.controller');
const userResponse = require('./user-response');

const User = mongoose.model('User');

function login(req, res, next, user) {
  req.logIn(user, (error) => {
    if (error) return next(error);
    return res.json(userResponse(user));
  });
}

exports.signup = async function (req, res, next) {
  const { firstName, lastName, email, username, password } = req.body || {};
  if (typeof password !== 'string' || password.length <= 6) {
    return res.status(400).json({ message: 'Password should be longer' });
  }

  const user = new User({
    firstName,
    lastName,
    email,
    username,
    password,
    provider: 'local'
  });
  user.displayName = user.firstName + ' ' + user.lastName;

  try {
    await user.save();
  } catch (error) {
    if (error.name !== 'ValidationError' && error.code !== 11000) throw error;
    return res.status(400).json({ message: getErrorMessage(error) });
  }
  login(req, res, next, user);
};

exports.signin = function (req, res, next) {
  passport.authenticate('local', (error, user, info) => {
    if (error) return next(error);
    if (!user)
      return res
        .status(400)
        .json({ message: info?.message || 'Invalid username or password' });
    return login(req, res, next, user);
  })(req, res, next);
};

exports.signout = function (req, res, next) {
  req.logOut((error) => {
    if (error) return next(error);
    return res.redirect('/');
  });
};
