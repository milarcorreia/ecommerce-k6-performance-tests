
import { sleep } from 'k6';

import {
    THINK_TIME,
} from '../config/environment.js';

import {
    generateUniqueUser,
} from '../utils/generators.js';

import {
    register,
    login,
    getAuthenticatedUser,
} from '../services/auth.js';

import {
    listProducts,
    searchProducts,
} from '../services/products.js';

export const closedModelOptions = {
    executor: 'ramping-vus',
    exec: 'closedModel',
    startVUs: 0,

    stages: [
        { duration: '15s', target: 5 },
        { duration: '15s', target: 10 },
        { duration: '30s', target: 10 },
        { duration: '15s', target: 0 },
    ],

    gracefulRampDown: '10s',
    gracefulStop: '10s',
};

export function executeClosedModel(data) {
    const user = generateUniqueUser();

    const registration = register(user);

    if (registration.status !== 201) {
        return;
    }

    const token = login(
        user.email,
        user.password
    );

    if (!token) {
        return;
    }

    getAuthenticatedUser(token);

    sleep(THINK_TIME);

    listProducts(data);

    sleep(THINK_TIME);

    searchProducts(data);

    sleep(THINK_TIME);
}