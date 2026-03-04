import { createContext, useContext, useState, useCallback } from 'react';
import api from '../api/axios';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [user, setUser] = useState(() => {
        const stored = localStorage.getItem('dcmts_user');
        return stored ? JSON.parse(stored) : null;
    });

    const login = useCallback(async (username, password) => {
        const form = new FormData();
        form.append('username', username);
        form.append('password', password);
        const res = await api.post('/auth/login', form);
        const data = res.data;
        localStorage.setItem('dcmts_token', data.access_token);
        const userInfo = {
            userId: data.user_id,
            username: data.username,
            role: data.role,
            fullName: data.full_name,
            circleId: data.circle_id,
        };
        localStorage.setItem('dcmts_user', JSON.stringify(userInfo));
        setUser(userInfo);
        return userInfo;
    }, []);

    const logout = useCallback(() => {
        localStorage.removeItem('dcmts_token');
        localStorage.removeItem('dcmts_user');
        setUser(null);
    }, []);

    return (
        <AuthContext.Provider value={{ user, login, logout, isAuthenticated: !!user }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const ctx = useContext(AuthContext);
    if (!ctx) throw new Error('useAuth must be used within AuthProvider');
    return ctx;
}
