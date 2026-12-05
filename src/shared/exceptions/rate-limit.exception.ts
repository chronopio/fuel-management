import { HttpException, HttpStatus } from '@nestjs/common';

export class RateLimitException extends HttpException {
  constructor(
    message: string = 'Too many requests. Please try again later.',
    retryAfter?: number,
  ) {
    const response = {
      message,
      error: 'Too Many Requests',
      statusCode: HttpStatus.TOO_MANY_REQUESTS,
      ...(retryAfter && { retryAfter }),
    };

    super(response, HttpStatus.TOO_MANY_REQUESTS);
  }
}
