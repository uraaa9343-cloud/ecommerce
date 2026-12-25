import {
  Injectable, Logger, HttpException,
  ServiceUnavailableException, GatewayTimeoutException, BadGatewayException,
} from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { AxiosError } from 'axios';

export interface UserData { id: number; name: string; email: string; role: string; }

@Injectable()
export class UserClientService {
  private readonly logger = new Logger(UserClientService.name);
  private readonly cache = new Map<number, UserData>();

  constructor(private readonly httpService: HttpService) {}

  async findUserById(userId: number): Promise<UserData | null> {
    for (let attempt = 1; ; attempt++) {
      const start = Date.now();
      try {
        this.logger.log(`REQUEST GET /users/${userId} (percobaan ${attempt})`);
        const res = await firstValueFrom(this.httpService.get<UserData>(`/users/${userId}`));
        this.logger.log(`RESPONSE ${res.status} (${Date.now() - start} ms)`);
        this.cache.set(userId, res.data);
        return res.data;
      } catch (error) {
        const err = error as AxiosError;
        if (err.response?.status === 404) {
          this.logger.warn(`User ${userId} tidak ditemukan (404)`);
          return null;
        }
        if (err.code === 'ECONNREFUSED' && attempt < 3) {
          this.logger.warn(`Koneksi gagal, coba lagi (${attempt}/3)`);
          await new Promise((r) => setTimeout(r, 500));
          continue;
        }
        throw this.toHttpException(err);
      }
    }
  }

  async findUserWithFallback(userId: number): Promise<UserData | null> {
    try {
      return await this.findUserById(userId);
    } catch {
      this.logger.warn(`Fallback: memakai cache untuk user ${userId}`);
      return this.cache.get(userId) ?? null;
    }
  }

  async validateUserExists(userId: number): Promise<boolean> {
    return (await this.findUserById(userId)) !== null;
  }

  async isHealthy(): Promise<boolean> {
    try {
      await firstValueFrom(this.httpService.get('/users/1', { validateStatus: (s) => s < 500 }));
      return true;
    } catch {
      return false;
    }
  }

  private toHttpException(err: AxiosError): HttpException {
    this.logger.error(`Gagal memanggil User Service: ${err.code ?? err.message}`);
    if (err.code === 'ECONNREFUSED') return new ServiceUnavailableException('User Service sedang tidak tersedia');
    if (err.code === 'ECONNABORTED') return new GatewayTimeoutException('User Service timeout');
    return new BadGatewayException('Gagal berkomunikasi dengan User Service');
  }
}