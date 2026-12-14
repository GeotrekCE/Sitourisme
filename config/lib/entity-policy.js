'use strict';

function allowRoles(allowedRoles) {
  return (req, res, next) => {
    const roles = Array.isArray(req.user?.roles) ? req.user.roles : ['guest'];
    if (roles.some(role => allowedRoles.includes(role))) return next();

    res.status(403).json({ message: 'User is not authorized' });
  };
}

module.exports = {
  signedIn: allowRoles(['admin', 'user']),
  automation: allowRoles(['admin', 'user', 'guest'])
};
