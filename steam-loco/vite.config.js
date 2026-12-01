import { defineConfig } from 'vite';
// audio/ is served from the project root in dev (http://localhost:5173/audio/narration.mp3)
export default defineConfig({ server: { port: 5173 }, publicDir: false });
