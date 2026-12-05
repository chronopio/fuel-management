import { ExecutionContext, CallHandler } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { of } from 'rxjs';
import {
  PaginationInterceptor,
  PaginatedResponse,
} from './pagination.interceptor';

describe('PaginationInterceptor', () => {
  let interceptor: PaginationInterceptor<any>;
  let mockExecutionContext: ExecutionContext;
  let mockCallHandler: CallHandler;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [PaginationInterceptor],
    }).compile();

    interceptor = module.get<PaginationInterceptor<any>>(PaginationInterceptor);
  });

  beforeEach(() => {
    mockExecutionContext = {
      switchToHttp: () => ({
        getRequest: () => ({
          query: {
            page: '2',
            limit: '5',
            sortBy: 'name',
            sortOrder: 'asc',
          },
        }),
      }),
    } as ExecutionContext;

    mockCallHandler = {
      handle: () => of([{ id: 1, name: 'Test' }]),
    } as CallHandler;
  });

  it('should be defined', () => {
    expect(interceptor).toBeDefined();
  });

  it('should extract pagination parameters from query', (done) => {
    interceptor.intercept(mockExecutionContext, mockCallHandler).subscribe({
      next: (result: PaginatedResponse<any>) => {
        expect(result.pagination.page).toBe(2);
        expect(result.pagination.limit).toBe(5);
        done();
      },
      error: done,
    });
  });

  it('should use default values when query parameters are missing', (done) => {
    mockExecutionContext = {
      switchToHttp: () => ({
        getRequest: () => ({
          query: {},
        }),
      }),
    } as ExecutionContext;

    interceptor.intercept(mockExecutionContext, mockCallHandler).subscribe({
      next: (result: PaginatedResponse<any>) => {
        expect(result.pagination.page).toBe(1);
        expect(result.pagination.limit).toBe(10);
        done();
      },
      error: done,
    });
  });

  it('should wrap array data in pagination format', (done) => {
    const testData = [
      { id: 1, name: 'Test' },
      { id: 2, name: 'Test2' },
    ];
    mockCallHandler = {
      handle: () => of(testData),
    } as CallHandler;

    interceptor.intercept(mockExecutionContext, mockCallHandler).subscribe({
      next: (result: PaginatedResponse<any>) => {
        expect(result.data).toEqual(testData);
        expect(result.pagination.total).toBe(2);
        expect(result.pagination.totalPages).toBe(1);
        expect(result.pagination.hasNext).toBe(false);
        expect(result.pagination.hasPrev).toBe(true); // page 2, so hasPrev should be true
        done();
      },
      error: done,
    });
  });

  it('should handle already paginated data', (done) => {
    const paginatedData: PaginatedResponse<any> = {
      data: [{ id: 1, name: 'Test' }],
      pagination: {
        page: 1,
        limit: 10,
        total: 1,
        totalPages: 1,
        hasNext: false,
        hasPrev: false,
      },
    };

    mockCallHandler = {
      handle: () => of(paginatedData),
    } as CallHandler;

    interceptor.intercept(mockExecutionContext, mockCallHandler).subscribe({
      next: (result: PaginatedResponse<any>) => {
        expect(result).toEqual(paginatedData);
        done();
      },
      error: done,
    });
  });

  it('should handle non-array data', (done) => {
    const testData = { id: 1, name: 'Test' };
    mockCallHandler = {
      handle: () => of(testData),
    } as CallHandler;

    interceptor.intercept(mockExecutionContext, mockCallHandler).subscribe({
      next: (result: PaginatedResponse<any>) => {
        expect(result.data).toEqual([]);
        expect(result.pagination.total).toBe(0);
        done();
      },
      error: done,
    });
  });
});
