import { cardImage } from "@/lib/card";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

export async function GET(_: Request, { params }: { params: Promise<{ kind: string; id: string }> }) {
  const { kind, id } = await params;
  return cardImage(kind, id);
}
