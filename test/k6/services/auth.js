
import http from 'k6/http';
import { check } from 'k6';
import { BASE_URL, HEADERS } from '../config/environment.js';

export function register(user) {
    const response = http.post(
        `${BASE_URL}/auth/register`,
        JSON.stringify(user),
        {
            headers: HEADERS,
            tags: { endpoint: 'auth_register' },
        }
    );

    check(response, {
        'Register: status 201': (r) => r.status === 201,
        'Register: usuário criado': (r) => {
            try {
                return r.json('user.email') === user.email;
            } catch {
                return false;
            }
        },
    });

    return response;
}

export function login(email, password) {
    const response = http.post(
        `${BASE_URL}/auth/login`,
        JSON.stringify({ email, password }),
        {
            headers: HEADERS,
            tags: { endpoint: 'auth_login' },
        }
    );

    const success = check(response, {
        'Login: status 200': (r) => r.status === 200,
        'Login: token retornado': (r) => {
            try {
                return Boolean(r.json('token'));
            } catch {
                return false;
            }
        },
    });

    if (!success) {
        return null;
    }

    return response.json('token');
}

export function getAuthenticatedUser(token) {
    const response = http.get(
        `${BASE_URL}/auth/me`,
        {
            headers: {
                ...HEADERS,
                Authorization: `Bearer ${token}`,
            },
            tags: { endpoint: 'auth_me' },
        }
    );

    check(response, {
        'Auth Me: status 200': (r) => r.status === 200,
        'Auth Me: usuário retornado': (r) => {
            try {
                return Boolean(r.json('user.id'));
            } catch {
                return false;
            }
        },
    });

    return response;
}
