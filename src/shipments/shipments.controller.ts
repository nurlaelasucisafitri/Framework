import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post, UseGuards } from '@nestjs/common';
import { ShipmentsService } from './shipments.service.js';
import { CreateShipmentDto } from './dto/create-shipment.dto.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { PermissionsGuard } from '../common/guards/permissions.guard.js';
import { RequirePermissions } from '../common/decorators/permissions.decorator.js';

@Controller('shipments')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class ShipmentsController {
    constructor(private readonly shipmentsService: ShipmentsService) {}

    @Get()
    @RequirePermissions({ action: 'read', subject: 'Shipment' })
    findAll() {
        return this.shipmentsService.findAll();
    }

    @Get(':id')
    @RequirePermissions({ action: 'read', subject: 'Shipment' })
    findById(@Param('id', ParseUUIDPipe) id: string) {
        return this.shipmentsService.findById(id);
    }

    @Post()
    @RequirePermissions({ action: 'create', subject: 'Shipment' })
    create(@Body() dto: CreateShipmentDto) {
        return this.shipmentsService.create(dto);
    }

    @Patch(':id/ship')
    @RequirePermissions({ action: 'update', subject: 'Shipment' })
    markShipped(@Param('id', ParseUUIDPipe) id: string) {
        return this.shipmentsService.markShipped(id);
    }

    @Patch(':id/deliver')
    @RequirePermissions({ action: 'update', subject: 'Shipment' })
    markDelivered(@Param('id', ParseUUIDPipe) id: string) {
        return this.shipmentsService.markDelivered(id);
    }

    @Delete(':id')
    @RequirePermissions({ action: 'delete', subject: 'Shipment' })
    remove(@Param('id', ParseUUIDPipe) id: string) {
        return this.shipmentsService.remove(id);
    }
}