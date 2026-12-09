
import { Global, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { PermissionsController } from './permissions.controller.js';
import { PermissionsService } from './permissions.service.js';
import { Permission } from './entities/permission.entity.js';
import { RolePermission } from './entities/role-permission.entity.js';

import { CaslModule } from '../casl/casl.module.js';
import { PermissionsGuard } from '../common/guards/permissions.guard.js';

@Global()
@Module({
  imports: [
    TypeOrmModule.forFeature([
      Permission,
      RolePermission,
    ]),
    CaslModule,
  ],
  controllers: [PermissionsController],
  providers: [
    PermissionsService,
    PermissionsGuard,
  ],
  exports: [
    PermissionsService,
    PermissionsGuard,
  ],
})
export class PermissionsModule {}
