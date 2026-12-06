// Quick sentences: checked pictogram rows saved for later.
export function createQuick(kv, { now = Date.now } = {}) {
  return {
    // A plan (Zuerst – dann, Ablaufplan, Alternativplan) is stored next to the items, without ticks.
    async save(name, items, plan = null) {
      const t = now();
      const id = 'q' + t.toString(36) + Math.random().toString(36).slice(2, 6);
      const copy = structuredClone(items);
      const fallback = copy.map((i) => i.picto?.label ?? i.word).join(' ') || 'Plan';
      const entry = { id, name: String(name ?? '').trim() || fallback, items: copy, created: t };
      if (plan) entry.plan = JSON.parse(JSON.stringify(plan, (k, v) => (k === 'done' ? undefined : v)));
      await kv.set(id, entry);
      return id;
    },
    async list() {
      const all = await Promise.all((await kv.keys()).map((k) => kv.get(k)));
      return all.filter(Boolean).sort((a, b) => b.created - a.created);
    },
    async rename(id, name) {
      const entry = await kv.get(id);
      if (!entry) return;
      await kv.set(id, { ...entry, name: String(name).trim() || entry.name });
    },
    async remove(id) {
      await kv.del(id);
    },
  };
}
