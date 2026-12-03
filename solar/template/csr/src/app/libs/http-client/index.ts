import axios, { AxiosInstance, AxiosRequestConfig } from 'axios';

/** API 응답 envelope: 서버 템플릿은 `{ data: T }` 형태로 응답한다. */
interface ApiResponse<T> {
  data: T;
}

class HttpClient {
  private static _instance = new HttpClient();

  private httpInstance: AxiosInstance;

  private authorization = '';

  private constructor() {
    this.httpInstance = axios.create({
      baseURL: __API_HOST__,
      timeout: 10_000,
    });

    this.httpInstance.interceptors.request.use((config) => {
      if (this.authorization) {
        config.headers.Authorization = this.authorization;
      }
      config.headers['x-commit-hash'] = __COMMIT_HASH__;
      return config;
    });

    this.httpInstance.interceptors.response.use(
      (res) => res,
      (err) => {
        // NOTE: 서버 템플릿의 에러 포맷 `{ error: { message } }` 을 Error.message 로 끌어올린다.
        const message = err?.response?.data?.error?.message ?? err?.response?.data?.errorMessage;
        if (message) err.message = message;
        return Promise.reject(err);
      },
    );
  }

  static get instance() {
    return this._instance;
  }

  hasAuthorization() {
    return !!this.authorization;
  }

  setAuthorization(authorization: string) {
    this.authorization = authorization;
  }

  async get<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
    const res = await this.httpInstance.get<ApiResponse<T>>(url, config);
    return res.data.data;
  }

  async post<T, B = unknown>(url: string, body?: B, config?: AxiosRequestConfig): Promise<T> {
    const res = await this.httpInstance.post<ApiResponse<T>>(url, body, config);
    return res.data.data;
  }

  async patch<T, B = unknown>(url: string, body?: B, config?: AxiosRequestConfig): Promise<T> {
    const res = await this.httpInstance.patch<ApiResponse<T>>(url, body, config);
    return res.data.data;
  }

  async delete<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
    const res = await this.httpInstance.delete<ApiResponse<T>>(url, config);
    return res.data.data;
  }
}

export const httpClient = HttpClient.instance;
