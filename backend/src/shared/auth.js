function validateToken(req, res, next) {
  // Auth temporarily disabled for testing
  req.user = { preferred_username: "test@test.com", groups: [] };
  next();
}

function getGroups(req) {
  return req.user?.groups || [];
}

module.exports = { validateToken, getGroups };