import { SetMetadata } from '@nestjs/common';
import type { AppAction, AppSubject } from '../constants/rbac.constants.js';

export const PERMISSIONS_KEY = 'required_permissions';

export interface RequiredPermission {
  action: AppAction;
  subject: AppSubject;
}

// contoh: @RequirePermissions({ action: 'create', subject: 'Book' })
export const RequirePermissions = (...permissions: RequiredPermission[]) =>
  SetMetadata(PERMISSIONS_KEY, permissions);