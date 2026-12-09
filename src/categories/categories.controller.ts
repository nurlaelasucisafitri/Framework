import { Body, Controller, Delete, Get, Param, Post, Put, UseGuards } from '@nestjs/common';
import { CategoriesService } from './categories.service.js';
import { CreateCategoryDto } from './dto/create-category.dto.js';
import { UpdateCategoryDto } from './dto/update-category.dto.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { PermissionsGuard } from '../common/guards/permissions.guard.js';
import { RequirePermissions } from '../common/decorators/permissions.decorator.js';
import { Public } from '../common/decorators/public.decorator.js';

@Controller('categories')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class CategoriesController {
    constructor(private readonly categoriesService: CategoriesService) {}

    @Get()
    @Public()
    getCategories() {
        return this.categoriesService.findAll();
    }

    //data category bedasrkan id
    @Get(':id')
    @Public()
    getCategoryById(@Param('id') id: string) {
        return this.categoriesService.findById(id);
    }

    //menambahkan data category baru
    @Post()
    @RequirePermissions({ action: 'create', subject: 'Category' })
    createCategory(@Body() createCategoryDto: CreateCategoryDto) {
        return this.categoriesService.create(createCategoryDto);
    }

    // mengubah data category berdasarkan id
    @Put(':id')
    @RequirePermissions({ action: 'update', subject: 'Category' })
    updateCategory(@Param('id') id: string, @Body() updateCategoryDto: UpdateCategoryDto) {
        return this.categoriesService.update(id, updateCategoryDto);
    }

    //menghapus data category berdasarkan id
    @Delete(':id')
    @RequirePermissions({ action: 'delete', subject: 'Category' })
    deleteCategory(@Param('id') id: string) {
        return this.categoriesService.remove(id);
    }
}