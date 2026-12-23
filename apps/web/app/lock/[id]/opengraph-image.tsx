import { CARD_SIZE, cardImage } from "@/lib/card";

export const alt = "GHOSTBYTE lock card";
export const size = CARD_SIZE;
export const contentType = "image/png";
export const dynamic = "force-dynamic";

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  return cardImage("lock", (await params).id);
}
