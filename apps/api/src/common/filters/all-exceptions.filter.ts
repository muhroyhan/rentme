import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { FastifyReply } from 'fastify';
import { DomainException } from './domain-exception';
import type { ErrorEnvelope } from './error-envelope';

// Default SCREAMING_SNAKE_CASE code per HTTP status, used when an exception
// doesn't specify its own `error` code (e.g. Nest's built-in HttpException
// subtypes, or class-validator's ValidationPipe errors). §2.4.12.
const STATUS_CODE_MAP: Record<number, string> = {
  [HttpStatus.BAD_REQUEST]: 'VALIDATION_ERROR',
  [HttpStatus.UNAUTHORIZED]: 'UNAUTHORIZED',
  [HttpStatus.FORBIDDEN]: 'FORBIDDEN',
  [HttpStatus.NOT_FOUND]: 'NOT_FOUND',
  [HttpStatus.METHOD_NOT_ALLOWED]: 'METHOD_NOT_ALLOWED',
  [HttpStatus.CONFLICT]: 'CONFLICT',
  [HttpStatus.UNPROCESSABLE_ENTITY]: 'UNPROCESSABLE_ENTITY',
  [HttpStatus.TOO_MANY_REQUESTS]: 'TOO_MANY_REQUESTS',
  [HttpStatus.BAD_GATEWAY]: 'BAD_GATEWAY',
  [HttpStatus.INTERNAL_SERVER_ERROR]: 'INTERNAL_ERROR',
};

/**
 * Global exception filter (§2.4.12, REQ-ERR-01/02, KLR-M). Normalizes every
 * error — DomainException, Nest's built-in HttpException subtypes
 * (including ValidationPipe failures), and unhandled errors — to exactly:
 *   { statusCode, error, message, details? }
 * Wired globally in main.ts via app.useGlobalFilters(...), not per-controller.
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const reply = ctx.getResponse<FastifyReply>();
    const envelope = this.toEnvelope(exception);

    if (envelope.statusCode >= 500) {
      this.logger.error(
        `${envelope.statusCode} ${envelope.error}: ${envelope.message}`,
        exception instanceof Error ? exception.stack : undefined,
      );
    }

    reply.status(envelope.statusCode).send(envelope);
  }

  private toEnvelope(exception: unknown): ErrorEnvelope {
    if (exception instanceof DomainException) {
      return {
        statusCode: exception.getStatus(),
        error: exception.errorCode,
        message: this.extractMessage(exception),
        ...(exception.details ? { details: exception.details } : {}),
      };
    }

    if (exception instanceof HttpException) {
      const statusCode = exception.getStatus();
      return {
        statusCode,
        error: STATUS_CODE_MAP[statusCode] ?? 'HTTP_ERROR',
        message: this.extractMessage(exception),
      };
    }

    // Unhandled / unexpected error -> 500 INTERNAL_ERROR. Never leak the raw
    // error message to the client for unknown errors.
    return {
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      error: 'INTERNAL_ERROR',
      message: 'Internal server error',
    };
  }

  private extractMessage(exception: HttpException): string {
    const response = exception.getResponse();
    if (typeof response === 'string') {
      return response;
    }
    if (typeof response === 'object' && response !== null) {
      const obj = response as Record<string, unknown>;
      if (typeof obj.message === 'string') {
        return obj.message;
      }
      if (Array.isArray(obj.message)) {
        // class-validator's ValidationPipe returns message as string[].
        return obj.message.join('; ');
      }
    }
    return exception.message;
  }
}
