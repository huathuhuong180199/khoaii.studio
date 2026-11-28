/**
 * "UI Feedback" — Astro dev toolbar app (dev only, see integration.mjs).
 *
 * Click the 💬 icon in the dev toolbar → pick any element on the page → write a note.
 * Notes are kept in localStorage, shown as numbered pins, and exported with
 * "Copy for AI" (clipboard) or "Save to notes/" (notes/feedback/<date>.md).
 *
 * The UI lives in its own <ui-feedback-overlay> element (shadow DOM). When a modal <dialog>
 * is open, the overlay is moved inside it — everything outside a modal dialog is inert,
 * so this is the only way to leave feedback on the product popup.
 */
import { defineToolbarApp } from 'astro/toolbar';

interface FeedbackNote {
  id: number;
  page: string;
  selector: string;
  component?: string;
  sourceLoc?: string;
  tag: string;
  text: string;
  size: string;
  viewport: string;
  note: string;
  createdAt: string;
}

const STORAGE_KEY = 'devFeedback:v1';

// ---------------------------------------------------------------- storage
function load(): FeedbackNote[] {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
  } catch {
    return [];
  }
}
function persist(notes: FeedbackNote[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(notes));
  } catch {
    /* storage full or blocked: keep in memory */
  }
}

// ---------------------------------------------------------------- element info
const IGNORED_CLASS = /^(astro-|pm__slide$)/;

function cssPath(el: Element): string {
  const parts: string[] = [];
  let cur: Element | null = el;
  while (cur && cur !== document.body && cur !== document.documentElement && parts.length < 7) {
    if (cur.id) {
      parts.unshift(`#${CSS.escape(cur.id)}`);
      break;
    }
    let part = cur.localName;
    const cls = [...cur.classList].filter((c) => !IGNORED_CLASS.test(c)).slice(0, 2);
    if (cls.length) part += '.' + cls.map((c) => CSS.escape(c)).join('.');
    const parent: Element | null = cur.parentElement;
    if (parent) {
      const same = [...parent.children].filter((s) => s.localName === cur!.localName);
      if (same.length > 1) part += `:nth-of-type(${same.indexOf(cur) + 1})`;
    }
    parts.unshift(part);
    cur = parent;
  }
  return parts.join(' > ');
}

type Annotation = { file?: string | null; location?: string | null };
declare global {
  interface Window {
    __uiFeedbackSources?: WeakMap<Element, Annotation>;
  }
}

/**
 * Astro dev mode adds data-astro-source-file / -loc to every element, but the built-in Audit app
 * strips them right after load. integration.mjs injects a recorder that saves them while the
 * HTML is parsed; read the attribute if it is still there, otherwise use that record.
 */
function annotationOf(el: Element): Annotation | undefined {
  const file = el.getAttribute('data-astro-source-file');
  if (file) return { file, location: el.getAttribute('data-astro-source-loc') };
  return window.__uiFeedbackSources?.get(el);
}

/** Nearest Astro component file + line for an element (walks up to ancestors). */
function sourceOf(el: Element): { component?: string; sourceLoc?: string } {
  for (let cur: Element | null = el; cur; cur = cur.parentElement) {
    const ann = annotationOf(cur);
    if (!ann?.file) continue;
    const abs = ann.file.replaceAll('\\', '/');
    if (abs.includes('/node_modules/')) continue; // e.g. Astro's <Image>: use the component that used it
    const i = abs.lastIndexOf('/src/');
    const file = i >= 0 ? abs.slice(i + 1) : abs;
    const line = (ann.location || '').split(':')[0];
    return { component: file.split('/').pop(), sourceLoc: line ? `${file}:${line}` : file };
  }
  return {};
}

function describe(el: Element): Omit<FeedbackNote, 'id' | 'note' | 'createdAt'> {
  const r = el.getBoundingClientRect();
  const text = (
    (el as HTMLElement).innerText ||
    el.getAttribute('alt') ||
    el.getAttribute('aria-label') ||
    ''
  )
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 80);
  return {
    page: location.pathname + location.search + location.hash,
    selector: cssPath(el),
    ...sourceOf(el),
    tag: el.localName,
    text,
    size: `${Math.round(r.width)}×${Math.round(r.height)}`,
    viewport: `${innerWidth}×${innerHeight}`,
  };
}

