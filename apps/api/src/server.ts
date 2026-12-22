try { process.loadEnvFile(new URL("../../../.env", import.meta.url)); } catch { /* optional */ }

const { serve } = await import("@hono/node-server");
const { app } = await import("./app");

// Bound to loopback: browsers reach the API through the web app's /api rewrite.
const port = Number(process.env.API_PORT || 4000);
serve({ fetch: app.fetch, port, hostname: "127.0.0.1" }, () => console.log(`API listening on http://127.0.0.1:${port}`));
