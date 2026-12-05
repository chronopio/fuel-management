import { Logger } from '@nestjs/common';

/**
 * Utility function to log errors consistently across modules
 * @param logger - The logger instance to use
 * @param message - The error message to log
 * @param error - The error object to log
 */
export function logError(
  logger: Logger,
  message: string,
  error: unknown,
): void {
  const errorMessage = error instanceof Error ? error.message : String(error);
  const stack = error instanceof Error ? error.stack : undefined;
  logger.error(`${message}: ${errorMessage}`, stack);
}
