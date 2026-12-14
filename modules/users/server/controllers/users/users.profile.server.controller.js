'use strict';

const { mkdir, unlink, writeFile } = require('node:fs/promises');
const { randomUUID } = require('node:crypto');
const path = require('node:path');
const mongoose = require('mongoose');
const sharp = require('sharp');
const {
  getErrorMessage
} = require('../../../../core/server/controllers/errors.server.controller');
const { directory, urlPrefix } = require('../../config/profile-uploads');
const userResponse = require('./user-response');

const User = mongoose.model('User');
const PROFILE_FIELDS = ['firstName', 'lastName', 'email', 'username'];

exports.me = function (req, res) {
  res.set('Cache-Control', 'no-store').json(userResponse(req.user));
};

exports.update = async function (req, res) {
  const user = req.user;
  for (const field of PROFILE_FIELDS) {
    if (!Object.hasOwn(req.body || {}, field)) continue;
    if (typeof req.body[field] !== 'string') {
      return res
        .status(400)
        .json({ message: 'Invalid profile field: ' + field });
    }
    user[field] = req.body[field];
  }

  user.updated = new Date();
  user.displayName = user.firstName + ' ' + user.lastName;

  try {
    await user.save();
  } catch (error) {
    if (error.name !== 'ValidationError' && error.code !== 11000) throw error;
    return res.status(400).json({ message: getErrorMessage(error) });
  }
  return res.json(userResponse(user));
};

exports.changePassword = async function (req, res, next) {
  const { currentPassword, newPassword, verifyPassword } = req.body || {};
  if (req.user.provider !== 'local') {
    return res
      .status(400)
      .json({ message: 'Password changes require a local account' });
  }
  if (
    typeof currentPassword !== 'string' ||
    typeof newPassword !== 'string' ||
    newPassword.length <= 6
  ) {
    return res
      .status(400)
      .json({
        message:
          'Enter your current password and a new password of at least seven characters'
      });
  }
  if (newPassword !== verifyPassword) {
    return res.status(400).json({ message: 'The new passwords do not match' });
  }

  const user = await User.findById(req.user.id);
  if (!user || !user.authenticate(currentPassword)) {
    return res.status(400).json({ message: 'Invalid current password' });
  }
  const result = await User.updateOne(
    { _id: user._id, password: user.password, salt: user.salt },
    {
      $set: {
        ...user.createPasswordCredentials(newPassword),
        updated: new Date()
      }
    }
  );
  if (!result.matchedCount) {
    return res
      .status(409)
      .json({ message: 'The password has changed, please sign in again' });
  }
  req.logIn(req.user, (error) => {
    if (error) return next(error);
    return res.json({ message: 'Password updated' });
  });
};

exports.changeProfilePicture = async function (req, res) {
  if (!req.file)
    return res.status(400).json({ message: 'Select an image to upload' });

  let image;
  try {
    const source = sharp(req.file.buffer, { limitInputPixels: 16_000_000 });
    const { format } = await source.metadata();
    if (!['jpeg', 'png', 'webp', 'gif'].includes(format)) {
      return res.status(400).json({ message: 'Invalid or unsupported image' });
    }
    image = await source
      .autoOrient()
      .resize(512, 512, { fit: 'inside', withoutEnlargement: true })
      .webp()
      .toBuffer();
  } catch {
    return res.status(400).json({ message: 'Invalid or unsupported image' });
  }

  const fileName = randomUUID() + '.webp';
  const filePath = path.join(directory, fileName);
  const profileImageURL = urlPrefix + '/' + fileName;

  await mkdir(directory, { recursive: true });
  await writeFile(filePath, image, { flag: 'wx' });

  const previousUser = await User.findByIdAndUpdate(
    req.user.id,
    { $set: { profileImageURL, updated: new Date() } },
    { returnDocument: 'before' }
  ).catch(async (error) => {
    await unlink(filePath).catch(() => {});
    throw error;
  });
  if (!previousUser) {
    await unlink(filePath);
    return res.status(401).json({ message: 'User is not signed in' });
  }

  const previousImage = previousUser.profileImageURL;
  const previousFile = previousImage?.slice(urlPrefix.length + 1);
  if (
    previousImage?.startsWith(urlPrefix + '/') &&
    /^[\da-f-]{36}\.webp$/i.test(previousFile)
  ) {
    await unlink(path.join(directory, previousFile)).catch((error) => {
      if (error.code !== 'ENOENT')
        console.warn('Unable to remove a replaced profile image', error.code);
    });
  }
  previousUser.profileImageURL = profileImageURL;
  return res.json(userResponse(previousUser));
};

exports.removeOAuthProvider = async function (req, res) {
  const provider = req.query.provider;
  if (
    typeof provider !== 'string' ||
    !Object.hasOwn(req.user.additionalProvidersData || {}, provider)
  ) {
    return res.status(400).json({ message: 'Select a linked provider' });
  }
  delete req.user.additionalProvidersData[provider];
  req.user.markModified('additionalProvidersData');
  await req.user.save();
  return res.json(userResponse(req.user));
};
