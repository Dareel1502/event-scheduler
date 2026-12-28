import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/** Serves /api/chat during `npm run dev`, using the same code Vercel runs. */
function devApi(): Plugin {
  return {
    name: 'dev-api',
    configureServer(server) {
      server.middlewares.use('/api/chat', async (req, res) => {
        try {
          const chunks: Buffer[] = [];
          let size = 0;
          for await (const chunk of req) {
            size += chunk.length;
            if (size > 30_000) {
              res.statusCode = 413;
              return res.end();
            }
            chunks.push(chunk);
          }
          const { handleChat } = await server.ssrLoadModule('/server/chat.ts');
          const result = await handleChat(
            req.method ?? 'GET',
            Buffer.concat(chunks).toString(),
            req.socket.remoteAddress ?? 'local',
            req.headers.authorization,
          );
          res.statusCode = result.status;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify(result.body));
        } catch (error) {
          console.error(error);
          res.statusCode = 500;
          res.end(JSON.stringify({ error: 'Server error' }));
        }
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  // Loaded into the Node process only; never bundled into the browser code.
  const env = loadEnv(mode, process.cwd(), ['GEMINI_', 'VITE_SUPABASE_']);
  Object.assign(process.env, env);
  return { plugins: [react(), devApi()] };
});
