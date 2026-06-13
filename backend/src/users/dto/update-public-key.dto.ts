import { IsNotEmpty, IsString } from 'class-validator';

export class UpdatePublicKeyDto {
  @IsNotEmpty({ message: 'Public key is required' })
  @IsString()
  publicKey: string;
}
