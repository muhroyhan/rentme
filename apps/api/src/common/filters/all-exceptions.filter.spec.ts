import { BadRequestException, ArgumentsHost } from '@nestjs/common';
import { AllExceptionsFilter } from './all-exceptions.filter';
import { DomainException } from './domain-exception';

function createHost(): { host: ArgumentsHost; reply: { status: jest.Mock; send: jest.Mock } } {
  const reply = {
    status: jest.fn().mockReturnThis(),
    send: jest.fn().mockReturnThis(),
  };
  const host = {
    switchToHttp: () => ({
      getResponse: () => reply,
      getRequest: () => ({}),
    }),
  } as unknown as ArgumentsHost;
  return { host, reply };
}

describe('AllExceptionsFilter', () => {
  const filter = new AllExceptionsFilter();

  it('maps a DomainException to its explicit error code and details', () => {
    const { host, reply } = createHost();
    const exception = new DomainException(
      'AVAILABILITY_CONFLICT',
      'not available',
      409,
      { itemId: 'x' },
    );

    filter.catch(exception, host);

    expect(reply.status).toHaveBeenCalledWith(409);
    expect(reply.send).toHaveBeenCalledWith({
      statusCode: 409,
      error: 'AVAILABILITY_CONFLICT',
      message: 'not available',
      details: { itemId: 'x' },
    });
  });

  it('maps a built-in HttpException to a default SCREAMING_SNAKE_CASE code', () => {
    const { host, reply } = createHost();
    const exception = new BadRequestException('bad input');

    filter.catch(exception, host);

    expect(reply.status).toHaveBeenCalledWith(400);
    expect(reply.send).toHaveBeenCalledWith({
      statusCode: 400,
      error: 'VALIDATION_ERROR',
      message: 'bad input',
    });
  });

  it('maps an unhandled error to 500 INTERNAL_ERROR without leaking its message', () => {
    const { host, reply } = createHost();
    const exception = new Error('leaked secret');

    filter.catch(exception, host);

    expect(reply.status).toHaveBeenCalledWith(500);
    expect(reply.send).toHaveBeenCalledWith({
      statusCode: 500,
      error: 'INTERNAL_ERROR',
      message: 'Internal server error',
    });
  });
});
