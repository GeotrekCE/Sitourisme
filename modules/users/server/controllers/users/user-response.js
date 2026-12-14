'use strict';

module.exports = function userResponse(user) {
  if (!user) return null;

  return {
    _id: user.id,
    username: user.username,
    firstName: user.firstName,
    lastName: user.lastName,
    displayName: user.displayName,
    email: user.email,
    profileImageURL: user.profileImageURL,
    provider: user.provider,
    roles: user.roles
  };
};
