import { IsNotEmpty, IsString, Matches } from 'class-validator';

export class ConfirmKeyExchangeDto {
  @IsNotEmpty({ message: 'Key exchange ID is required' })
  @IsString()
  @Matches(/^[0-9a-fA-F]{24}$/, {
    message: 'Key exchange ID must be a valid MongoDB ObjectId',
  })
  keyExchangeId: string;

  @IsNotEmpty({ message: 'Key confirmation is required' })
  @IsString()
  keyConfirmation: string; // Encrypted confirmation message (base64)
}
