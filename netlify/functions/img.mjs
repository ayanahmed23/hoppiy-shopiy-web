import { getStore } from "@netlify/blobs";

export default async (req) => {
  const url = new URL(req.url);
  const id = url.searchParams.get("id") || url.pathname.split("/").filter(Boolean).pop();
  if (!id || !id.startsWith("img-")) return new Response("Not found", { status: 404 });
  const data = await getStore({ name: "shop", consistency: "strong" }).get(id);
  if (!data) return new Response("Not found", { status: 404 });
  const m = data.match(/^data:(.+?);base64,(.*)$/);
  if (!m) return new Response("Bad image", { status: 400 });
  return new Response(Buffer.from(m[2], "base64"), {
    headers: { "content-type": m[1], "cache-control": "public, max-age=31536000" },
  });
};
