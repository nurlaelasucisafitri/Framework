import { Controller, Get, Param, Post, Put, Delete, Body, ParseUUIDPipe, Req, UseGuards } from '@nestjs/common';
import { BooksService } from './books.service.js';
import { CreateBookDto } from './dto/create-book dto.js';
import { UpdateBookDto } from './dto/update-book.dto.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { PermissionsGuard } from '../common/guards/permissions.guard.js';
import { Public } from '../common/decorators/public.decorator.js';
import { RequirePermissions } from '../common/decorators/permissions.decorator.js';
import type { AuthRequest } from '../common/types/auth-request.type.js';

// JwtAuthGuard  -> belum login = 401
// PermissionsGuard -> login tapi tidak punya izin = 403
@Controller('books')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class BooksController {
    constructor(private readonly booksService: BooksService) {}

    // katalog buku dapat dilihat tanpa login
    // menampilkan semua buku
    @Get()
    @Public()
    getbooks() {
        return this.booksService.findAll();
    }

    // menambahkan data buku baru
    @Post()
    @RequirePermissions({ action: 'create', subject: 'Book' })
    createbook(@Body() createBookDto: CreateBookDto, @Req() req: AuthRequest) {
        return this.booksService.create(createBookDto, req.user.id);
    }

    // menampilkan data buku berdasarkan id
    @Get(':id')
    @Public()
    getBookById(@Param('id', ParseUUIDPipe) id: string) {
        return this.booksService.findById(id);
    }

    // update data buku berdasarkan id (ABAC dicek di service per data)
    @Put(':id')
    @RequirePermissions({ action: 'update', subject: 'Book' })
    updateBook(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() updateBookDto: UpdateBookDto,
        @Req() req: AuthRequest,
    ) {
        return this.booksService.update(id, updateBookDto, req.ability);
    }

    // menghapus data buku berdasarkan id (ABAC dicek di service per data)
    @Delete(':id')
    @RequirePermissions({ action: 'delete', subject: 'Book' })
    deleteBook(@Param('id', ParseUUIDPipe) id: string, @Req() req: AuthRequest) {
        return this.booksService.remove(id, req.ability);
    }
}