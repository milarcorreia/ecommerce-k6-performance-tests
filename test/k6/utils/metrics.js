
import { Trend, Rate, Counter } from 'k6/metrics';

export const endpointDuration = new Trend(
    'endpoint_duration', true
);

export const applicationErrorRate = new Rate(
    'application_error_rate'
);

export const clientErrors = new Counter(
    'client_errors'
);

export const transportErrors = new Counter(
    'transport_errors'
);

export const successfulRequests = new Counter(
    'successful_requests'
);

export const slowRequests = new Counter(
    'slow_requests'
);

export function recordMetrics(response, endpoint) {
    const tags = { endpoint };

    endpointDuration.add(
        response.timings.duration, tags
    );

    applicationErrorRate.add(
        response.status >= 500 &&
        response.status < 600,
        tags
    );

    if (response.status === 0) {
        transportErrors.add(1, tags);
    }

    if (response.status >= 400 &&
        response.status < 500) {
        clientErrors.add(1, tags);
    }

    if (response.status >= 200 &&
        response.status < 300) {
        successfulRequests.add(1, tags);
    }

    if (response.timings.duration > 400) {
        slowRequests.add(1, tags);
    }
}
