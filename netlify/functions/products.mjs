import { getStore } from "@netlify/blobs";

const STATUSES = ["New", "Confirmed", "On the way", "Delivered", "Cancelled"];

export default async (req) => {
  const store = getStore({ name: "shop", consistency: "strong" });
  const json = (data, status = 200) =>
    new Response(JSON.stringify(data), {
      status,
      headers: { "content-type": "application/json", "cache-control": "no-store" },
    });

  // Anyone can read the shop (this is what the website uses)
  if (req.method === "GET") {
    const products = await store.get("products", { type: "json" });
    const logo = await store.get("logo");
    const slides = await store.get("slides", { type: "json" });
    return json({ products: products || null, logo: logo || null, slides: slides || [] });
  }

  if (req.method !== "POST") return json({ error: "Bad request" }, 400);
  let body;
  try { body = await req.json(); } catch (e) { return json({ error: "Bad request" }, 400); }
  const clean = (v, max) => String(v ?? "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, max);

  // ---------- Public: a customer places an order ----------
  if (body.action === "order") {
    if (body.website) return json({ ok: true, order: { code: "HS-00000" } }); // spam trap
    const name = clean(body.name, 80);
    const phone = clean(body.phone, 20);
    const address = clean(body.address, 300);
    const note = clean(body.note, 300);
    if (name.length < 2 || !/^\+?[\d\s-]{7,18}$/.test(phone) || address.length < 6)
      return json({ error: "Please check your name, phone number and address." }, 400);
    const asked = Array.isArray(body.items) ? body.items.slice(0, 30) : [];
    if (!asked.length) return json({ error: "Your cart is empty." }, 400);

    // Prices always come from the shop itself, never from the customer's phone
    let catalog = await store.get("products", { type: "json" });
    if (!catalog) {
      try { catalog = await (await fetch(new URL("/products.json", req.url))).json(); } catch (e) { catalog = []; }
    }
    const items = [];
    let total = 0;
    for (const a of asked) {
      const p = catalog.find((x) => x.id === a.id);
      const qty = Math.floor(Number(a.qty));
      if (!p || !(qty >= 1 && qty <= 50))
        return json({ error: "Some items are no longer available. Please refresh the page and try again." }, 400);
      items.push({ id: p.id, name: p.name, price: p.price, unit: p.unit || "", qty, colour: clean(a.colour, 200), image: p.image || "" });
      total += p.price * qty;
    }
    let code = "";
    for (let i = 0; i < 5; i++) {
      code = "HS-" + Date.now().toString(36).slice(-5).toUpperCase() + Math.random().toString(36).slice(2, 4).toUpperCase();
      if (!(await store.get("order-" + code))) break;
    }
    const order = { code, createdAt: new Date().toISOString(), status: "New", name, phone, address, note, items, total };
    await store.setJSON("order-" + code, order);
    return json({ ok: true, order });
  }

  // ---------- Public: a customer checks the status of their own orders ----------
  if (body.action === "track") {
    const codes = (Array.isArray(body.codes) ? body.codes : []).slice(0, 20).map((c) => clean(c, 20)).filter((c) => /^HS-[A-Z0-9]{4,10}$/.test(c));
    const statuses = {};
    for (const c of codes) {
      const o = await store.get("order-" + c, { type: "json" });
      if (o) statuses[c] = o.status;
    }
    return json({ statuses });
  }

  // ---------- Owner only (needs the password) ----------
  const pass = process.env.ADMIN_PASSWORD;
  if (!pass || req.headers.get("x-admin-password") !== pass) return json({ error: "Wrong password" }, 401);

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
  if (body.action === "slides") {
    // ad slideshow: keep the list, delete photos that were removed
    const list = (Array.isArray(body.slides) ? body.slides : []).slice(0, 300)
      .map((s) => ({ url: String(s.url || "").slice(0, 200) })).filter((s) => s.url.startsWith("/api/img/img-"));
    const prev = (await store.get("slides", { type: "json" })) || [];
    const keep = new Set(list.map((s) => s.url));
    for (const s of prev) {
      if (!keep.has(s.url)) await store.delete(s.url.split("/api/img/")[1]);
    }
    await store.setJSON("slides", list);
    return json({ ok: true });
  }
  if (body.action === "logo") {
    // forget the previous logo so old pictures don't pile up
    const previous = await store.get("logo");
    const prevId = previous && String(previous).split("/api/img/")[1];
    if (prevId && prevId.startsWith("img-") && previous !== body.url) await store.delete(prevId);
    await store.set("logo", body.url);
    return json({ ok: true });
  }
  if (body.action === "orders") {
    const { blobs } = await store.list({ prefix: "order-" });
    const all = await Promise.all(blobs.slice(0, 500).map((b) => store.get(b.key, { type: "json" })));
    const orders = all.filter(Boolean).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
    return json({ orders });
  }
  if (body.action === "orderStatus") {
    const code = clean(body.code, 20);
    if (!STATUSES.includes(body.status)) return json({ error: "Bad status" }, 400);
    const o = await store.get("order-" + code, { type: "json" });
    if (!o) return json({ error: "Order not found" }, 404);
    o.status = body.status;
    o.updatedAt = new Date().toISOString();
    await store.setJSON("order-" + code, o);
    return json({ ok: true });
  }
  if (body.action === "orderDelete") {
    await store.delete("order-" + clean(body.code, 20));
    return json({ ok: true });
  }
  return json({ error: "Bad request" }, 400);
};
