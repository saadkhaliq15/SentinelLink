import { IsNotEmpty, IsString, Matches } from 'class-validator';

export class RespondKeyExchangeDto {
  @IsNotEmpty({ message: 'Key exchange ID is required' })
  @IsString()
  @Matches(/^[0-9a-fA-F]{24}$/, {
    message: 'Key exchange ID must be a valid MongoDB ObjectId',
  })
  keyExchangeId: string;

  @IsNotEmpty({ message: 'Responder public key is required' })
  @IsString()
  responderPublicKey: string; // ECDH public key (base64)

  @IsNotEmpty({ message: 'Responder signature is required' })
  @IsString()
  responderSignature: string; // RSA signature (base64)
}
