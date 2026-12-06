
import http from 'k6/http';
import { check } from 'k6';

import {
    BASE_URL,
    HEADERS,
} from '../config/environment.js';

import {
    recordMetrics,
} from '../utils/metrics.js';

export function listProducts(data) {
    const endpoint = 'products_list';

    const url = `${BASE_URL}/products` +
        `?category=${encodeURIComponent(data.category)}` +
        `&page=${data.page}&limit=${data.limit}`;

    const response = http.get(url, {
        headers: HEADERS,
        tags: {
            endpoint,
            name: 'GET /products',
        },
    });

    recordMetrics(response, endpoint);

    check(response, {
        'Products: status 200': (r) =>
            r.status === 200,

        'Products: lista retornada': (r) => {
            try {
                return Array.isArray(r.json('items'));
            } catch {
                return false;
            }
        },
    });

    return response;
}

export function searchProducts(data) {
    const endpoint = 'products_search';

    const url = `${BASE_URL}/search/products` +
        `?q=${encodeURIComponent(data.search)}` +
        `&page=${data.page}&limit=${data.limit}`;

    const response = http.get(url, {
        headers: HEADERS,
        tags: {
            endpoint,
            name: 'GET /search/products',
        },
    });

    recordMetrics(response, endpoint);

    check(response, {
        'Search: status 200': (r) =>
            r.status === 200,

        'Search: lista retornada': (r) => {
            try {
                return Array.isArray(r.json('items'));
            } catch {
                return false;
            }
        },
    });

    return response;
}