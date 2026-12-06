
import {
    listProducts,
    searchProducts,
} from '../services/products.js';

const RATE = Number(__ENV.ARRIVAL_RATE || 40);

export const openListOptions = {
    executor: 'constant-arrival-rate',
    exec: 'openListModel',

    rate: RATE,
    timeUnit: '1s',
    duration: '90s',

    preAllocatedVUs: 120,
    maxVUs: 160,

    gracefulStop: '10s',
};

export const openSearchOptions = {
    executor: 'constant-arrival-rate',
    exec: 'openSearchModel',

    rate: RATE,
    timeUnit: '1s',
    duration: '90s',

    preAllocatedVUs: 120,
    maxVUs: 160,

    gracefulStop: '10s',
};

export function executeOpenList(data) {
    listProducts(data);
}

export function executeOpenSearch(data) {
    searchProducts(data);
}