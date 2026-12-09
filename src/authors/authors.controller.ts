import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Post, Put, UseGuards } from '@nestjs/common';
import { AuthorsService } from './authors.service.js';
import { CreateAuthorDto } from './dto/create-author.dto.js';
import { UpdateAuthorDto } from './dto/update-author.dto.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { PermissionsGuard } from '../common/guards/permissions.guard.js';
import { RequirePermissions } from '../common/decorators/permissions.decorator.js';
import { Public } from '../common/decorators/public.decorator.js';

@Controller('authors')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class AuthorsController {
    constructor(private readonly authorsService: AuthorsService) {}

    @Get()
    @Public()
    findAll() {
        return this.authorsService.findAll();
    }

    @Get(':id')
    @Public()
    findById(@Param('id', ParseUUIDPipe) id: string) {
        return this.authorsService.findById(id);
    }

    @Post()
    @RequirePermissions({ action: 'create', subject: 'Author' })
    create(@Body() dto: CreateAuthorDto) {
        return this.authorsService.create(dto);
    }

    @Put(':id')
    @RequirePermissions({ action: 'update', subject: 'Author' })
    update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateAuthorDto) {
        return this.authorsService.update(id, dto);
    }

    @Delete(':id')
    @RequirePermissions({ action: 'delete', subject: 'Author' })
    remove(@Param('id', ParseUUIDPipe) id: string) {
        return this.authorsService.remove(id);
    }
}