import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';

/**
 * Parses a path/query parameter into a `bigint`.
 *
 * Nest's built-in ParseIntPipe would silently narrow a BIGSERIAL id to a JS
 * number, which stops being exact past 2^53. Rejecting anything that is not a
 * plain sequence of digits also keeps `1 OR 1=1` and friends from ever reaching
 * a query builder (TC-SEC-11) — though the parameterized query underneath is
 * what actually makes injection inert.
 */
@Injectable()
export class ParseBigIntPipe implements PipeTransform<string, bigint> {
  transform(value: string): bigint {
    if (typeof value !== 'string' || !/^\d+$/.test(value)) {
      throw new BadRequestException('Parameter id harus berupa angka.');
    }
    return BigInt(value);
  }
}
