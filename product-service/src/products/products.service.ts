import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { ProductResponseDto } from './dto/product-response.dto';
import { UserClientService } from '../user-client/user-client.service';

export interface Product {
  id: number; name: string; slug: string; price: number; stock: number;
  description?: string; createdBy: number; createdAt: Date;
}

@Injectable()
export class ProductsService {
  private products: Product[] = [
    { id: 1, name: 'Laptop', slug: 'laptop', price: 15000000, stock: 10,
      description: 'Laptop gaming', createdBy: 1, createdAt: new Date() },
  ];
  private nextId = 2;

  constructor(private readonly userClientService: UserClientService) {}

  findAll() {
    return Promise.all(this.products.map((p) => this.withUser(p)));
  }

  async findOne(id: number) {
    return this.withUser(this.getOrFail(id));
  }

  async create(dto: CreateProductDto) {
    if (!(await this.userClientService.validateUserExists(dto.createdBy))) {
      throw new BadRequestException(`User dengan ID ${dto.createdBy} tidak ditemukan`);
    }
    const product: Product = { id: this.nextId++, ...dto, createdAt: new Date() };
    this.products.push(product);
    return this.toDto(product);
  }

  update(id: number, dto: UpdateProductDto) {
    const product = this.getOrFail(id);
    Object.assign(product, dto);
    return this.toDto(product);
  }

  remove(id: number): void {
    this.products.splice(this.products.indexOf(this.getOrFail(id)), 1);
  }

  reduceStock(id: number, quantity: number) {
    const product = this.getOrFail(id);
    if (product.stock < quantity) {
      throw new BadRequestException(`Stok tidak cukup, tersisa ${product.stock}`);
    }
    product.stock -= quantity;
    return product;
  }

  private getOrFail(id: number): Product {
    const product = this.products.find((p) => p.id === id);
    if (!product) throw new NotFoundException(`Produk dengan ID ${id} tidak ditemukan`);
    return product;
  }

  private toDto(product: Product) {
    return plainToInstance(ProductResponseDto, product, { excludeExtraneousValues: true });
  }

  private async withUser(product: Product) {
    const createdByUser = await this.userClientService.findUserWithFallback(product.createdBy);
    return { ...this.toDto(product), createdByUser };
  }
}