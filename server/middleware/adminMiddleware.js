import { protect, authorize } from './auth.js';

export const protectAdmin = [protect, authorize('admin')];
