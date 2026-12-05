import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { PaginationDto } from '../dto/pagination.dto';

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

@Injectable()
export class PaginationInterceptor<T>
  implements NestInterceptor<T, PaginatedResponse<T>>
{
  intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Observable<PaginatedResponse<T>> {
    const request = context.switchToHttp().getRequest();
    const { query } = request;

    // Extract pagination parameters from query with proper defaults
    const page = parseInt(query.page, 10) || 1;
    const limit = parseInt(query.limit, 10) || 10;
    const sortBy = query.sortBy || 'createdAt';
    const sortOrder = (query.sortOrder as 'asc' | 'desc') || 'desc';

    const pagination: PaginationDto = {
      page,
      limit,
      sortBy,
      sortOrder,
    };

    // Store pagination in request for use in service
    request.pagination = pagination;

    return next.handle().pipe(
      map((data: T[] | PaginatedResponse<T>): PaginatedResponse<T> => {
        // If the service returns paginated data, use it
        if (
          data &&
          typeof data === 'object' &&
          'data' in data &&
          'pagination' in data
        ) {
          return data as PaginatedResponse<T>;
        }

        // Otherwise, wrap the data in pagination format
        const dataArray = Array.isArray(data) ? data : [];
        return {
          data: dataArray,
          pagination: {
            page,
            limit,
            total: dataArray.length,
            totalPages: Math.ceil(dataArray.length / limit),
            hasNext: false,
            hasPrev: page > 1,
          },
        };
      }),
    );
  }
}
