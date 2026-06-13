import {
  IsBase64,
  IsDate,
  IsNotEmpty,
  IsNumber,
  IsPositive,
  IsString,
  Matches,
  Validate,
  ValidationArguments,
  ValidatorConstraint,
  ValidatorConstraintInterface,
} from 'class-validator';
import { Transform } from 'class-transformer';

@ValidatorConstraint({ name: 'isBase64Length', async: false })
export class IsBase64LengthConstraint implements ValidatorConstraintInterface {
  validate(value: string, args: ValidationArguments) {
    if (!value) return false;
    try {
      const decoded = Buffer.from(value, 'base64');
      const expectedLength = args.constraints[0];
      return decoded.length === expectedLength;
    } catch {
      return false;
    }
  }

  defaultMessage(args: ValidationArguments) {
    const expectedLength = args.constraints[0];
    return `${args.property} must be exactly ${expectedLength} bytes when base64 decoded`;
  }
}

export class CreateMessageDto {
  @IsNotEmpty({ message: 'Receiver ID is required' })
  @IsString()
  @Matches(/^[0-9a-fA-F]{24}$/, {
    message: 'Receiver ID must be a valid MongoDB ObjectId',
  })
  receiverId: string;

  @IsNotEmpty({ message: 'Ciphertext is required' })
  @IsString()
  @IsBase64()
  ciphertext: string;

  @IsNotEmpty({ message: 'IV is required' })
  @IsString()
  @IsBase64()
  @Validate(IsBase64LengthConstraint, [12], {
    message: 'IV must be exactly 12 bytes when base64 decoded',
  })
  iv: string;

  @IsNotEmpty({ message: 'Auth tag is required' })
  @IsString()
  @IsBase64()
  @Validate(IsBase64LengthConstraint, [16], {
    message: 'Auth tag must be exactly 16 bytes when base64 decoded',
  })
  authTag: string;

  @IsNotEmpty({ message: 'Nonce is required' })
  @IsString()
  @IsBase64()
  nonce: string;

  @IsNotEmpty({ message: 'Timestamp is required' })
  @IsDate()
  @Transform(({ value }) => new Date(value))
  timestamp: Date;

  @IsNotEmpty({ message: 'Sequence number is required' })
  @IsNumber()
  @IsPositive({ message: 'Sequence number must be positive' })
  sequenceNumber: number;
}
