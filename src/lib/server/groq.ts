import { PlaylistPreferences, SuggestedSong } from '@/lib/types';

const GROQ_CHAT_URL = 'https://api.groq.com/openai/v1/chat/completions';
const GROQ_MODELS_URL = 'https://api.groq.com/openai/v1/models';

const PREFERRED_MODELS = [
  'openai/gpt-oss-20b',
  'openai/gpt-oss-120b',
  'qwen/qwen3-32b',
];

function isNonChatModel(id: string): boolean {
  const lower = id.toLowerCase();
  return (
    lower.includes('whisper') ||
    lower.includes('guard') ||
    lower.includes('tts') ||
    lower.includes('orpheus') ||
    lower.includes('embed') ||
    lower.includes('safeguard') ||
    lower.includes('compound')
  );
}

async function fetchActiveGroqModels(apiKey: string): Promise<string[]> {
  try {
    const res = await fetch(GROQ_MODELS_URL, {
      headers: { Authorization: `Bearer ${apiKey}` },
      cache: 'no-store',
    });
    if (!res.ok) return [];
    const data = await res.json();
    const ids: string[] = (data.data || [])
      .filter((m: { id?: string; active?: boolean }) => m.id && m.active !== false)
      .map((m: { id: string }) => m.id)
      .filter((id: string) => !isNonChatModel(id));
    return ids;
  } catch {
    return [];
  }
}

async function callGroqChat(
  apiKey: string,
  model: string,
  prompt: string
): Promise<{ ok: true; content: string } | { ok: false; status: number; body: string }> {
  const payload: Record<string, unknown> = {
    model,
    messages: [
      {
        role: 'system',
        content:
          'Return only a valid JSON array of {"artist":"...","song":"..."} objects with real music. No markdown fences or extra text.',
      },
      { role: 'user', content: prompt },
    ],
    temperature: 0.7,
    max_completion_tokens: 4096,
  };

  if (model.startsWith('openai/gpt-oss')) {
    payload.reasoning_effort = 'low';
  }

  const res = await fetch(GROQ_CHAT_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
    cache: 'no-store',
  });

  if (!res.ok) {
    const body = await res.text().catch(() => '');
    return { ok: false, status: res.status, body };
  }

  const data = await res.json();
  const content: string = data.choices?.[0]?.message?.content || '[]';
  return { ok: true, content };
}

function parseSongsFromContent(content: string, trackTarget: number): SuggestedSong[] {
  const cleaned = content.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
  const match = cleaned.match(/\[[\s\S]*\]/);
  if (!match) return [];

  const parsed = JSON.parse(match[0]);
  if (!Array.isArray(parsed)) return [];

  return parsed
    .map((row: Record<string, unknown>) => ({
      artist: String(row.artist || row.Artist || '').trim(),
      song: String(row.song || row.title || row.Song || '').trim(),
    }))
    .filter((row: SuggestedSong) => row.artist && row.song)
    .slice(0, trackTarget);
}

export async function generatePlaylistSongs(
  prefs: PlaylistPreferences
): Promise<SuggestedSong[]> {
  const apiKey = (process.env.GROQ_API_KEY || '').trim();
  if (!apiKey || apiKey.includes('your_')) {
    return [];
  }

  const trackTarget = Math.max(8, Math.min(prefs.length || 12, 24));
  const invested = prefs.investedArtists?.filter(Boolean) || [];
  const favorites = prefs.favoriteArtists?.filter(Boolean) || [];
  const seedArtists = [...new Set([...invested, ...favorites])];

  const prompt = `You are a music curator. Recommend exactly ${trackTarget} real songs (existing recorded tracks).

Rules:
- Prefer genres: ${prefs.genres.join(', ') || 'indie, alternative'}
- Mood: ${prefs.mood || 'chill'}
${seedArtists.length ? `- Include several songs by or strongly related to these artists the user likes/owns: ${seedArtists.join(', ')}` : ''}
- Mix familiar picks with discoveries in the same vibe
- Use real song titles only (no placeholders like "Top Anthem" or "Midnight Session")
- Avoid duplicate songs

Respond with ONLY a JSON array of objects like:
[{"artist":"Artist Name","song":"Exact Song Title"}]
No markdown.`;

  const configuredModel = (process.env.GROQ_MODEL || '').trim();
  const candidates = [
    ...(configuredModel ? [configuredModel] : []),
    ...PREFERRED_MODELS,
  ].filter((m, idx, arr) => arr.indexOf(m) === idx);

  let tried = new Set<string>();

  for (const model of candidates) {
    tried.add(model);
    try {
      const result = await callGroqChat(apiKey, model, prompt);
      if (result.ok) {
        const songs = parseSongsFromContent(result.content, trackTarget);
        if (songs.length > 0) return songs;
        console.warn(`Groq model "${model}" returned empty/unparseable songs`);
        continue;
      }

      console.warn(
        `Groq HTTP error ${result.status} for model "${model}":`,
        result.body.slice(0, 300)
      );

      // Don't retry other models on auth/rate-limit errors that affect the whole key
      if (result.status === 401 || result.status === 403) {
        return [];
      }
    } catch (e) {
      console.warn(`Groq error for model "${model}":`, e);
    }
  }

  // Last resort: query Groq's active model list and try the first available chat model
  try {
    const activeModels = await fetchActiveGroqModels(apiKey);
    const fallback = activeModels.find((m) => !tried.has(m));
    if (fallback) {
      const result = await callGroqChat(apiKey, fallback, prompt);
      if (result.ok) {
        return parseSongsFromContent(result.content, trackTarget);
      }
      console.warn(
        `Groq HTTP error ${result.status} for fallback model "${fallback}":`,
        result.body.slice(0, 300)
      );
    }
  } catch (e) {
    console.warn('Groq active models fallback error:', e);
  }

  return [];
}
