import { IsNotEmpty, IsString, Matches } from 'class-validator';

export class InitiateKeyExchangeDto {
  @IsNotEmpty({ message: 'Responder ID is required' })
  @IsString()
  @Matches(/^[0-9a-fA-F]{24}$/, {
    message: 'Responder ID must be a valid MongoDB ObjectId',
  })
  responderId: string;

  @IsNotEmpty({ message: 'Initiator public key is required' })
  @IsString()
  initiatorPublicKey: string; // ECDH public key (base64)

  @IsNotEmpty({ message: 'Initiator signature is required' })
  @IsString()
  initiatorSignature: string; // RSA signature (base64)
}
