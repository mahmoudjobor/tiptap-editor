import uniq from 'lodash/uniq';

// Utility: read footnote markers from the DOM in document order, deduplicate, and return an
// ordered array of ids. Uses Node.compareDocumentPosition to determine DOM order.
export function getFootnoteIdsFromDOM() {
  const selector = '[data-footnote-id], [data-footnote]';
  const nodes = Array.from(document.querySelectorAll(selector));

  nodes.sort((a, b) => {
    const pos = a.compareDocumentPosition(b);
    if (pos & Node.DOCUMENT_POSITION_FOLLOWING) return -1;
    if (pos & Node.DOCUMENT_POSITION_PRECEDING) return 1;
    return 0;
  });

  const ids = nodes.map(n => n.getAttribute('data-footnote-id') || n.getAttribute('data-footnote')).filter(Boolean);
  return uniq(ids);
}

// Renumber a provided footnote list according to DOM order. Returns a new array of footnotes
// with updated `position` and `number` fields. Does NOT mutate the input.
export function renumberFootnotesFromDOM(footnotes = []) {
  if (!Array.isArray(footnotes)) return [];

  const ids = getFootnoteIdsFromDOM();
  const idToIndex = new Map();
  ids.forEach((id, idx) => idToIndex.set(id, idx));

  // Map/assign positions from DOM when available, otherwise preserve existing positions
  const mapped = footnotes.map(fn => ({
    ...fn,
    position: idToIndex.has(fn.id) ? idToIndex.get(fn.id) : (fn.position ?? 0),
  }));

  // Sort by position then assign sequential numbers
  const sorted = mapped.slice().sort((a, b) => (a.position || 0) - (b.position || 0));
  return sorted.map((fn, idx) => ({ ...fn, number: idx + 1 }));
}

// Update DOM markers' visible text to match the provided footnote list (by id -> number).
// Runs writes inside requestAnimationFrame.
export function updateMarkersInDOM(footnoteList = []) {
  if (!Array.isArray(footnoteList)) return;

  requestAnimationFrame(() => {
    try {
      footnoteList.forEach(fn => {
        const desired = String(fn.number ?? '');
        const selector = `[data-footnote-id="${fn.id}"], [data-footnote="${fn.id}"]`;
        const nodes = document.querySelectorAll(selector);
        nodes.forEach(node => {
          if (node.textContent !== desired) node.textContent = desired;
        });
      });
    } catch (err) {
      // best-effort, don't throw in the page
      // eslint-disable-next-line no-console
      console.debug('updateMarkersInDOM failed', err);
    }
  });
}
