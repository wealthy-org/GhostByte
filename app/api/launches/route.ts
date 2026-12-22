import { FACTORY_ADDRESS } from "@/lib/chain";
import { readLaunches } from "@/lib/launches";
import { fail, limited, ok } from "@/lib/server";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const blocked = limited(request, 30);
  if (blocked) return blocked;
  try {
    return ok({ factory: FACTORY_ADDRESS, updatedAt: new Date().toISOString(), launches: await readLaunches() });
  } catch {
    return fail("Could not read factory events.", 502);
  }
}
