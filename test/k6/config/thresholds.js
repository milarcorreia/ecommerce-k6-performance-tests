
import { SLO } from './environment.js';

export const thresholds = {
    'http_req_duration{endpoint:products_list}': [
        `avg<=${SLO.AVG_DURATION}`,
    ],

    'http_req_duration{endpoint:products_search}': [
        `avg<=${SLO.AVG_DURATION}`,
    ],

    'application_error_rate{endpoint:products_list}': [
        `rate<=${SLO.ERROR_RATE}`,
    ],

    'application_error_rate{endpoint:products_search}': [
        `rate<=${SLO.ERROR_RATE}`,
    ],

    checks: ['rate>=0.99'],
};
