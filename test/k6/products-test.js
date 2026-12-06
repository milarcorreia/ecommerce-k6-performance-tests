
import http from 'k6/http';
import { check, sleep } from 'k6';
import { SharedArray } from 'k6/data';
import exec from 'k6/execution';

import {
    BASE_URL,
    THINK_TIME,
} from './config/environment.js';

import {
    thresholds,
} from './config/thresholds.js';

import {
    listProducts,
    searchProducts,
} from './services/products.js';

const testData = new SharedArray(
    'products-test-data',
    function () {
        return JSON.parse(
            open('./data/products.json')
        );
    }
);

export const options = {
    vus: 1,
    iterations: 5,
    thresholds,
};

export function setup() {
    const response = http.get(
        `${BASE_URL}/status`
    );

    const available = check(response, {
        'Setup: API disponível': (r) =>
            r.status === 200 &&
            r.json('status') === 'ok',
    });

    if (!available) {
        throw new Error('API indisponível');
    }

    return {
        startedAt: new Date().toISOString(),
    };
}

export default function (setupData) {
    const index =
        exec.scenario.iterationInTest %
        testData.length;

    const data = testData[index];

    listProducts(data);

    sleep(THINK_TIME);

    searchProducts(data);

    sleep(THINK_TIME);
}