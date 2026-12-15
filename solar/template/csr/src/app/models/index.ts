export interface Health {
  status: 'ok';
  uptime: number;
  version?: string;
  commit?: string;
}

/** 서버 템플릿 `/auth/*` 응답 */
export interface User {
  id: string;
  email: string;
  createdAt: string;
}

export interface AuthResult {
  user: User;
  token: string;
}

export interface Credentials {
  email: string;
  password: string;
}
