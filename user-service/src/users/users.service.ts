import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { ResourceNotFoundException } from '../common/exceptions/resource-not-found.exception';
import { CreateUserDto, UserRole } from './dto/create-user.dto';
import { LoginDto } from './dto/login.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { UserResponseDto } from './dto/user-response.dto';

export interface User {
  id: number;
  name: string;
  email: string;
  password: string;
  role: string;
  createdAt: Date;
}

@Injectable()
export class UsersService {
  private users: User[] = [
    {
      id: 1,
      name: 'Administrator',
      email: 'admin@example.com',
      password: 'admin12345',
      role: UserRole.ADMIN,
      createdAt: new Date(),
    },
  ];
  private nextId = 2;

  findAll(): UserResponseDto[] {
    return this.users.map((user) => this.toResponse(user));
  }

  findOne(id: number): UserResponseDto {
    return this.toResponse(this.users[this.indexOf(id)]);
  }

  create(dto: CreateUserDto): UserResponseDto {
    this.ensureEmailUnique(dto.email);
    const user: User = {
      id: this.nextId++,
      name: dto.name,
      email: dto.email,
      password: dto.password, // simulasi, seharusnya di-hash
      role: dto.role ?? UserRole.USER,
      createdAt: new Date(),
    };
    this.users.push(user);
    return this.toResponse(user);
  }

  update(id: number, dto: UpdateUserDto): UserResponseDto {
    const index = this.indexOf(id);
    if (dto.email) this.ensureEmailUnique(dto.email, id);
    // buang field kosong agar data lama tidak tertimpa
    const changes = Object.fromEntries(
      Object.entries(dto).filter(([, v]) => v !== undefined && v !== null),
    );
    this.users[index] = { ...this.users[index], ...changes };
    return this.toResponse(this.users[index]);
  }

  remove(id: number): void {
    this.users.splice(this.indexOf(id), 1);
  }

  login(dto: LoginDto) {
    const user = this.users.find(
      (u) => u.email === dto.email && u.password === dto.password,
    );
    if (!user) throw new UnauthorizedException('Email atau password salah');
    const token = Buffer.from(`${user.id}:${user.role}:${Date.now()}`).toString(
      'base64',
    );
    return { token, user: this.toResponse(user) };
  }

  private indexOf(id: number): number {
    const index = this.users.findIndex((u) => u.id === id);
    if (index === -1) throw new ResourceNotFoundException('User', id);
    return index;
  }

  private ensureEmailUnique(email: string, exceptId?: number): void {
    if (this.users.some((u) => u.email === email && u.id !== exceptId)) {
      throw new ConflictException('Email sudah terdaftar');
    }
  }

  private toResponse(user: User): UserResponseDto {
    return plainToInstance(UserResponseDto, user, {
      excludeExtraneousValues: true,
    });
  }
}
