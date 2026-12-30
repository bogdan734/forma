import { ask } from '../../server/ai.js';

// Спрашиваем тем же кодом, что и настоящий сервер. Счётчик запросов ненастоящий: база для замера не нужна
const DB = { prepare: () => ({ bind: () => ({ first: async () => ({ n: 2 }) }) }) };
export default { fetch: async (req, env) => new Response(req.method === 'GET' ? 'готов' : await ask({ AI: env.AI, AI_DAY: env.AI_DAY, AI_DAY_PERSON: env.AI_DAY_PERSON, AI_MODEL: new URL(req.url).searchParams.get('model'), DB }, 'замер', await req.json())) };
