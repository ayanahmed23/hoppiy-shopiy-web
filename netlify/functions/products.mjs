import { getStore } from "@netlify/blobs";

export default async (req) => {
  const store = getStore({ name: "shop", consistency: "strong" });
  const json = (data, status = 200) =>
    new Response(JSON.stringify(data), {
      status,
      headers: { "content-type": "application/json", "cache-control": "no-store" },
    });

  if (req.method === "GET") {
    const products = await store.get("products", { type: "json" });
    const logo = await store.get("logo");
    return json({ products: products || null, logo: logo || null });
  }

  const pass = process.env.ADMIN_PASSWORD;
  if (!pass || req.headers.get("x-admin-password") !== pass) return json({ error: "Wrong password" }, 401);

  if (req.method === "POST") {
    const body = await req.json();
    if (body.action === "check") return json({ ok: true });
    if (body.action === "save") {
      await store.setJSON("products", body.products);
      return json({ ok: true });
    }
    if (body.action === "upload") {
      const id = "img-" + Date.now() + "-" + Math.random().toString(36).slice(2, 7);
      await store.set(id, body.data);
      return json({ url: "/api/img/" + id });
    }
    if (body.action === "logo") {
      await store.set("logo", body.url);
      return json({ ok: true });
    }
  }
  return json({ error: "Bad request" }, 400);
};
