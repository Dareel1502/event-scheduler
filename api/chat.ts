// Vercel serverless function. Set GEMINI_API_KEY in the Vercel project settings.
import { handleChat } from '../server/chat.js';

export async function POST(request: Request): Promise<Response> {
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0] ?? 'unknown';
  const result = await handleChat('POST', await request.text(), ip, request.headers.get('authorization') ?? undefined);
  return Response.json(result.body, { status: result.status });
}
