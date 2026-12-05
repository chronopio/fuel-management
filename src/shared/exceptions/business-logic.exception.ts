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

export class BusinessLogicException extends HttpException {
  constructor(
    message: string | unknown,
    statusCode: HttpStatus = HttpStatus.BAD_REQUEST,
  ) {
    const errorMessage = getErrorMessage(message);

    super(
      {
        statusCode,
        message: 'Business logic error',
        error: 'Business Logic Error',
        details: errorMessage,
        timestamp: new Date().toISOString(),
      },
      statusCode,
    );
  }
}
