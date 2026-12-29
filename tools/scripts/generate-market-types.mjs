import {readFile, writeFile} from 'node:fs/promises';
import openapiTS, {astToString} from 'openapi-typescript';

// Generate the market contract independently while its backend branch and the foods contract diverge.
const source = process.argv[2] ?? '../grov-be/openapi/openapi.json';
const document = JSON.parse(await readFile(source, 'utf8'));
const paths = Object.fromEntries(
  Object.entries(document.paths).filter(([path]) => path.startsWith('/v1/admin/market/'))
);
if (!paths['/v1/admin/market/crop-calendar'] || !paths['/v1/admin/market/supply']) {
  throw new Error('Export the market backend contract before generating its client types.');
}
const schemas = {};
function includeSchemas(node) {
  if (!node || typeof node !== 'object') return;
  const ref = node.$ref;
  if (typeof ref === 'string' && ref.startsWith('#/components/schemas/')) {
    const name = ref.slice('#/components/schemas/'.length);
    if (!Object.hasOwn(schemas, name)) {
      schemas[name] = document.components.schemas[name];
      includeSchemas(schemas[name]);
    }
  }
  Object.values(node).forEach(includeSchemas);
}
includeSchemas(paths);
const output = await openapiTS(
  {...document, paths, components: {...document.components, schemas}},
  {enumValues: true}
);
await writeFile('libs/models/src/lib/generated/market.ts', astToString(output));
