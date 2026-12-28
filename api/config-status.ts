export default async function handler(_req: any, res: any) {
  res.setHeader('Cache-Control', 'no-store');
  return res.status(200).json({
    hasSimli: Boolean((process.env.SIMLI_API_KEY || '').trim()),
    hasDefaultFaceId: Boolean((process.env.SIMLI_FACE_ID || '').trim()),
    hasOpenAi: Boolean((process.env.OPENAI_API_KEY || '').trim()),
    requiresPin: Boolean((process.env.ADMIN_PIN || '').trim()),
  });
}
