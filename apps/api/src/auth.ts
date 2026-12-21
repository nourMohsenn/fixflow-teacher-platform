import type { NextFunction, Request, RequestHandler, Response } from 'express';
import jwt from 'jsonwebtoken';
import type { UserRole } from '@fixflow/shared';

export interface AuthTokenPayload {
  userId: string;
  tenantId: string;
  role: UserRole;
  name: string;
  phone: string;
}

export interface AuthedRequest extends Request {
  auth?: AuthTokenPayload;
}

const JWT_SECRET = process.env.JWT_SECRET ?? 'fixflow-demo-secret-change-in-production';
export const AUTH_COOKIE_NAME = 'ff_token';

export function signAuthToken(payload: AuthTokenPayload): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '7d' });
}

export function verifyAuthToken(token: string): AuthTokenPayload | null {
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    if (typeof decoded !== 'object' || decoded === null) return null;
    const data = decoded as Partial<AuthTokenPayload>;
    if (!data.userId || !data.tenantId || !data.role) return null;
    return {
      userId: data.userId,
      tenantId: data.tenantId,
      role: data.role,
      name: data.name ?? '',
      phone: data.phone ?? '',
    };
  } catch {
    return null;
  }
}

export function extractToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) {
    const token = header.slice('Bearer '.length).trim();
    if (token) return token;
  }
  const cookies = req.cookies as Record<string, string> | undefined;
  if (cookies && typeof cookies[AUTH_COOKIE_NAME] === 'string' && cookies[AUTH_COOKIE_NAME]) {
    return cookies[AUTH_COOKIE_NAME];
  }
  return null;
}

export const optionalAuth: RequestHandler = (req: AuthedRequest, _res, next) => {
  const token = extractToken(req);
  if (token) {
    const payload = verifyAuthToken(token);
    if (payload) {
      req.auth = payload;
    }
  }
  next();
};

export const requireAuth: RequestHandler = (req: AuthedRequest, res, next) => {
  const token = extractToken(req);
  if (!token) {
    res.status(401).json({ error: 'يرجى تسجيل الدخول أولاً' });
    return;
  }
  const payload = verifyAuthToken(token);
  if (!payload) {
    res.status(401).json({ error: 'انتهت صلاحية الجلسة، يرجى تسجيل الدخول مجدداً' });
    return;
  }
  req.auth = payload;
  next();
};

export function requireRoles(...roles: UserRole[]): RequestHandler {
  return (req: AuthedRequest, res: Response, next: NextFunction) => {
    if (!req.auth) {
      res.status(401).json({ error: 'يرجى تسجيل الدخول أولاً' });
      return;
    }
    if (!roles.includes(req.auth.role)) {
      res.status(403).json({ error: 'ليس لديك صلاحية للوصول إلى هذه الصفحة' });
      return;
    }
    next();
  };
}

function cookieOptions() {
  const isProd = process.env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    sameSite: (isProd ? 'none' : 'lax') as 'none' | 'lax',
    secure: isProd,
    path: '/',
  };
}

export function setAuthCookie(res: Response, token: string): void {
  res.cookie(AUTH_COOKIE_NAME, token, {
    ...cookieOptions(),
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

export function clearAuthCookie(res: Response): void {
  res.clearCookie(AUTH_COOKIE_NAME, cookieOptions());
}

export function paramStr(val: string | string[] | undefined): string {
  if (Array.isArray(val)) return val[0] ?? '';
  return val ?? '';
}

export function queryStr(val: unknown): string | undefined {
  if (typeof val === 'string') return val;
  if (Array.isArray(val) && typeof val[0] === 'string') return val[0];
  return undefined;
}

export function asyncHandler(
  fn: (req: AuthedRequest, res: Response, next: NextFunction) => Promise<void>,
): RequestHandler {
  return (req, res, next) => {
    fn(req as AuthedRequest, res, next).catch(next);
  };
}
