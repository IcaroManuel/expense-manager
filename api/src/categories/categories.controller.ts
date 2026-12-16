import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { choice, objectBody, text } from '../common/input';
import { CategoriesService } from './categories.service';

const categoryTypes = ['INCOME', 'EXPENSE'] as const;

@Controller('api/categories')
@UseGuards(JwtAuthGuard)
export class CategoriesController {
  constructor(private readonly categoriesService: CategoriesService) {}

  @Get()
  listCategories(@CurrentUser() user: { id: string }) {
    return this.categoriesService.list(user.id);
  }

  @Post()
  createCategory(@Body() body: unknown, @CurrentUser() user: { id: string }) {
    const payload = objectBody(body);
    return this.categoriesService.create(user.id, {
      name: text(payload.name, 'um nome'),
      type: choice(payload.type, 'Tipo de categoria', categoryTypes),
      icon:
        payload.icon === undefined || payload.icon === ''
          ? undefined
          : text(payload.icon, 'um ícone', 80),
    });
  }

  @Patch(':id')
  updateCategory(
    @Param('id') id: string,
    @Body() body: unknown,
    @CurrentUser() user: { id: string },
  ) {
    const payload = objectBody(body);
    const name =
      payload.name === undefined ? undefined : text(payload.name, 'um nome');
    const type =
      payload.type === undefined
        ? undefined
        : choice(payload.type, 'Tipo de categoria', categoryTypes);
    if (name === undefined && type === undefined)
      throw new BadRequestException('Informe o nome ou o tipo da categoria.');
    return this.categoriesService.update(user.id, id, { name, type });
  }

  @Delete(':id')
  deleteCategory(@Param('id') id: string, @CurrentUser() user: { id: string }) {
    return this.categoriesService.delete(user.id, id);
  }
}
