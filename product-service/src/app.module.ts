import { Module } from '@nestjs/common';
import { ProductsModule } from './products/products.module';
import { UserClientModule } from './user-client/user-client.module';

@Module({ imports: [ProductsModule, UserClientModule] })
export class AppModule {}
