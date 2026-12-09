import type { Request } from 'express';
import type { User } from '../../users/entities/user.entity.js';
import type { AppAbility } from '../../casl/casl-ability.factory.js';

export type AuthRequest = Request & { user: User; ability: AppAbility };