function findEl(selector: string): Element | null {
  try {
    return document.querySelector(selector);
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------- markdown
function toMarkdown(notes: FeedbackNote[]): string {
  const lines = [
    `## UI feedback (${notes.length} item${notes.length === 1 ? '' : 's'}) – ${location.origin}`,
    '',
  ];
  notes.forEach((n, i) => {
    const title = n.component
      ? `**${n.component}**${n.sourceLoc ? ` (${n.sourceLoc})` : ''}`
      : `**<${n.tag}>**`;
    lines.push(`${i + 1}. ${title}`);
    lines.push(`   - Page: \`${n.page}\``);
    lines.push(`   - Selector: \`${n.selector}\``);
    if (n.text) lines.push(`   - Element text: "${n.text}"`);
    lines.push(`   - Element size: ${n.size} · Viewport: ${n.viewport}`);
    lines.push(`   - Feedback: ${n.note.replace(/\n+/g, ' ')}`);
    lines.push('');
  });
  lines.push(
    'Please update the code to address each item above. Keep using the design tokens in src/styles/tokens.css and the shared classes in src/styles/components.css.',
  );
  return lines.join('\n') + '\n';
}

/**
 * @param container where the fallback textarea goes — must not be inert, so pass our own
 *   overlay (it sits inside the open modal dialog when there is one; <body> is inert then).
 */
async function copyText(text: string, container: Node): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.cssText = 'position:fixed;opacity:0;pointer-events:none';
    container.appendChild(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand('copy'); // legacy fallback (deprecated, still widely supported)
    } catch {
      ok = false;
    }
    ta.remove();
    return ok;
  }
}

// ---------------------------------------------------------------- UI
const CSS_TEXT = /* css */ `
  :host { all: initial; }
  * { box-sizing: border-box; font-family: system-ui, -apple-system, "Segoe UI", sans-serif; }
  .layer { position: fixed; inset: 0; pointer-events: none; z-index: 2147483646; }
  .hl {
    position: fixed; pointer-events: none; display: none;
    border: 2px solid #7c5cff; background: rgba(124, 92, 255, .12); border-radius: 4px;
    transition: all 60ms linear;
  }
  .hl-label {
    position: absolute; left: -2px; top: -24px; white-space: nowrap;
    background: #7c5cff; color: #fff; font-size: 11px; padding: 3px 6px; border-radius: 4px;
  }
  .pin {
    position: fixed; pointer-events: auto; width: 22px; height: 22px; margin: -11px 0 0 -11px;
    border-radius: 50%; background: #7c5cff; color: #fff; font: 600 11px/22px system-ui;
    text-align: center; box-shadow: 0 2px 6px rgba(0,0,0,.3); cursor: default; border: 2px solid #fff;
  }
  .panel, .composer, .toast {
    pointer-events: auto; background: #1b1830; color: #eceaf6; border: 1px solid #3b3561;
    border-radius: 12px; box-shadow: 0 12px 40px rgba(0,0,0,.35); font-size: 13px;
  }
  .panel {
    position: fixed; right: 16px; bottom: 76px; width: min(360px, calc(100vw - 32px));
    max-height: min(60vh, 520px); display: flex; flex-direction: column;
  }
  .panel header { display: flex; align-items: center; gap: 8px; padding: 12px 12px 8px; }
  .panel h2 { margin: 0; font-size: 14px; flex: 1; }
  .panel .hint { margin: 0 12px 8px; color: #a9a3c9; font-size: 12px; }
  .actions { display: flex; flex-wrap: wrap; gap: 6px; padding: 0 12px 10px; }
  button {
    font: 500 12px system-ui; color: #eceaf6; background: #2c2750; border: 1px solid #4a4380;
    border-radius: 8px; padding: 6px 10px; cursor: pointer;
  }
  button:hover { background: #3a3366; }
  button.primary { background: #7c5cff; border-color: #7c5cff; color: #fff; }
  button.primary:hover { background: #6a48f5; }
  button.on { background: #7c5cff; border-color: #a996ff; color: #fff; }
  button.danger:hover { background: #6b2340; border-color: #b0436e; }
  button:disabled { opacity: .45; cursor: default; }
  .icon { padding: 2px 7px; }
  ol { list-style: none; margin: 0; padding: 0 8px 8px; overflow: auto; }
  li { display: grid; grid-template-columns: 22px 1fr auto; gap: 8px; padding: 8px 4px; border-top: 1px solid #2f2a52; }
  li .n { width: 20px; height: 20px; border-radius: 50%; background: #7c5cff; color: #fff; font: 600 11px/20px system-ui; text-align: center; }
  li .meta { color: #a9a3c9; font-size: 11px; word-break: break-all; }
  li .txt { white-space: pre-wrap; word-break: break-word; margin-top: 2px; }
  li .btns { display: flex; gap: 4px; align-items: start; }
  .empty { padding: 4px 12px 14px; color: #a9a3c9; }
  .composer { position: fixed; width: min(340px, calc(100vw - 24px)); padding: 10px; display: none; }
  .composer .meta { color: #a9a3c9; font-size: 11px; margin-bottom: 6px; word-break: break-all; }
  textarea {
    width: 100%; min-height: 84px; resize: vertical; font: 13px/1.4 system-ui; color: #fff;
    background: #110f22; border: 1px solid #4a4380; border-radius: 8px; padding: 8px;
  }
  textarea:focus { outline: 2px solid #7c5cff; outline-offset: 1px; }
  .row { display: flex; justify-content: space-between; align-items: center; gap: 6px; margin-top: 8px; }
  .kbd { color: #a9a3c9; font-size: 11px; }
  .toast {
    position: fixed; left: 50%; bottom: 76px; transform: translateX(-50%); padding: 8px 14px;
    display: none; max-width: calc(100vw - 32px);
  }
`;

