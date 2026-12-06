const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const prisma = require('../config/db');
const { loginSchema, registerSchema } = require('../validators/authValidators');

const SALT_ROUNDS = 10;
const DUMMY_PASSWORD_HASH =
  '$2b$10$l8N0UHGtikYSkbxj2sVUDuHKIPDqRSh5FFPpttjPI6cEDGJbP6X2W';

function createToken(userId) {
  return jwt.sign({ sub: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN,
  });
}

function publicUser(user) {
  return { id: user.id, name: user.name, email: user.email };
}

function validationError(res, result) {
  return res.status(400).json({ error: result.error.issues[0].message });
}

async function register(req, res, next) {
  const result = registerSchema.safeParse(req.body);

  if (!result.success) {
    return validationError(res, result);
  }

  const { name, email, password } = result.data;

  try {
    const existingUser = await prisma.user.findUnique({ where: { email } });

    if (existingUser) {
      return res
        .status(409)
        .json({ error: 'An account with this email already exists.' });
    }

    const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);
    let user;

    try {
      user = await prisma.user.create({
        data: { name, email, password: hashedPassword },
        select: { id: true, name: true, email: true },
      });
    } catch (error) {
      if (error.code === 'P2002') {
        return res
          .status(409)
          .json({ error: 'An account with this email already exists.' });
      }

      throw error;
    }

    return res.status(201).json({
      user,
      token: createToken(user.id),
    });
  } catch (error) {
    return next(error);
  }
}

async function login(req, res, next) {
  const result = loginSchema.safeParse(req.body);

  if (!result.success) {
    return validationError(res, result);
  }

  const { email, password } = result.data;

  try {
    const user = await prisma.user.findUnique({ where: { email } });
    const passwordMatches = await bcrypt.compare(
      password,
      user ? user.password : DUMMY_PASSWORD_HASH,
    );

    if (!user || !passwordMatches) {
      return res
        .status(401)
        .json({ error: 'Invalid email or password.' });
    }

    return res.status(200).json({
      user: publicUser(user),
      token: createToken(user.id),
    });
  } catch (error) {
    return next(error);
  }
}

async function me(req, res, next) {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.userId },
      select: { id: true, name: true, email: true },
    });

    if (!user) {
      return res
        .status(401)
        .json({ error: 'Your session is invalid or expired.' });
    }

    return res.status(200).json({ user });
  } catch (error) {
    return next(error);
  }
}

module.exports = { register, login, me };
