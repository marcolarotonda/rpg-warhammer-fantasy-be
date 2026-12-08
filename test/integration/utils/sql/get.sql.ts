import fs from 'node:fs/promises';

const truncate = await fs.readFile(
    'test/integration/utils/sql/truncate.sql',
    'utf8',
);

export default { truncate };
