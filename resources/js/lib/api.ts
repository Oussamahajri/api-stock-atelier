import type { FieldErrors, User } from './types';

const TOKEN_KEY = 'stock_atelier_token';
const USER_KEY = 'stock_atelier_user';

export const AUTH_CLEARED_EVENT = 'stock-atelier:auth-cleared';

type ErrorPayload = {
    message?: string;
    errors?: FieldErrors;
};

export class ApiError extends Error {
    readonly status: number;
    readonly errors: FieldErrors;

    constructor(status: number, message: string, errors: FieldErrors = {}) {
        super(message);
        this.name = 'ApiError';
        this.status = status;
        this.errors = errors;
    }
}

export function getToken(): string | null {
    return sessionStorage.getItem(TOKEN_KEY);
}

export function getStoredUser(): User | null {
    const raw = sessionStorage.getItem(USER_KEY);

    if (!raw) {
        return null;
    }

    try {
        const parsed = JSON.parse(raw) as User;

        if (typeof parsed.id === 'number' && typeof parsed.name === 'string') {
            return parsed;
        }
    } catch {
        clearCredentials();
    }

    return null;
}

export function setCredentials(token: string, user: User): void {
    sessionStorage.setItem(TOKEN_KEY, token);
    sessionStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearCredentials(): void {
    sessionStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(USER_KEY);
    window.dispatchEvent(new Event(AUTH_CLEARED_EVENT));
}

function parsePayload(text: string): unknown {
    try {
        return JSON.parse(text) as unknown;
    } catch {
        return null;
    }
}

export function unwrap<T>(payload: T | { data: T }): T {
    if (payload && typeof payload === 'object' && 'data' in payload) {
        return (payload as { data: T }).data;
    }

    return payload as T;
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
    const headers = new Headers(options.headers);
    headers.set('Accept', 'application/json');

    if (options.body !== undefined && !headers.has('Content-Type')) {
        headers.set('Content-Type', 'application/json');
    }

    const token = getToken();

    if (token) {
        headers.set('Authorization', `Bearer ${token}`);
    }

    const response = await fetch(`/api${path}`, { ...options, headers });
    const text = await response.text();
    const payload = text ? parsePayload(text) : null;

    if (!response.ok) {
        if (response.status === 401) {
            clearCredentials();
        }

        const errorPayload = (payload ?? {}) as ErrorPayload;

        throw new ApiError(
            response.status,
            errorPayload.message ?? `Request failed with status ${response.status}.`,
            errorPayload.errors ?? {},
        );
    }

    return payload as T;
}

function jsonBody(body: unknown): string | undefined {
    return body === undefined ? undefined : JSON.stringify(body);
}

export const api = {
    get: <T>(path: string) => request<T>(path),
    post: <T>(path: string, body?: unknown) =>
        request<T>(path, { method: 'POST', body: jsonBody(body) }),
    put: <T>(path: string, body?: unknown) =>
        request<T>(path, { method: 'PUT', body: jsonBody(body) }),
    patch: <T>(path: string, body?: unknown) =>
        request<T>(path, { method: 'PATCH', body: jsonBody(body) }),
    delete: <T>(path: string) => request<T>(path, { method: 'DELETE' }),
};
