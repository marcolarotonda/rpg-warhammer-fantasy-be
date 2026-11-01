import type { FastifyInstance } from 'fastify';

import careersRoutes from '../routes/careers.routes.js';
import characterCreationRoutes from '../routes/character-creation.routes.js';
import userRoutes from '../routes/users.routes.js';

// Not wrapped in fastify-plugin on purpose: encapsulation is what makes the
// `prefix` option passed at registration apply to these routes.
export default async function api(app: FastifyInstance) {
    app.register(userRoutes);
    app.register(characterCreationRoutes);
    app.register(careersRoutes);
}
