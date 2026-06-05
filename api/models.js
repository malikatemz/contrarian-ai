const OLLAMA_HOST = process.env.OLLAMA_HOST || 'http://localhost:11434';

async function getOllamaModels() {
  try {
    const response = await fetch(`${OLLAMA_HOST}/api/tags`, { signal: AbortSignal.timeout(1000) });
    if (!response.ok) return [];
    const data = await response.json();
    return data.models || [];
  } catch {
    return [];
  }
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  if (req.method === 'OPTIONS') return res.status(200).end();
  const models = await getOllamaModels();
  res.json({ models: models.map(m => m.name), ollamaConnected: models.length > 0 });
}
