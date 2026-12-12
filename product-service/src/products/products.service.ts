import {
  BadRequestException,
  ConflictException,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { ResourceNotFoundException } from '../common/exceptions/resource-not-found.exception';
import { CreateProductDto } from './dto/create-product.dto';
import { ProductResponseDto } from './dto/product-response.dto';
import { QueryProductDto } from './dto/query-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';

export interface Product {
  id: number;
  name: string;
  slug: string;
  price: number;
  stock: number;
  description?: string;
  category?: string;
  createdAt: Date;
}

@Injectable()
export class ProductsService {
  private products: Product[] = [
    {
      id: 1,
      name: 'Laptop',
      slug: 'laptop',
      price: 15000000,
      stock: 10,
      description: 'Laptop gaming',
      category: 'electronics',
      createdAt: new Date(),
    },
  ];
  private nextId = 2;

  findAll(query: QueryProductDto): ProductResponseDto[] {
    const { category, minPrice } = query;
    return this.products
      .filter((p) => !category || p.category === category)
      .filter((p) => minPrice === undefined || p.price >= minPrice)
      .map((p) => this.toResponse(p));
  }

  findOne(id: number): ProductResponseDto {
    return this.toResponse(this.products[this.indexOf(id)]);
  }

  // komunikasi antar-service: cek user ke User Service
  async validateUser(userId: string): Promise<void> {
    if (!/^\d+$/.test(userId))
      throw new BadRequestException('x-user-id harus angka');
    const baseUrl = process.env.USER_SERVICE_URL ?? 'http://localhost:3001';
    let res: Response;
    try {
      res = await fetch(`${baseUrl}/users/${userId}`);
    } catch {
      throw new ServiceUnavailableException(
        'User Service tidak dapat dihubungi',
      );
    }
    if (!res.ok)
      throw new BadRequestException(`User dengan ID ${userId} tidak valid`);
  }

  create(dto: CreateProductDto): ProductResponseDto {
    this.ensureSlugUnique(dto.slug);
    const product: Product = {
      id: this.nextId++,
      ...dto,
      createdAt: new Date(),
    };
    this.products.push(product);
    return this.toResponse(product);
  }

  update(id: number, dto: UpdateProductDto): ProductResponseDto {
    const index = this.indexOf(id);
    if (dto.slug) this.ensureSlugUnique(dto.slug, id);
    const changes = Object.fromEntries(
      Object.entries(dto).filter(([, v]) => v !== undefined && v !== null),
    );
    this.products[index] = { ...this.products[index], ...changes };
    return this.toResponse(this.products[index]);
  }

  remove(id: number): void {
    this.products.splice(this.indexOf(id), 1);
  }

  private indexOf(id: number): number {
    const index = this.products.findIndex((p) => p.id === id);
    if (index === -1) throw new ResourceNotFoundException('Produk', id);
    return index;
  }

  private ensureSlugUnique(slug: string, exceptId?: number): void {
    if (this.products.some((p) => p.slug === slug && p.id !== exceptId)) {
      throw new ConflictException('Slug sudah digunakan');
    }
  }

  private toResponse(product: Product): ProductResponseDto {
    return plainToInstance(ProductResponseDto, product, {
      excludeExtraneousValues: true,
    });
  }
}
