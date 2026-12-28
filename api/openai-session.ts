// POST /api/openai-session — Cấp ephemeral client_secret cho OpenAI Realtime WebRTC
// mà KHÔNG lộ OPENAI_API_KEY ra trình duyệt!
export default async function handler(req: any, res: any) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const apiKey = (process.env.OPENAI_API_KEY || '').trim();
  if (!apiKey) {
    return res.status(400).json({ error: 'Chưa cài OPENAI_API_KEY trên Vercel Environment Variables.' });
  }

  const model = String(req.body?.model || 'gpt-4o-realtime-preview').trim();
  const voice = String(req.body?.voice || 'coral').trim();

  try {
    const resp = await fetch('https://api.openai.com/v1/realtime/sessions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ model, voice }),
    });
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok || !data?.client_secret?.value) {
      return res.status(resp.status || 500).json({
        error: data?.error?.message || `OpenAI từ chối (${resp.status})`,
      });
    }
    return res.status(200).json({
      client_secret: data.client_secret.value,
      model,
    });
  } catch (err: any) {
    return res.status(500).json({ error: err?.message || 'Lỗi máy chủ khi tạo phiên OpenAI Realtime.' });
  }
}
