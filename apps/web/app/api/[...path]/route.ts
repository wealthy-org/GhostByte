import { app } from "@ghostbyte/api";

// Serves the API inside the web app on serverless hosts such as Vercel.
// Locally, next.config.mjs forwards /api to the standalone API before this route is reached.
export const dynamic = "force-dynamic";
export const maxDuration = 30;

const handler = (request: Request) => app.fetch(request);

export { handler as GET, handler as POST };
