
import http from 'k6/http';
import { check } from 'k6';
import { SharedArray } from 'k6/data';
import exec from 'k6/execution';

import {
    BASE_URL,
} from './config/environment.js';

import {
    thresholds,
} from './config/thresholds.js';

import {
    closedModelOptions,
    executeClosedModel,
} from './scenarios/closed-model.js';

import {
    openListOptions,
    openSearchOptions,
    executeOpenList,
    executeOpenSearch,
} from './scenarios/open-model.js';

// Massa de dados externa
const testData = new SharedArray(
    'ecommerce-test-data',
    function () {
        return JSON.parse(
            open('./data/products.json')
        );
    }
);

// Seleção do modelo de carga
const MODE = __ENV.MODE || 'all';

if (!['all', 'closed', 'open'].includes(MODE)) {
    throw new Error('MODE inválido');
}

const scenarios = {};

if (MODE === 'closed' || MODE === 'all') {
    scenarios.closed_model = closedModelOptions;
}

if (MODE === 'open' || MODE === 'all') {
    const startTime =
        MODE === 'all' ? '90s' : '0s';

    scenarios.open_list = {
        ...openListOptions,
        startTime,
    };

    scenarios.open_search = {
        ...openSearchOptions,
        startTime,
    };
}

const scenarioThresholds = {};

if (MODE !== 'closed') {
    scenarioThresholds[
        'http_req_duration{scenario:open_list}'
    ] = ['avg<=400'];

    scenarioThresholds[
        'http_req_duration{scenario:open_search}'
    ] = ['avg<=400'];

    scenarioThresholds[
        'dropped_iterations'
    ] = ['count==0'];
}

export const options = {
    scenarios,

    thresholds: {
        ...thresholds,
        ...scenarioThresholds,
    },

    summaryTrendStats: [
        'avg',
        'min',
        'med',
        'max',
        'p(90)',
        'p(95)',
        'p(99)',
        'count',
    ],
};

// Preparação do teste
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

    if (testData.length === 0) {
        throw new Error('Massa de dados vazia');
    }

    console.log('API disponível. Iniciando teste.');
}

// Seleção dos dados de teste
function getTestData() {
    const index =
        exec.scenario.iterationInTest %
        testData.length;

    return testData[index];
}

// Modelo fechado
export function closedModel() {
    executeClosedModel(getTestData());
}

// Modelo aberto - listagem
export function openListModel() {
    executeOpenList(getTestData());
}

// Modelo aberto - busca
export function openSearchModel() {
    executeOpenSearch(getTestData());
}