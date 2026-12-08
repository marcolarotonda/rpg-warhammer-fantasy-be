import swagger from '@fastify/swagger';
import swaggerUI from '@fastify/swagger-ui';
import type { FastifyInstance, RouteOptions } from 'fastify';
import fp from 'fastify-plugin';

/**
 * Swagger UI and the OpenAPI document (/docs/json). Outside the API prefix: in production
 * Nginx doesn't proxy it, so it's reachable only through an SSH tunnel to the service port.
 * No token needed to open it (see the auth hook); "Authorize" takes an access token to try
 * the API.
 */
export const DOCS_PREFIX = '/docs';

/** Resources big enough to be split by their second path segment, e.g. "characters / spells". */
const SPLIT_BY_SUBRESOURCE = new Set(['characters']);

/**
 * The Swagger UI section of a route, from its path: the first segment after the API version
 * (/warhammer/v1/weapons -> "weapons"; /health/live -> "health"), the second one too for the
 * resources in SPLIT_BY_SUBRESOURCE. Path parameters are skipped.
 */
export function tagFromUrl(url: string): string | undefined {
    const segments = url
        .split('/')
        .filter((s) => s !== '' && !s.startsWith(':'));
    const version = segments.findIndex((s) => /^v\d+$/.test(s));
    const [resource, subresource] =
        version === -1 ? segments : segments.slice(version + 1);
    if (!resource) {
        return undefined;
    }
    return subresource && SPLIT_BY_SUBRESOURCE.has(resource)
        ? `${resource} / ${subresource}`
        : resource;
}

// fp: not encapsulated, so swagger sees the routes of the whole app
export default fp(async (app: FastifyInstance) => {
    // a section for every route that has no tags of its own (added before the routes)
    app.addHook('onRoute', (route: RouteOptions) => {
        if (route.schema?.hide || route.schema?.tags) {
            return;
        }
        const tag = tagFromUrl(route.url);
        if (tag) {
            route.schema = { ...route.schema, tags: [tag] };
        }
    });

    app.register(swagger, {
        openapi: {
            info: {
                title: 'Warhammer API',
                description: 'Warhammer Fantasy Roleplay rules and characters',
                version: '1.0.0',
            },
            components: {
                securitySchemes: {
                    bearerAuth: {
                        type: 'http',
                        scheme: 'bearer',
                        bearerFormat: 'JWT',
                    },
                },
            },
            security: [{ bearerAuth: [] }],
        },
    });

    app.register(swaggerUI, {
        routePrefix: DOCS_PREFIX,
        uiConfig: {
            // sections closed at first: the list of groups, open the one you need
            docExpansion: 'none',
            // filter the sections by name
            filter: true,
            tagsSorter: 'alpha',
            operationsSorter: 'alpha',
        },
    });
});
