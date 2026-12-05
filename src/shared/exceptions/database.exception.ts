import { HttpException, HttpStatus } from '@nestjs/common';

function getErrorMessage(message: string | unknown): string {
  if (typeof message === 'string') {
    return message;
  }
  if (message instanceof Error) {
    return message.message;
  }
  return String(message);
}

export class DatabaseException extends HttpException {
  constructor(message: string | unknown) {
    const errorMessage = getErrorMessage(message);

    super(
      {
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
        message: 'Database operation failed',
        error: 'Database Error',
        details: errorMessage,
        timestamp: new Date().toISOString(),
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
