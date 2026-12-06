
export const BASE_URL =
    __ENV.BASE_URL || 'http://localhost:3000';

export const SLO = {
    AVG_DURATION: 400,
    ERROR_RATE: 0.01,
};

export const THINK_TIME =
    Number(__ENV.THINK_TIME || 1);

export const HEADERS = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
};
