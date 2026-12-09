import { Injectable, Logger } from '@nestjs/common';
import { AbilityBuilder, createMongoAbility } from '@casl/ability';
import type { MongoAbility } from '@casl/ability';
import { USER_ID_PLACEHOLDER } from '../common/constants/rbac.constants.js';
import type { Permission } from '../permissions/entities/permission.entity.js';
import type { User } from '../users/entities/user.entity.js';

export type AppAbility = MongoAbility<[string, any]>;

@Injectable()
export class CaslAbilityFactory {
  private readonly logger = new Logger(CaslAbilityFactory.name);

  // Bangun ability dari permission yang dibaca dari database.
  // Rule "boleh" dipasang dulu, rule "larangan" (inverted) terakhir agar menang.
  createForUser(user: Pick<User, 'id'>, permissions: Permission[]): AppAbility {
    const { can, cannot, build } = new AbilityBuilder<AppAbility>(createMongoAbility);

    const allowed = permissions.filter((p) => !p.inverted);
    const denied = permissions.filter((p) => p.inverted);

    for (const p of [...allowed, ...denied]) {
      const conditions = this.resolveConditions(p, user.id);
      if (conditions === null) continue; // condition tidak valid -> rule dilewati (fail closed)

      const rule = p.inverted ? cannot : can;
      if (conditions) rule(p.action, p.subject, conditions);
      else rule(p.action, p.subject);
    }

    return build();
  }

  // Ganti "$user.id" dengan id user yang login. Placeholder lain DITOLAK.
  // Return: undefined (tanpa condition), object (condition), null (rule dibuang).
  private resolveConditions(
    p: Permission,
    userId: string,
  ): Record<string, unknown> | undefined | null {
    if (!p.conditions || Object.keys(p.conditions).length === 0) return undefined;

    const result: Record<string, unknown> = {};
    for (const [field, value] of Object.entries(p.conditions)) {
      if (typeof value === 'string' && value.startsWith('$')) {
        if (value !== USER_ID_PLACEHOLDER) {
          this.logger.warn(`Permission ${p.id}: placeholder "${value}" tidak didukung, rule dilewati`);
          return null;
        }
        result[field] = userId;
      } else if (['string', 'number', 'boolean'].includes(typeof value)) {
        result[field] = value;
      } else {
        this.logger.warn(`Permission ${p.id}: tipe condition "${field}" tidak didukung, rule dilewati`);
        return null;
      }
    }
    return result;
  }
}