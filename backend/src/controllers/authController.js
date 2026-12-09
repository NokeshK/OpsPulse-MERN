import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User, DEFAULT_USER_ROLE } from '../models/User.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import { sendSuccess } from '../utils/response.js';

/**
 * Password hash used only to perform a constant-cost comparison when the
 * email is unknown, so response timing does not reveal whether an account
 * exists (mitigates user enumeration via timing).
 */
const DUMMY_PASSWORD_HASH = bcrypt.hashSync('opspulse-dummy-password', 10);

function signToken(user) {
  return jwt.sign(
    { sub: user._id.toString(), role: user.role, email: user.email },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn, algorithm: 'HS256' }
  );
}

export const register = asyncHandler(async (req, res) => {
  // The role is assigned server-side and never taken from client input, so a
  // caller cannot self-escalate (e.g. register as an admin or engineer).
  const { name, email, password } = req.body;

  const existing = await User.findOne({ email });
  if (existing) {
    throw new AppError('An account with this email already exists', 409, 'EMAIL_IN_USE');
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({
    name,
    email,
    passwordHash,
    role: DEFAULT_USER_ROLE,
  });
  const token = signToken(user);

  sendSuccess(res, { user: user.toJSON(), token }, 201);
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user) {
    // Perform a dummy comparison so unknown-email responses take a similar
    // amount of time as wrong-password responses.
    await bcrypt.compare(password, DUMMY_PASSWORD_HASH);
    throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
  }

  const isValid = await user.verifyPassword(password);
  if (!isValid) {
    throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
  }

  const token = signToken(user);

  sendSuccess(res, { user: user.toJSON(), token });
});

export const getCurrentUser = asyncHandler(async (req, res) => {
  sendSuccess(res, { user: req.user.toJSON() });
});
