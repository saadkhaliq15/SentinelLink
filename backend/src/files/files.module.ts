import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { FilesController } from './files.controller';
import { FilesService } from './files.service';
import { FileEntity, FileSchema } from './schemas/file.schema';
import { UserModule } from '../users/user.module';
import { SecurityLogsModule } from '../security-logs/security-logs.module';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: FileEntity.name, schema: FileSchema }]),
    UserModule,
    SecurityLogsModule,
  ],
  controllers: [FilesController],
  providers: [FilesService],
  exports: [FilesService],
})
export class FilesModule {}
