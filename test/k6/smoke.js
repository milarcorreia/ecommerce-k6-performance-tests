
import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000';

export const options = {
    vus: 1,
    iterations: 5,

    thresholds: {
        'http_req_duration{endpoint:status}': ['avg<=400'],
        'http_req_failed{endpoint:status}': ['rate<=0.01'],
        checks: ['rate==1'],
    },
};

export default function () {
    const response = http.get(`${BASE_URL}/status`, {
        tags: { endpoint: 'status' },
    });

    check(response, {
        'Status code é 200': (r) => r.status === 200,
        'API está operacional': (r) => {
            try {
                return r.json('status') === 'ok';
            } catch {
                return false;
            }
        },
        'Tempo de resposta até 400ms': (r) =>
            r.timings.duration <= 400,
    });

    sleep(1);
}
