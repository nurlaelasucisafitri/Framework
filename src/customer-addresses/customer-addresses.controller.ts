import { Body, Controller, Delete, Get, Param, Post, Put, UseGuards } from '@nestjs/common';
import { CustomerAddressesService } from './customer-addresses.service.js';
import { CreateCustomerAddressDto } from './dto/create-customer-address.dto.js';
import { UpdateCustomerAddressDto } from './dto/update-customer-address.dto.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { PermissionsGuard } from '../common/guards/permissions.guard.js';
import { RequirePermissions } from '../common/decorators/permissions.decorator.js';

@Controller('customer-addresses')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class CustomerAddressesController {
    constructor(private readonly customerAddressesService: CustomerAddressesService) {}

    @Get()
    @RequirePermissions({ action: 'read', subject: 'CustomerAddress' })
    getAddresses() {
        return this.customerAddressesService.findAll();
    }

    @Get(':id')
    @RequirePermissions({ action: 'read', subject: 'CustomerAddress' })
    getAddressById(@Param('id') id: string) {
        return this.customerAddressesService.findById(id);
    }

    @Post()
    @RequirePermissions({ action: 'create', subject: 'CustomerAddress' })
    createAddress(@Body() createCustomerAddressDto: CreateCustomerAddressDto) {
        return this.customerAddressesService.create(createCustomerAddressDto);
    }

    @Put(':id')
    @RequirePermissions({ action: 'update', subject: 'CustomerAddress' })
    updateAddress(@Param('id') id: string, @Body() updateCustomerAddressDto: UpdateCustomerAddressDto) {
        return this.customerAddressesService.update(id, updateCustomerAddressDto);
    }

    @Delete(':id')
    @RequirePermissions({ action: 'delete', subject: 'CustomerAddress' })
    deleteAddress(@Param('id') id: string) {
        return this.customerAddressesService.remove(id);
    }
}