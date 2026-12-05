import { Module, Global } from '@nestjs/common';
import { GlobalExceptionFilter } from './filters/global-exception.filter';
import { LoggingInterceptor } from './interceptors/logging.interceptor';

@Global()
@Module({
  providers: [GlobalExceptionFilter, LoggingInterceptor],
  exports: [GlobalExceptionFilter, LoggingInterceptor],
})
export class SharedModule {}
