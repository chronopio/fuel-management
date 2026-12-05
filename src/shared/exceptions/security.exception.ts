import { HttpException, HttpStatus } from '@nestjs/common';

export class SecurityException extends HttpException {
  constructor(message: string) {
    super(
      {
        statusCode: HttpStatus.FORBIDDEN,
        message: 'Security violation',
        error: 'Security Error',
        details: message,
        timestamp: new Date().toISOString(),
      },
      HttpStatus.FORBIDDEN,
    );
  }
}
