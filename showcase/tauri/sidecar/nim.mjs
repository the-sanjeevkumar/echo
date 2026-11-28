// NVIDIA NIM: an OpenAI-compatible gateway (integrate.api.nvidia.com/v1) treated as a first-class
// provider. Its models are fetched on connect and registered as runtime models, like a local server's.
import { registerRuntimeModels, clearRuntimeModels } from '@kenkaiiii/gg-core';

export const NIM_BASE = 'https://integrate.api.nvidia.com/v1';

function modelInfo(m) {
  const id = String(m?.id ?? '').trim();
  if (!id) return null;
  const ctx = Number(m?.context_length ?? m?.max_model_len ?? 131072) || 131072;
  return {
    id, name: id, provider: 'nvidia', contextWindow: ctx,
    maxOutputTokens: Math.max(512, Math.min(4096, Math.floor(ctx / 4))),
    supportsThinking: false, supportsImages: true, supportsVideo: false,
    costTier: 'low', maxThinkingLevel: 'high', authStorageKeys: ['nvidia'],
  };
}

/** Fetches NIM's model list with the key and registers the usable ones. → count. */
export async function connectNim(key) {
  const res = await fetch(`${NIM_BASE}/models`, { headers: { Authorization: `Bearer ${key}` } });
  if (!res.ok) throw new Error(`NIM returned HTTP ${res.status}`);
  const data = await res.json().catch(() => ({}));
  const list = Array.isArray(data?.data) ? data.data : (Array.isArray(data) ? data : []);
  const infos = list.map(modelInfo).filter(Boolean);
  clearRuntimeModels((m) => m.provider === 'nvidia');
  registerRuntimeModels(infos);
  return infos.length;
}

export function forgetNim() { clearRuntimeModels((m) => m.provider === 'nvidia'); }
