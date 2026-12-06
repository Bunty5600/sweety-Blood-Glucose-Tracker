const jwt = require('jsonwebtoken');

function requireAuth(req, res, next) {
  const authorization = req.get('Authorization');

  if (!authorization) {
    return res.status(401).json({ error: 'Please log in to continue.' });
  }

  const match = authorization.match(/^Bearer\s+(.+)$/i);

  if (!match) {
    return res
      .status(401)
      .json({ error: 'Your session is invalid or expired.' });
  }

  try {
    const payload = jwt.verify(match[1], process.env.JWT_SECRET);

    if (typeof payload.sub !== 'string' || payload.sub.length === 0) {
      return res
        .status(401)
        .json({ error: 'Your session is invalid or expired.' });
    }

    req.userId = payload.sub;
    return next();
  } catch (error) {
    return res
      .status(401)
      .json({ error: 'Your session is invalid or expired.' });
  }
}

module.exports = { requireAuth };
