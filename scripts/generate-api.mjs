import { readFile, writeFile, unlink } from 'node:fs/promises';
import { resolve } from 'node:path';
import { generateApi } from 'swagger-typescript-api';

const root = process.cwd();
async function readDotEnvValue(key) {
  try {
    const contents = await readFile(resolve(root, '.env'), 'utf8');
    const match = contents.match(new RegExp(`^\\s*${key}\\s*=\\s*(.*?)\\s*$`, 'm'));
    return match?.[1]?.replace(/^['\"]|['\"]$/g, '');
  } catch {
    return undefined;
  }
}

const openApiUrl = process.env.OPENAPI_URL || await readDotEnvValue('OPENAPI_URL') || 'http://127.0.0.1:8000/openapi.json';
const generatedInput = resolve(root, '.openapi.services.generated.json');
const output = resolve(root, 'src/api/generated');

const response = await fetch(openApiUrl, { headers: { Accept: 'application/json' } });
if (!response.ok) {
  throw new Error(`Не удалось получить OpenAPI backend (${openApiUrl}): HTTP ${response.status}. Сначала запустите FastAPI.`);
}

const backendSpec = await response.json();
const operationIds = {
  'GET /api/services': 'servicesList',
  'POST /api/services': 'servicesCreate',
  'GET /api/services/draft': 'servicesDraft',
  'PUT /api/services/draft': 'servicesPublishDraft',
  'GET /api/services/feed': 'servicesFeedFirst',
  'GET /api/services/feed/{service_id}': 'servicesFeedById',
  'POST /api/services/{service_id}/like': 'servicesLike',
  'DELETE /api/services/{service_id}': 'servicesDelete',
};

const filtered = structuredClone(backendSpec);
filtered.paths = {};
for (const [originalPath, pathItem] of Object.entries(backendSpec.paths ?? {})) {
  const path = originalPath.replace(/^\/api(?=\/)/, '');
  const kept = {};
  for (const [method, operation] of Object.entries(pathItem ?? {})) {
    if (!operation || typeof operation !== 'object') continue;
    if (!Array.isArray(operation.tags) || !operation.tags.includes('REST API')) continue;
    const operationId = operationIds[`${method.toUpperCase()} ${originalPath}`];
    if (!operationId) {
      throw new Error(`Неизвестная операция backend Swagger: ${method.toUpperCase()} ${originalPath}`);
    }
    kept[method] = {
      ...operation,
      operationId,
      // The browser sends the HttpOnly session_id cookie automatically.
      // No Bearer token is created or added by the generated API client.
      security: [],
    };
  }
  if (Object.keys(kept).length) filtered.paths[path] = kept;
}

const generatedCount = Object.values(filtered.paths).reduce(
  (total, pathItem) => total + Object.keys(pathItem).length,
  0,
);
if (generatedCount !== Object.keys(operationIds).length) {
  throw new Error(`Ожидалось ${Object.keys(operationIds).length} методов REST API, найдено ${generatedCount}. Проверьте backend Swagger.`);
}

filtered.servers = [{ url: '/api' }];
filtered.tags = (filtered.tags ?? []).filter((tag) => tag.name === 'REST API');

try {
  await writeFile(generatedInput, JSON.stringify(filtered, null, 2), 'utf8');
  await generateApi({
    name: 'Api.ts',
    output,
    input: generatedInput,
    httpClientType: 'axios',
    generateClient: true,
    modular: false,
    moduleNameFirstTag: false,
    extractRequestParams: false,
    unwrapResponseData: false,
    singleHttpClient: false,
    cleanOutput: false,
  });

  // swagger-typescript-api may represent FastAPI multipart binary fields as
  // `string`. Convert the two actual UploadFile fields to File so FormData
  // generation remains type-safe and appends binary file bodies, not paths.
  const generatedApiFile = resolve(output, 'Api.ts');
  let generatedApi = await readFile(generatedApiFile, 'utf8');
  const createServiceInterface = /(export interface BodyCreateServiceApiServicesPost \{[\s\S]*?\n\})/;
  const match = generatedApi.match(createServiceInterface);
  if (!match) {
    throw new Error('В сгенерированном Swagger-клиенте не найдена схема multipart POST /services.');
  }

  let typedUploadInterface = match[1];

// FastAPI UploadFile должен генерироваться как File.
// Не привязываемся к исходному типу, который выбрал Swagger Generator.
function forceFileType(interfaceText, fieldName) {
  const pattern = new RegExp(
    `(^[ \\t]*${fieldName})\\??([ \\t]*:[ \\t]*)[^;]+;`,
    'm'
  );

  if (!pattern.test(interfaceText)) {
    throw new Error(
      `Поле ${fieldName} не найдено в multipart-интерфейсе API.`
    );
  }

  return interfaceText.replace(pattern, '$1$2File;');
}

typedUploadInterface = forceFileType(
  typedUploadInterface,
  'image_file'
);

typedUploadInterface = forceFileType(
  typedUploadInterface,
  'video_file'
);

generatedApi = generatedApi.replace(
  match[1],
  typedUploadInterface
);

await writeFile(generatedApiFile, generatedApi, 'utf8');
  generatedApi = generatedApi.replace(match[1], typedUploadInterface);
  await writeFile(generatedApiFile, generatedApi, 'utf8');

  console.log(`Сгенерировано ${generatedCount} методов REST API из ${openApiUrl}`);
  console.log('Авторизация /users/* исключена из кодогенерации и остаётся на прямом Axios.');
} finally {
  await unlink(generatedInput).catch(() => undefined);
}
