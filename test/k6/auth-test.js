
import { sleep } from 'k6';

import {
    register,
    login,
    getAuthenticatedUser,
} from './services/auth.js';

import {
    generateUniqueUser,
} from './utils/generators.js';

import {
    THINK_TIME,
} from './config/environment.js';

export const options = {
    vus: 1,
    iterations: 5,

    thresholds: {
        checks: ['rate==1'],
        http_req_failed: ['rate<=0.01'],
    },
};

export default function () {
    // Geração dinâmica de dados
    const user = generateUniqueUser();

    // Cadastro do usuário
    const registration = register(user);

    if (registration.status !== 201) {
        return;
    }

    // Autenticação do usuário cadastrado
    const token = login(user.email, user.password);

    if (!token) {
        return;
    }

    // Reaproveitamento do token JWT
    getAuthenticatedUser(token);

    // Think Time
    sleep(THINK_TIME);
}
