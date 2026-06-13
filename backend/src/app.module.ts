import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './auth/auth.module';
import { DatabaseModule } from './database/database.module';
import { KeyExchangeModule } from './key-exchange/key-exchange.module';
import { MessagesModule } from './messages/messages.module';
import { UserModule } from './users/user.module';
import { FilesModule } from './files/files.module';
import { SecurityLogsModule } from './security-logs/security-logs.module';

@Module({
  imports: [
    DatabaseModule,
    UserModule,
    AuthModule,
    KeyExchangeModule,
    MessagesModule,
    FilesModule,
    SecurityLogsModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
