import { Matches, ValidationOptions } from 'class-validator';

export const ENTITY_ID_REGEX = /^c[a-z0-9]{24}$/;

export function IsEntityId(validationOptions?: ValidationOptions): PropertyDecorator {
  return Matches(ENTITY_ID_REGEX, {
    message: 'Định dạng ID không hợp lệ',
    ...validationOptions,
  });
}