class FeedbackOverlay extends HTMLElement {}
if (!customElements.get('ui-feedback-overlay')) {
  customElements.define('ui-feedback-overlay', FeedbackOverlay);
}

export default defineToolbarApp({
  init(_canvas, app, server) {
    let notes = load();
    let active = false;
    let picking = false;
    let editingId: number | null = null;
    let pickedEl: Element | null = null;
    let hovered: Element | null = null;
    let raf = 0;

    // ---------- DOM ----------
    const host = document.createElement('ui-feedback-overlay');
    const shadow = host.attachShadow({ mode: 'open' });
    shadow.innerHTML = `
      <style>${CSS_TEXT}</style>
      <div class="layer">
        <div class="hl"><span class="hl-label"></span></div>
        <div class="pins"></div>
        <section class="panel" aria-label="UI feedback">
          <header>
            <h2>UI feedback <span class="count"></span></h2>
            <button class="icon" data-act="close" title="Hide (toggle from toolbar)">✕</button>
          </header>
          <p class="hint"></p>
          <div class="actions">
            <button data-act="pick">🎯 Pick element</button>
            <button class="primary" data-act="copy">Copy for AI</button>
            <button data-act="save">Save to notes/</button>
            <button class="danger" data-act="clear">Clear all</button>
          </div>
          <ol></ol>
        </section>
        <div class="composer" role="dialog" aria-label="Write feedback">
          <div class="meta"></div>
          <textarea placeholder="What should change? e.g. make the price bigger on mobile"></textarea>
          <div class="row">
            <span class="kbd">Ctrl+Enter save · Esc cancel</span>
            <span><button data-act="cancel">Cancel</button> <button class="primary" data-act="saveNote">Save</button></span>
          </div>
        </div>
        <div class="toast" role="status"></div>
      </div>`;

    const $ = <T extends Element>(s: string) => shadow.querySelector(s) as T;
    const hl = $<HTMLDivElement>('.hl');
    const hlLabel = $<HTMLSpanElement>('.hl-label');
    const pinsEl = $<HTMLDivElement>('.pins');
    const listEl = $<HTMLOListElement>('ol');
    const countEl = $<HTMLSpanElement>('.count');
    const hintEl = $<HTMLParagraphElement>('.hint');
    const pickBtn = $<HTMLButtonElement>('[data-act="pick"]');
    const composer = $<HTMLDivElement>('.composer');
    const composerMeta = $<HTMLDivElement>('.composer .meta');
    const textarea = $<HTMLTextAreaElement>('textarea');
    const toastEl = $<HTMLDivElement>('.toast');

    // ---------- mounting (inside an open modal dialog if there is one) ----------
    function mount() {
      if (!active) return;
      const target = document.querySelector('dialog:modal') ?? document.body;
      if (host.parentNode !== target) target.append(host);
    }
    new MutationObserver(() => mount()).observe(document.body, {
      subtree: true,
      attributes: true,
      attributeFilter: ['open'],
    });

    // ---------- toast ----------
    let toastTimer = 0;
    function toast(msg: string) {
      toastEl.textContent = msg;
      toastEl.style.display = 'block';
      clearTimeout(toastTimer);
      toastTimer = window.setTimeout(() => (toastEl.style.display = 'none'), 2600);
    }

    // ---------- list + pins ----------
    function render() {
      countEl.textContent = notes.length ? `(${notes.length})` : '';
      hintEl.textContent = picking
        ? 'Click any element on the page to comment on it. Esc stops picking.'
        : 'Turn on “Pick element”, then click the part of the page you want changed.';
      pickBtn.classList.toggle('on', picking);
      pickBtn.textContent = picking ? '🎯 Picking… (Esc)' : '🎯 Pick element';
      for (const b of shadow.querySelectorAll<HTMLButtonElement>(
        '[data-act="copy"],[data-act="save"],[data-act="clear"]',
      )) {
        b.disabled = notes.length === 0;
      }

      listEl.replaceChildren();
      if (!notes.length) {
        const p = document.createElement('p');
        p.className = 'empty';
        p.textContent = 'No feedback yet.';
        listEl.append(p);
      }
      notes.forEach((n, i) => {
        const li = document.createElement('li');
        const num = document.createElement('span');
        num.className = 'n';
        num.textContent = String(i + 1);
        const body = document.createElement('div');
        const meta = document.createElement('div');
        meta.className = 'meta';
        meta.textContent = `${n.component ?? `<${n.tag}>`} · ${n.page} · ${n.viewport}`;
        const txt = document.createElement('div');
        txt.className = 'txt';
        txt.textContent = n.note;
        body.append(meta, txt);
        const btns = document.createElement('div');
        btns.className = 'btns';
        const edit = document.createElement('button');
        edit.className = 'icon';
        edit.title = 'Edit';
        edit.textContent = '✎';
        edit.addEventListener('click', () => {
          const el = findEl(n.selector);
          openComposer(el, n);
        });
        const del = document.createElement('button');
        del.className = 'icon danger';
        del.title = 'Delete';
        del.textContent = '✕';
        del.addEventListener('click', () => {
          notes = notes.filter((x) => x.id !== n.id);
          persist(notes);
          render();
        });
        btns.append(edit, del);
        li.append(num, body, btns);
        listEl.append(li);
      });

      pinsEl.replaceChildren(
        ...notes.map((n, i) => {
          const pin = document.createElement('div');
          pin.className = 'pin';
          pin.textContent = String(i + 1);
          pin.title = n.note;
          pin.dataset.selector = n.selector;
          pin.dataset.page = n.page;
          return pin;
        }),
      );
    }

    function positionPins() {
      const page = location.pathname + location.search + location.hash;
      for (const pin of pinsEl.children as HTMLCollectionOf<HTMLDivElement>) {
        const samePath = (pin.dataset.page ?? '').split(/[?#]/)[0] === location.pathname;
        const el = samePath ? findEl(pin.dataset.selector ?? '') : null;
        const r = el?.getBoundingClientRect();
        const visible =
          !!r &&
          r.width > 0 &&
          r.height > 0 &&
          (pin.dataset.page === page || !pin.dataset.page?.includes('#p/'));
        pin.style.display = visible ? 'block' : 'none';
        if (visible && r) {
          pin.style.left = `${Math.max(12, r.left + 12)}px`;
          pin.style.top = `${Math.max(12, r.top + 12)}px`;
        }
      }
      if (picking && hovered) drawHighlight(hovered);
      raf = requestAnimationFrame(positionPins);
    }

    // ---------- highlight ----------
    function drawHighlight(el: Element | null) {
      if (!el) {
        hl.style.display = 'none';
        return;
      }
      const r = el.getBoundingClientRect();
      Object.assign(hl.style, {
        display: 'block',
        left: `${r.left}px`,
        top: `${r.top}px`,
        width: `${r.width}px`,
        height: `${r.height}px`,
      });
      const src = sourceOf(el).component;
      hlLabel.textContent = `<${el.localName}>${src ? ` · ${src}` : ''} · ${Math.round(r.width)}×${Math.round(r.height)}`;
      hlLabel.style.top = r.top < 28 ? `${r.height + 2}px` : '-24px';
    }

    // ---------- composer ----------
    function openComposer(el: Element | null, existing?: FeedbackNote) {
      editingId = existing?.id ?? null;
      pickedEl = el;
      const info = existing ?? (el ? describe(el) : null);
      if (!info) return;
      composerMeta.textContent = `${info.component ?? `<${info.tag}>`}${info.sourceLoc ? ` · ${info.sourceLoc}` : ''}${info.text ? ` · “${info.text.slice(0, 40)}”` : ''}`;
      textarea.value = existing?.note ?? '';
      composer.style.display = 'block';
      // place next to the element, inside the viewport
      const r =
        el?.getBoundingClientRect() ??
        new DOMRect(innerWidth / 2 - 170, innerHeight / 2 - 80, 0, 0);
      const w = composer.offsetWidth;
      const h = composer.offsetHeight;
      let top = r.bottom + 8;
      if (top + h > innerHeight - 8) top = Math.max(8, r.top - h - 8);
      const left = Math.min(Math.max(8, r.left), innerWidth - w - 8);
      composer.style.left = `${left}px`;
      composer.style.top = `${top}px`;
      drawHighlight(el);
      textarea.focus();
    }

    function closeComposer() {
      composer.style.display = 'none';
      editingId = null;
      pickedEl = null;
      if (!picking) drawHighlight(null);
    }

    function saveNote() {
      const text = textarea.value.trim();
      if (!text) {
        textarea.focus();
        return;
      }
      if (editingId !== null) {
        notes = notes.map((n) => (n.id === editingId ? { ...n, note: text } : n));
      } else if (pickedEl) {
        notes.push({
          id: Date.now(),
          ...describe(pickedEl),
          note: text,
          createdAt: new Date().toISOString(),
        });
      }
      persist(notes);
      closeComposer();
      render();
      toast(`Saved · ${notes.length} note${notes.length === 1 ? '' : 's'}`);
    }

    // ---------- picking ----------
    const isOurs = (e: Event) =>
      e.composedPath().some((n) => n === host || (n as Element).localName === 'astro-dev-toolbar');

    function onMove(e: PointerEvent) {
      if (!picking || composer.style.display === 'block' || isOurs(e)) return;
      hovered = e.target as Element;
      drawHighlight(hovered);
    }
    function onBlock(e: Event) {
      if (!picking || isOurs(e)) return;
      e.preventDefault();
      e.stopImmediatePropagation();
    }
    function onClick(e: MouseEvent) {
      if (!picking || isOurs(e)) return;
      e.preventDefault();
      e.stopImmediatePropagation(); // don't open links / the product popup while picking
      openComposer(e.target as Element);
    }
    function onKey(e: KeyboardEvent) {
      if (!active) return;
      if (composer.style.display === 'block') {
        if (e.key === 'Escape') {
          e.preventDefault();
          e.stopImmediatePropagation(); // don't also close the product popup
          closeComposer();
        } else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
          e.preventDefault();
          saveNote();
        }
        return;
      }
      if (picking && e.key === 'Escape') {
        e.preventDefault();
        e.stopImmediatePropagation();
        setPicking(false);
      }
    }

    function setPicking(on: boolean) {
      picking = on;
      document.documentElement.style.cursor = on ? 'crosshair' : '';
      if (!on) {
        hovered = null;
        if (composer.style.display !== 'block') drawHighlight(null);
      }
      render();
    }

    document.addEventListener('pointermove', onMove, true);
    for (const type of ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'dblclick'] as const) {
      document.addEventListener(type, onBlock, true);
    }
    document.addEventListener('click', onClick, true);
    document.addEventListener('keydown', onKey, true);

    // ---------- buttons ----------
    shadow.addEventListener('click', async (e) => {
      const act = (e.target as HTMLElement).closest<HTMLElement>('[data-act]')?.dataset.act;
      switch (act) {
        case 'pick':
          setPicking(!picking);
          break;
        case 'close':
          app.toggleState({ state: false });
          break;
        case 'cancel':
          closeComposer();
          break;
        case 'saveNote':
          saveNote();
          break;
        case 'copy':
          toast(
            (await copyText(toMarkdown(notes), shadow))
              ? 'Copied! Paste it into your AI chat.'
              : 'Copy blocked by the browser — use “Save to notes/” instead.',
          );
          break;
        case 'save':
          server.send('feedback:save', { markdown: toMarkdown(notes) });
          break;
        case 'clear':
          if (confirm(`Delete all ${notes.length} feedback notes?`)) {
            notes = [];
            persist(notes);
            render();
          }
          break;
      }
    });

    server.on<{ ok: boolean; file?: string; error?: string }>('feedback:saved', (res) => {
      toast(res.ok ? `Saved to ${res.file}` : `Save failed: ${res.error}`);
    });

    // ---------- toolbar toggle ----------
    app.onToggled(({ state }) => {
      active = state;
      if (state) {
        notes = load();
        mount();
        setPicking(true);
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(positionPins);
      } else {
        setPicking(false);
        closeComposer();
        cancelAnimationFrame(raf);
        host.remove();
      }
      app.toggleNotification(notes.length ? { state: true, level: 'info' } : { state: false });
    });

    app.toggleNotification(notes.length ? { state: true, level: 'info' } : { state: false });
    render();
  },
});
