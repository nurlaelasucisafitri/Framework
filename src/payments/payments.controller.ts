import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post, UseGuards } from '@nestjs/common';
import { PaymentsService } from './payments.service.js';
import { CreatePaymentDto } from './dto/create-payment.dto.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { PermissionsGuard } from '../common/guards/permissions.guard.js';
import { RequirePermissions } from '../common/decorators/permissions.decorator.js';

@Controller('payments')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class PaymentsController {
    constructor(private readonly paymentsService: PaymentsService) {}

    @Get()
    @RequirePermissions({ action: 'read', subject: 'Payment' })
    findAll() {
        return this.paymentsService.findAll();
    }

    @Get(':id')
    @RequirePermissions({ action: 'read', subject: 'Payment' })
    findById(@Param('id', ParseUUIDPipe) id: string) {
        return this.paymentsService.findById(id);
    }

    @Post()
    @RequirePermissions({ action: 'create', subject: 'Payment' })
    create(@Body() dto: CreatePaymentDto) {
        return this.paymentsService.create(dto);
    }

    @Patch(':id/confirm')
    @RequirePermissions({ action: 'update', subject: 'Payment' })
    confirm(@Param('id', ParseUUIDPipe) id: string) {
        return this.paymentsService.confirm(id);
    }

    @Delete(':id')
    @RequirePermissions({ action: 'delete', subject: 'Payment' })
    remove(@Param('id', ParseUUIDPipe) id: string) {
        return this.paymentsService.remove(id);
    }
}