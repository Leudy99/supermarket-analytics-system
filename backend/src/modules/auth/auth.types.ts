export type Role = 'ADMIN' | 'MANAGER' | 'CASHIER';
export interface AuthUser { userId: number; email: string; fullName: string; roles: Role[] }
