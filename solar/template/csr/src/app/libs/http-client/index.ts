import axios, { AxiosInstance, AxiosRequestConfig } from 'axios';

/** API 응답 envelope: 서버 템플릿은 `{ data: T }` 형태로 응답한다. */
interface ApiResponse<T> {
  data: T;
}

/** 브라우저가 실제로 해석하는 기준 주소 (테스트 등 location 이 없는 환경에선 임의의 값) */
const pageUrl = () => globalThis.location?.href ?? 'http://localhost/';

/**
 * 최종 요청 URL 이 API 서버(__API_HOST__)와 같은 origin 인지.
 * NOTE: 요청별 baseURL 은 기준으로 쓰지 않는다. (raw({ baseURL: 외부 }) 에 토큰이 새지 않게)
 *       `/\evil.com`, ` //evil.com` 처럼 브라우저가 다른 host 로 해석하는 경로도 URL 로 해석해서 비교한다.
 */
const isApiRequest = (fullUrl: string) => {
  try {
    return new URL(fullUrl, pageUrl()).origin === new URL(__API_HOST__, pageUrl()).origin;
  } catch {
    return false;
  }
};

class HttpClient {
  private static _instance = new HttpClient();

  private httpInstance: AxiosInstance;

  private authorization = '';

  private unauthorizedHandler: (() => void) | null = null;

  private constructor() {
    this.httpInstance = axios.create({
      baseURL: __API_HOST__,
      timeout: 10_000,
    });

    this.httpInstance.interceptors.request.use((config) => {
      // NOTE: 토큰은 API 서버(__API_HOST__)로 가는 요청에만 싣는다. 외부 URL 로 새지 않게.
      if (this.authorization && isApiRequest(this.httpInstance.getUri(config))) {
        config.headers.Authorization = this.authorization;
      }
      // NOTE: 커스텀 헤더(x-commit-hash 등)는 모든 cross-origin GET 에 CORS preflight 를 유발한다.
      // 필요하면 여기서 추가: config.headers['x-commit-hash'] = __COMMIT_HASH__;
      return config;
    });

    this.httpInstance.interceptors.response.use(
      (res) => res,
      (err) => {
        // NOTE: "지금" 토큰을 실어 보낸 요청이 401 이면 토큰이 만료/폐기된 것이다.
        // - 토큰 없이 받은 401(로그인 실패)은 제외
        // - 예전 토큰으로 보낸 느린 요청의 401 이 새로 로그인한 세션을 끊지 않게 현재 토큰과 비교한다.
        const sent = err?.config?.headers?.Authorization;
        if (err?.response?.status === 401 && sent && sent === this.authorization) {
          this.unauthorizedHandler?.();
        }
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

  /** 토큰을 실어 보낸 요청이 401 을 받으면 호출된다. (~libs/auth 가 로그아웃 처리에 사용) */
  onUnauthorized(handler: (() => void) | null) {
    this.unauthorizedHandler = handler;
  }

  /** `{ data }` envelope 이 없는 응답(text, 외부 API 등)용. 응답 body 를 그대로 반환한다. */
  async raw<T>(config: AxiosRequestConfig): Promise<T> {
    const res = await this.httpInstance.request<T>(config);
    return res.data;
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
