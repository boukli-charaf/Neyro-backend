export class ApiSuccessResponse<T> {
  success: true = true;
  data: T;
  requestId: string;

  constructor(data: T, requestId: string) {
    this.data = data;
    this.requestId = requestId;
  }
}

export interface ApiErrorBody {
  code: string;
  message: string;
  details?: unknown;
}

export class ApiErrorResponse {
  success: false = false;
  error: ApiErrorBody;
  requestId: string;

  constructor(error: ApiErrorBody, requestId: string) {
    this.error = error;
    this.requestId = requestId;
  }
}
