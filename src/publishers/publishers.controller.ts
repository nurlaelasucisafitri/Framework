import { Body, Controller, Delete, Get, Param, Post, Put, UseGuards } from '@nestjs/common';
import { PublishersService } from './publishers.service.js';
import { CreatePublisherDto } from './dto/create-publisher.dto.js';
import { UpdatePublisherDto } from './dto/update-publisher.dto.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { PermissionsGuard } from '../common/guards/permissions.guard.js';
import { RequirePermissions } from '../common/decorators/permissions.decorator.js';
import { Public } from '../common/decorators/public.decorator.js';

@Controller('publishers')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class PublishersController {
    constructor(private readonly publishersService: PublishersService) {}

    @Get()
    @Public()
    getPublishers() {
        return this.publishersService.findAll();
    }

    @Get(':id')
    @Public()
    getPublisherById(@Param('id') id: string) {
        return this.publishersService.findById(id);
    }

    @Post()
    @RequirePermissions({ action: 'create', subject: 'Publisher' })
    createPublisher(@Body() createPublisherDto: CreatePublisherDto) {
        return this.publishersService.create(createPublisherDto);
    }

    @Put(':id')
    @RequirePermissions({ action: 'update', subject: 'Publisher' })
    updatePublisher(@Param('id') id: string, @Body() updatePublisherDto: UpdatePublisherDto) {
        return this.publishersService.update(id, updatePublisherDto);
    }

    @Delete(':id')
    @RequirePermissions({ action: 'delete', subject: 'Publisher' })
    deletePublisher(@Param('id') id: string) {
        return this.publishersService.remove(id);
    }
}