import { HttpException, HttpStatus } from '@nestjs/common';

/**
 * Exception for business-rule failures that need an explicit, stable
 * SCREAMING_SNAKE_CASE `error` code in the response envelope (§2.4.12),
 * as opposed to Nest's built-in HttpException subtypes which only carry a
 * human message. Application services / controllers throw this; the global
 * AllExceptionsFilter renders it through the shared envelope.
 */
export class DomainException extends HttpException {
  constructor(
    public readonly errorCode: string,
    message: string,
    status: HttpStatus = HttpStatus.CONFLICT,
    public readonly details?: Record<string, unknown>,
  ) {
    super({ error: errorCode, message, details }, status);
  }
}
