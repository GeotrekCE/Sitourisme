'use strict';

/**
 * Module dependencies.
 */
var mongoose = require('mongoose'),
  Schema = mongoose.Schema,
  crypto = require('crypto');

/**
 * A Validation function for local strategy properties
 */
var validateLocalStrategyProperty = function (property) {
  return (
    (this.provider !== 'local' && !this.updated) || Boolean(property?.length)
  );
};

/**
 * A Validation function for local strategy password
 */
var validateLocalStrategyPassword = function (password) {
  return this.provider !== 'local' || (password && password.length > 6);
};

/**
 * User Schema
 */
var UserSchema = new Schema({
  firstName: {
    type: String,
    trim: true,
    default: '',
    validate: [validateLocalStrategyProperty, 'Please fill in your first name']
  },
  lastName: {
    type: String,
    trim: true,
    default: '',
    validate: [validateLocalStrategyProperty, 'Please fill in your last name']
  },
  displayName: {
    type: String,
    trim: true
  },
  email: {
    type: String,
    trim: true,
    default: '',
    validate: [validateLocalStrategyProperty, 'Please fill in your email'],
    match: [/.+\@.+\..+/, 'Please fill a valid email address']
  },
  username: {
    type: String,
    unique: 'testing error message',
    required: 'Please fill in a username',
    trim: true
  },
  password: {
    type: String,
    default: '',
    validate: [validateLocalStrategyPassword, 'Password should be longer']
  },
  salt: {
    type: String
  },
  profileImageURL: {
    type: String,
    default: 'modules/users/img/profile/default.png'
  },
  provider: {
    type: String,
    required: 'Provider is required'
  },
  providerData: {},
  additionalProvidersData: {},
  roles: {
    type: [
      {
        type: String,
        enum: ['user', 'admin']
      }
    ],
    default: ['user']
  },
  updated: {
    type: Date
  },
  created: {
    type: Date,
    default: Date.now
  },
  /* For reset password */
  resetPasswordToken: {
    type: String
  },
  resetPasswordExpires: {
    type: Date
  }
});

/**
 * Hook a pre save method to hash the password
 */
UserSchema.pre('save', function () {
  if (
    this.isModified('password') &&
    this.password &&
    this.password.length > 6
  ) {
    const { password, salt } = this.createPasswordCredentials(this.password);
    this.password = password;
    this.salt = salt;
  }
});

/**
 * Create instance method for hashing a password
 */
UserSchema.methods.hashPassword = function (password, salt = this.salt) {
  if (salt && password) {
    return crypto
      .pbkdf2Sync(password, Buffer.from(salt, 'base64'), 10000, 64, 'sha1')
      .toString('base64');
  } else {
    return password;
  }
};

UserSchema.methods.createPasswordCredentials = function (password) {
  const salt = crypto.randomBytes(16).toString('base64');
  return { password: this.hashPassword(password, salt), salt };
};

/**
 * Create instance method for authenticating user
 */
UserSchema.methods.authenticate = function (password) {
  if (typeof this.password !== 'string' || typeof password !== 'string')
    return false;

  const expected = Buffer.from(this.password);
  const supplied = Buffer.from(this.hashPassword(password));
  return (
    expected.length === supplied.length &&
    crypto.timingSafeEqual(expected, supplied)
  );
};

mongoose.model('User', UserSchema);
