import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import * as SecureStore from 'expo-secure-store';
import { api, User, authApi } from '../services/api';

// Token storage keys
const ACCESS_TOKEN_KEY = 'sleeks_access_token';
const REFRESH_TOKEN_KEY = 'sleeks_refresh_token';
const USER_KEY = 'sleeks_user';

interface AuthState {
    user: User | null;
    isLoading: boolean;
    isAuthenticated: boolean;
}

interface AuthContextType extends AuthState {
    login: (email: string, password: string) => Promise<void>;
    register: (data: RegisterData) => Promise<void>;
    logout: () => Promise<void>;
    refreshToken: () => Promise<boolean>;
}

interface RegisterData {
    email: string;
    password: string;
    full_name: string;
    business_name: string;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
    children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
    const [state, setState] = useState<AuthState>({
        user: null,
        isLoading: true,
        isAuthenticated: false,
    });

    // Load stored auth state on mount
    useEffect(() => {
        loadStoredAuth();
    }, []);

    const loadStoredAuth = async () => {
        try {
            const accessToken = await SecureStore.getItemAsync(ACCESS_TOKEN_KEY);
            const userJson = await SecureStore.getItemAsync(USER_KEY);

            if (accessToken && userJson) {
                const user = JSON.parse(userJson);
                setState({
                    user,
                    isLoading: false,
                    isAuthenticated: true,
                });
            } else {
                setState({
                    user: null,
                    isLoading: false,
                    isAuthenticated: false,
                });
            }
        } catch (error) {
            console.error('Failed to load stored auth:', error);
            setState({
                user: null,
                isLoading: false,
                isAuthenticated: false,
            });
        }
    };

    const storeTokens = async (accessToken: string, refreshToken: string, user: User) => {
        await SecureStore.setItemAsync(ACCESS_TOKEN_KEY, accessToken);
        await SecureStore.setItemAsync(REFRESH_TOKEN_KEY, refreshToken);
        await SecureStore.setItemAsync(USER_KEY, JSON.stringify(user));
    };

    const clearTokens = async () => {
        await SecureStore.deleteItemAsync(ACCESS_TOKEN_KEY);
        await SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY);
        await SecureStore.deleteItemAsync(USER_KEY);
    };

    const login = async (email: string, password: string) => {
        try {
            const response = await authApi.login(email, password);

            await storeTokens(response.access_token, response.refresh_token, response.user);

            setState({
                user: response.user,
                isLoading: false,
                isAuthenticated: true,
            });
        } catch (error: any) {
            console.error('Login failed:', error);
            throw new Error(error.response?.data?.detail || 'Login failed');
        }
    };

    const register = async (data: RegisterData) => {
        try {
            const response = await authApi.register(data);

            await storeTokens(response.access_token, response.refresh_token, response.user);

            setState({
                user: response.user,
                isLoading: false,
                isAuthenticated: true,
            });
        } catch (error: any) {
            console.error('Registration failed:', error);
            throw new Error(error.response?.data?.detail || 'Registration failed');
        }
    };

    const logout = async () => {
        await clearTokens();
        setState({
            user: null,
            isLoading: false,
            isAuthenticated: false,
        });
    };

    const refreshToken = async (): Promise<boolean> => {
        try {
            const storedRefreshToken = await SecureStore.getItemAsync(REFRESH_TOKEN_KEY);

            if (!storedRefreshToken) {
                return false;
            }

            const response = await authApi.refresh(storedRefreshToken);

            await storeTokens(response.access_token, response.refresh_token, response.user);

            setState(prev => ({
                ...prev,
                user: response.user,
            }));

            return true;
        } catch (error) {
            console.error('Token refresh failed:', error);
            await logout();
            return false;
        }
    };

    return (
        <AuthContext.Provider
            value={{
                ...state,
                login,
                register,
                logout,
                refreshToken,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
}

// Export token getter for API interceptor
export async function getAccessToken(): Promise<string | null> {
    return SecureStore.getItemAsync(ACCESS_TOKEN_KEY);
}
