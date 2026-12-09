import { CanActivate, ExecutionContext, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator.js';
import { PERMISSIONS_KEY } from '../decorators/permissions.decorator.js';
import type { RequiredPermission } from '../decorators/permissions.decorator.js';
import { PermissionsService } from '../../permissions/permissions.service.js';
import { CaslAbilityFactory } from '../../casl/casl-ability.factory.js';
import type { AuthRequest } from '../types/auth-request.type.js';

// Dipakai SETELAH JwtAuthGuard. Permission dibaca dari database di setiap request,
// jadi perubahan role/permission langsung berlaku tanpa login ulang.
@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly permissionsService: PermissionsService,
    private readonly abilityFactory: CaslAbilityFactory,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const required = this.reflector.getAllAndOverride<RequiredPermission[]>(PERMISSIONS_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    const request = context.switchToHttp().getRequest<AuthRequest>();
    if (!request.user) throw new UnauthorizedException('Silakan login terlebih dahulu');

    const permissions = await this.permissionsService.findByUserId(request.user.id);
    const ability = this.abilityFactory.createForUser(request.user, permissions);
    request.ability = ability; // dipakai service untuk cek ABAC per-data

    if (!required || required.length === 0) return true;

    const ok = required.every((r) => ability.can(r.action, r.subject));
    if (!ok) throw new ForbiddenException('Anda tidak memiliki izin untuk aksi ini');
    return true;
  }
}