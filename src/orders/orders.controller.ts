import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post, UseGuards } from '@nestjs/common';
import { OrdersService } from './orders.service.js';
import { CreateOrderDto } from './dto/create-order.dto.js';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { PermissionsGuard } from '../common/guards/permissions.guard.js';
import { RequirePermissions } from '../common/decorators/permissions.decorator.js';

@Controller('orders')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class OrdersController {
    constructor(private readonly ordersService: OrdersService) {}

    @Get()
    @RequirePermissions({ action: 'read', subject: 'Order' })
    findAll() {
        return this.ordersService.findAll();
    }

    @Get(':id')
    @RequirePermissions({ action: 'read', subject: 'Order' })
    findById(@Param('id', ParseUUIDPipe) id: string) {
        return this.ordersService.findById(id);
    }

    @Post()
    @RequirePermissions({ action: 'create', subject: 'Order' })
    create(@Body() dto: CreateOrderDto) {
        return this.ordersService.create(dto);
    }

    @Patch(':id/status')
    @RequirePermissions({ action: 'update', subject: 'Order' })
    updateStatus(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateOrderStatusDto) {
        return this.ordersService.updateStatus(id, dto);
    }

    @Delete(':id')
    @RequirePermissions({ action: 'delete', subject: 'Order' })
    remove(@Param('id', ParseUUIDPipe) id: string) {
        return this.ordersService.remove(id);
    }
}