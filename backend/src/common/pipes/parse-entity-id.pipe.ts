import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';

import { ENTITY_ID_REGEX } from '../validators/is-entity-id.decorator';

@Injectable()
export class ParseEntityIdPipe implements PipeTransform<string, string> {
  transform(value: string): string {
    if (!ENTITY_ID_REGEX.test(value)) {
      throw new BadRequestException('Định dạng ID không hợp lệ');
    }

    return value;
  }
}
