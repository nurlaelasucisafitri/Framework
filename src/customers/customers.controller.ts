import { Body, Controller, Delete, Get, Param, Post, Put, UseGuards } from '@nestjs/common';
import { CustomersService } from './customers.service.js';
import { CreateCustomerDto } from './dto/create-customer.dto.js';
import { UpdateCustomerDto } from './dto/update-customer.dto.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { PermissionsGuard } from '../common/guards/permissions.guard.js';
import { RequirePermissions } from '../common/decorators/permissions.decorator.js';

@Controller('customers')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class CustomersController {
    constructor(private readonly customersService: CustomersService) {}

    @Get()
    @RequirePermissions({ action: 'read', subject: 'Customer' })
    getCustomers() {
        return this.customersService.findAll();
    }

    @Get(':id')
    @RequirePermissions({ action: 'read', subject: 'Customer' })
    getCustomerById(@Param('id') id: string) {
        return this.customersService.findById(id);
    }

    @Post()
    @RequirePermissions({ action: 'create', subject: 'Customer' })
    createCustomer(@Body() createCustomerDto: CreateCustomerDto) {
        return this.customersService.create(createCustomerDto);
    }

    @Put(':id')
    @RequirePermissions({ action: 'update', subject: 'Customer' })
    updateCustomer(@Param('id') id: string, @Body() updateCustomerDto: UpdateCustomerDto) {
        return this.customersService.update(id, updateCustomerDto);
    }

    @Delete(':id')
    @RequirePermissions({ action: 'delete', subject: 'Customer' })
    deleteCustomer(@Param('id') id: string) {
        return this.customersService.remove(id);
    }
}