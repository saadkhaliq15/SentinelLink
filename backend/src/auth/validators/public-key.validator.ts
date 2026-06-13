import {
  ValidationArguments,
  ValidatorConstraint,
  ValidatorConstraintInterface,
} from 'class-validator';
import { isValidRSAPublicKey } from '../../users/utils/public-key-validator';

@ValidatorConstraint({ name: 'isValidRSAPublicKey', async: false })
export class IsValidRSAPublicKey implements ValidatorConstraintInterface {
  validate(publicKey: string, args: ValidationArguments) {
    if (!publicKey || typeof publicKey !== 'string') {
      return false;
    }
    return isValidRSAPublicKey(publicKey);
  }

  defaultMessage(args: ValidationArguments) {
    return 'Public key must be a valid RSA-2048 public key in PEM format';
  }
}
