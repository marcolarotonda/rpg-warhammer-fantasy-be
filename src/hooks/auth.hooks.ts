import type { FastifyReply, FastifyRequest } from 'fastify';

/** Accepts only access tokens: what makes a token valid is configured in the jwt plugin. */
export const authenticate = async (
    req: FastifyRequest,
    res: FastifyReply,
): Promise<void> => {
    if (req.routeOptions.config.public) {
        return;
    }
    try {
        await req.jwtVerify();
    } catch {
        return res.code(401).send();
    }
};
