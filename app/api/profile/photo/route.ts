import { getSession } from "@/lib/auth/session";
import { readProfilePhoto } from "@/lib/services/profile";
import { ServiceError } from "@/lib/services/errors";

export async function GET(request: Request) {
  const headers = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" };
  const session = await getSession();
  if (!session) return new Response(null, { status: 401, headers });
  try {
    const photo = await readProfilePhoto(session.user.id, new URL(request.url).searchParams.get("v") ?? "");
    return new Response(new Uint8Array(photo), { headers: { ...headers, "Content-Type": "image/webp", "Content-Disposition": "inline" } });
  } catch (error) {
    if (error instanceof ServiceError && error.code === "NOT_FOUND" || error instanceof Error && error.name === "NoSuchKey") return new Response(null, { status: 404, headers });
    console.error("[profile-photo] download failed");
    return new Response(null, { status: 503, headers });
  }
}
