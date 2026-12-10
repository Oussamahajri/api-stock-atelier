import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useState,
    type ReactNode,
} from 'react';
import {
    AUTH_CLEARED_EVENT,
    api,
    clearCredentials,
    getStoredUser,
    getToken,
    setCredentials,
} from '../lib/api';
import type { AuthResponse, User } from '../lib/types';

interface AuthContextValue {
    user: User | null;
    token: string | null;
    isAuthenticated: boolean;
    login: (email: string, password: string) => Promise<void>;
    register: (
        firstName: string,
        lastName: string,
        className: string,
        email: string,
        password: string,
        passwordConfirmation: string,
    ) => Promise<string>;
    logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<User | null>(() => getStoredUser());
    const [token, setToken] = useState<string | null>(() => getToken());

    useEffect(() => {
        const handleCleared = () => {
            setUser(null);
            setToken(null);
        };

        window.addEventListener(AUTH_CLEARED_EVENT, handleCleared);

        return () => window.removeEventListener(AUTH_CLEARED_EVENT, handleCleared);
    }, []);

    const login = useCallback(async (email: string, password: string) => {
        const response = await api.post<AuthResponse>('/login', { email, password });
        setCredentials(response.token, response.user);
        setUser(response.user);
        setToken(response.token);
    }, []);

    const register = useCallback(
        async (
            firstName: string,
            lastName: string,
            className: string,
            email: string,
            password: string,
            passwordConfirmation: string,
        ) => {
            const response = await api.post<{ message: string }>('/register', {
                first_name: firstName,
                last_name: lastName,
                class: className,
                email,
                password,
                password_confirmation: passwordConfirmation,
            });
            clearCredentials();
            setUser(null);
            setToken(null);

            return response.message;
        },
        [],
    );

    const logout = useCallback(async () => {
        try {
            await api.post('/logout');
        } finally {
            clearCredentials();
            setUser(null);
            setToken(null);
        }
    }, []);

    const value = useMemo<AuthContextValue>(
        () => ({
            user,
            token,
            isAuthenticated: Boolean(token && user),
            login,
            register,
            logout,
        }),
        [user, token, login, register, logout],
    );

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
    const context = useContext(AuthContext);

    if (!context) {
        throw new Error('useAuth must be used inside AuthProvider');
    }

    return context;
}
