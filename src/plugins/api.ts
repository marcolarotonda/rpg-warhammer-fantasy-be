import type { FastifyInstance } from 'fastify';

import armourRoutes from '../routes/armour.routes.js';
import characterCreationRoutes from '../routes/character-creation.routes.js';
import charactersRoutes from '../routes/characters.routes.js';
import faithRoutes from '../routes/faith.routes.js';
import initiativeRoutes from '../routes/initiative.routes.js';
import magicRoutes from '../routes/magic.routes.js';
import userRoutes from '../routes/users.routes.js';
import weaponsRoutes from '../routes/weapons.routes.js';

// Not wrapped in fastify-plugin on purpose: encapsulation is what makes the
// `prefix` option passed at registration apply to these routes.
export default async function api(app: FastifyInstance) {
    app.register(userRoutes);
    app.register(characterCreationRoutes);
    app.register(charactersRoutes);
    app.register(initiativeRoutes);
    app.register(weaponsRoutes);
    app.register(armourRoutes);
    app.register(faithRoutes);
    app.register(magicRoutes);
}
