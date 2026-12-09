import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Post, UseGuards } from '@nestjs/common';
import { BookAuthorsService } from './book-authors.service.js';
import { CreateBookAuthorDto } from './dto/create-book-author.dto.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { PermissionsGuard } from '../common/guards/permissions.guard.js';
import { RequirePermissions } from '../common/decorators/permissions.decorator.js';

@Controller('book-authors')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class BookAuthorsController {
    constructor(private readonly bookAuthorsService: BookAuthorsService) {}

    @Get()
    @RequirePermissions({ action: 'read', subject: 'BookAuthor' })
    findAll() {
        return this.bookAuthorsService.findAll();
    }

    @Post()
    @RequirePermissions({ action: 'create', subject: 'BookAuthor' })
    create(@Body() dto: CreateBookAuthorDto) {
        return this.bookAuthorsService.create(dto);
    }

    @Delete(':bookId/:authorId')
    @RequirePermissions({ action: 'delete', subject: 'BookAuthor' })
    remove(
        @Param('bookId', ParseUUIDPipe) bookId: string,
        @Param('authorId', ParseUUIDPipe) authorId: string,
    ) {
        return this.bookAuthorsService.remove(bookId, authorId);
    }
}