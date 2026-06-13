import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { UserModule } from '../users/user.module';
import { KeyExchangeController } from './key-exchange.controller';
import { KeyExchangeService } from './key-exchange.service';
import { KeyExchange, KeyExchangeSchema } from './schemas/key-exchange.schema';
import { SecurityLogsModule } from '../security-logs/security-logs.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: KeyExchange.name, schema: KeyExchangeSchema },
    ]),
    UserModule,
    SecurityLogsModule,
  ],
  controllers: [KeyExchangeController],
  providers: [KeyExchangeService],
  exports: [KeyExchangeService],
})
export class KeyExchangeModule {}
