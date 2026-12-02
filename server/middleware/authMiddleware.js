import jwt from 'jsonwebtoken';
import User from '../models/User.js';

const getJwtSecret = () => process.env.JWT_SECRET || 'nutricart_dev_secret_key_2026';

export const sanitizeUser = (user) => {
  if (!user) return null;
  const plain = typeof user.toObject === 'function' ? user.toObject() : { ...user };
  const { passwordHash: _removed, ...safeUser } = plain;
  return safeUser;
};

export async function protect(req, res, next) {
  try {
    let token = req.cookies?.token || null;

    if (!token && req.headers.authorization?.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return res.status(401).json({ error: 'Not authorized, token missing.' });
    }

    const decoded = jwt.verify(token, getJwtSecret());
    const userId = decoded.id || decoded.userId;
    const user = await User.findById(userId).select('-passwordHash').lean();

    if (!user) {
      return res.status(401).json({ error: 'Not authorized, user not found.' });
    }

    req.user = user;
    return next();
  } catch {
    return res.status(401).json({ error: 'Not authorized, token invalid.' });
  }
}

export function requireAdmin(req, res, next) {
  if (req.user?.role !== 'admin') {
    return res.status(403).json({ error: 'Forbidden: admin access required.' });
  }
  return next();
}
