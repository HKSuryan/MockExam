export type RevisionHighlight = {
  id: string;
  blockId: string;
  topic: string;
  blockTitle: string;
  text: string;
  createdAtISO: string;
};

export type RevisionBlock = {
  blockId: string;
  topic: string;
  title: string;
  content: string;
  important: boolean;
  notes: string;
  highlights: RevisionHighlight[];
  updatedAtISO: string;
};

const KEY = "sebi_revision_v1";

function loadAll(): Record<string, RevisionBlock> {
  if (typeof window === "undefined") return {};
  const raw = localStorage.getItem(KEY);
  if (!raw) return {};
  try {
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

function saveAll(map: Record<string, RevisionBlock>) {
  localStorage.setItem(KEY, JSON.stringify(map));
}

export function getRevisionMap(): Record<string, RevisionBlock> {
  return loadAll();
}

export function upsertBlock(block: Omit<RevisionBlock, "updatedAtISO">) {
  const map = loadAll();
  map[block.blockId] = {
    ...block,
    updatedAtISO: new Date().toISOString(),
  };
  saveAll(map);
  return map;
}

export function removeBlock(blockId: string) {
  const map = loadAll();
  delete map[blockId];
  saveAll(map);
  return map;
}

export function toggleImportant(blockId: string, defaultBlock?: Omit<RevisionBlock, "updatedAtISO">) {
  const map = loadAll();
  const existing = map[blockId];
  if (!existing) {
    if (!defaultBlock) return map;
    map[blockId] = { ...defaultBlock, important: true, updatedAtISO: new Date().toISOString() };
  } else {
    map[blockId] = { ...existing, important: !existing.important, updatedAtISO: new Date().toISOString() };
  }
  saveAll(map);
  return map;
}

export function updateNotes(blockId: string, notes: string, defaultBlock?: Omit<RevisionBlock, "updatedAtISO">) {
  const map = loadAll();
  const existing = map[blockId];
  if (!existing) {
    if (!defaultBlock) return map;
    map[blockId] = { ...defaultBlock, notes, updatedAtISO: new Date().toISOString() };
  } else {
    map[blockId] = { ...existing, notes, updatedAtISO: new Date().toISOString() };
  }
  saveAll(map);
  return map;
}

export function addHighlight(
  blockId: string,
  highlightText: string,
  defaultBlock?: Omit<RevisionBlock, "updatedAtISO">
) {
  const text = (highlightText || "").trim();
  if (!text) return loadAll();

  const map = loadAll();
  const existing = map[blockId];

  const newHL: RevisionHighlight = {
    id: `hl_${Date.now()}_${Math.random().toString(16).slice(2)}`,
    blockId,
    topic: (existing ?? defaultBlock)?.topic || "Unknown",
    blockTitle: (existing ?? defaultBlock)?.title || "Unknown",
    text,
    createdAtISO: new Date().toISOString(),
  };

  if (!existing) {
    if (!defaultBlock) return map;
    map[blockId] = {
      ...defaultBlock,
      highlights: [newHL],
      updatedAtISO: new Date().toISOString(),
    };
  } else {
    const already = existing.highlights?.some((h) => h.text === text);
    map[blockId] = {
      ...existing,
      highlights: already ? existing.highlights : [...(existing.highlights || []), newHL],
      updatedAtISO: new Date().toISOString(),
    };
  }

  saveAll(map);
  return map;
}

export function removeHighlight(blockId: string, highlightId: string) {
  const map = loadAll();
  const existing = map[blockId];
  if (!existing) return map;
  map[blockId] = {
    ...existing,
    highlights: (existing.highlights || []).filter((h) => h.id !== highlightId),
    updatedAtISO: new Date().toISOString(),
  };
  saveAll(map);
  return map;
}
