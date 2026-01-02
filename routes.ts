import { Role } from './types';

export const ROLE_HOME: Record<Role, string> = {
  [Role.ADMIN]: '/dashboard',
  [Role.OPERATOR]: '/dashboard',
  [Role.CUSTOMER]: '/customer/chat',
};

export const ROLE_ALLOWED_PREFIXES: Record<Role, string[]> = {
  [Role.ADMIN]: ['/dashboard', '/cases', '/ocr', '/ai', '/analytics', '/settings'],
  [Role.OPERATOR]: ['/dashboard', '/cases', '/ocr'],
  [Role.CUSTOMER]: ['/customer'],
};
