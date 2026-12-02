import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { sanitizeUser } from '../middleware/authMiddleware.js';

const getJwtSecret = () => process.env.JWT_SECRET || 'nutricart_dev_secret_key_2026';

const getCookieOptions = () => {
  const isProd = process.env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
  };
};

const issueAuthResponse = (res, userDoc, statusCode = 200) => {
  const safeUser = sanitizeUser(userDoc);
  const token = jwt.sign(
    { id: String(safeUser._id), role: safeUser.role },
    getJwtSecret(),
    { expiresIn: '7d' }
  );

  res.cookie('token', token, {
    ...getCookieOptions(),
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  return res.status(statusCode).json({
    user: safeUser,
    token,
  });
};

export async function register(req, res, next) {
  try {
    const {
      name,
      email,
      password,
      dietaryPreferences = [],
      defaultDailyProteinTarget = 90,
    } = req.body || {};

    if (!String(name || '').trim() || !String(email || '').trim() || !password) {
      return res.status(400).json({ error: 'Name, email, and password are required.' });
    }
    if (String(password).length < 4) {
      return res.status(400).json({ error: 'Password must be at least 4 characters.' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    const passwordHash = await bcrypt.hash(String(password), 10);
    const createdUser = await User.create({
      name: String(name).trim(),
      email: normalizedEmail,
      passwordHash,
      role: 'shopper',
      dietaryPreferences: Array.isArray(dietaryPreferences) ? dietaryPreferences : [],
      defaultDailyProteinTarget: Number(defaultDailyProteinTarget) || 90,
    });

    return issueAuthResponse(res, createdUser, 201);
  } catch (err) {
    return next(err);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const passwordMatch = await bcrypt.compare(String(password), user.passwordHash);
    if (!passwordMatch) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    return issueAuthResponse(res, user, 200);
  } catch (err) {
    return next(err);
  }
}

export async function demoLogin(req, res, next) {
  try {
    const { role } = req.body || {};
    if (role !== 'shopper' && role !== 'admin') {
      return res.status(400).json({ error: 'Role must be "shopper" or "admin".' });
    }

    const targetEmail = role === 'admin' ? 'admin@nutricart.app' : 'demo@nutricart.app';
    const demoUser = await User.findOne({ email: targetEmail });
    if (!demoUser) {
      return res.status(404).json({ error: `Demo account (${targetEmail}) not found. Run npm run seed.` });
    }

    return issueAuthResponse(res, demoUser, 200);
  } catch (err) {
    return next(err);
  }
}

export async function getMe(req, res) {
  return res.json({ user: req.user });
}

export async function logout(req, res) {
  res.clearCookie('token', getCookieOptions());
  return res.json({ message: 'Logged out' });
}
