//! Keyed list reflow for browsers and webviews. Dioxus owns ordering, focus and removals.
// cspell:words autofocus

use std::rc::Rc;

use dioxus::document::{Document, Eval};
use dioxus::prelude::*;

use super::MotionGroupDuration;
use crate::hooks::use_unique_id;

#[derive(Clone, Copy, PartialEq)]
pub(crate) enum ListMotion {
    Group(MotionGroupDuration, bool),
    Tags,
    Toasts,
    Sort,
}

impl ListMotion {
    fn settings(self) -> (&'static str, &'static str, bool) {
        match self {
            Self::Group(duration, enter_exit) => ("group", duration.as_str(), enter_exit),
            Self::Tags => ("tags", "standard", true),
            Self::Toasts => ("toasts", "standard", false),
            Self::Sort => ("sort", "standard", false),
        }
    }
}

/// Only mark a list once its renderer has mounted a document. The id is internal, so binding
/// does not displace a caller's id or mounted listener. Reconfigure after the DOM commit and
/// explicitly release the old observer when the options change or the component unmounts.
pub(crate) fn use_list_motion(options: Option<ListMotion>) -> Option<String> {
    let id = use_unique_id();
    let document = try_use_context::<Rc<dyn Document>>();
    let mut mounted = use_signal(|| false);
    let marker = (options.is_some() && mounted()).then_some(id);
    let mut watcher = use_hook(|| CopyValue::new(None::<Eval>));

    let has_document = document.is_some();
    use_effect(move || {
        if has_document {
            mounted.set(true);
        }
    });

    use_effect(use_reactive(
        (&marker, &options),
        move |(marker, options)| {
            if let Some(previous) = watcher.write().take() {
                let _ = previous.send("stop");
            }

            if let (Some(id), Some(options), Some(document)) = (marker, options, &document) {
                let eval = document.eval(LIST_MOTION.to_string());
                if eval.send((id, options.settings())).is_ok() {
                    watcher.set(Some(eval));
                } else {
                    mounted.set(false);
                }
            }
        },
    ));

    use_drop(move || {
        if let Some(previous) = watcher.write().take() {
            let _ = previous.send("stop");
        }
    });

    marker
}

// Keep measurements in the renderer, so a webview never needs a round trip between a DOM
// change and the next paint. Keys, labels, and author-provided values stay out of the script.
const LIST_MOTION: &str = r#"
async function watch(id, [kind, duration, presence]) {
  const selector = '[data-ui-list-motion="' + id + '"]';
  // A desktop webview can still be committing the renderer's batched edits.
  if (!document.querySelector(selector)) await new Promise(requestAnimationFrame);
  const root = document.querySelector(selector);
  if (!root || typeof root.animate !== 'function' || typeof MutationObserver !== 'function') return;
  const preference = window.matchMedia?.('(prefers-reduced-motion: reduce)');
  const reduced = () => preference?.matches || root.closest('[data-ui-motion="reduce"]');
  const animations = new Map();
  // Running moves offset items from their measured layout; a new change starts from that offset.
  const moves = new Map();
  const cancel = () => {
    for (const [animation, ghost] of animations) {
      animation.cancel();
      ghost?.remove();
    }
    animations.clear();
    moves.clear();
  };

  // Reads a computed translate such as none, 4px or 4px -8px; undefined unless plain pixels.
  const readTranslate = value => {
    const text = String(value ?? '').trim();
    if (text === 'none') return { x: 0, y: 0 };
    const parts = text.split(' ').filter(part => part !== '');
    if (!parts.length || parts.length > 3) return;
    const pixels = parts.map(part => part.endsWith('px') ? Number(part.slice(0, -2)) : NaN);
    if (!pixels.every(Number.isFinite)) return;
    return { x: pixels[0] ?? 0, y: pixels[1] ?? 0 };
  };

  // Shifts the stored layout of moving items by their current animated offset, so the next move
  // starts where each item appears. Read before canceling, while the moves still apply. Returns
  // false when an entrance or exit copy is running, a moving item is no longer measured, or an
  // offset can't be read; the change then applies without motion rather than jumping items.
  const resume = () => {
    if (!animations.size) return true;
    if (moves.size !== animations.size) return false;
    const shifted = [];
    for (const [key, item] of previous) {
      if (!item || !moves.has(item.element)) continue;
      if (!item.element.isConnected) return false;
      const offset = readTranslate(getComputedStyle(item.element).getPropertyValue('translate'));
      if (!offset) return false;
      shifted.push([key, { ...item, left: item.left + offset.x, top: item.top + offset.y }]);
    }
    if (shifted.length !== moves.size) return false;
    for (const [key, item] of shifted) previous.set(key, item);
    return true;
  };

  const timing = style => {
    const token = duration === 'standard' ? '--ui-duration' : '--ui-duration-' + duration;
    const value = style.getPropertyValue(token).trim().toLowerCase();
    const ms = value.endsWith('ms') ? Number(value.slice(0, -2)) :
      value.endsWith('s') ? Number(value.slice(0, -1)) * 1000 : NaN;
    // Unregistered CSS variables can contain an unevaluated calc() for a scoped intensity.
    const scale = Number(style.getPropertyValue('--_ui-motion-scale').trim() || '1');
    const base = { fast: 120, standard: 160, slow: 300 }[duration];
    return {
      duration: Number.isFinite(ms) ? ms : Math.round(base * scale),
      easing: style.getPropertyValue('--ui-ease').trim() || 'cubic-bezier(0.32, 0.72, 0, 1)'
    };
  };

  const keyFor = element => {
    if (element.hidden || element.hasAttribute('data-ui-motion-ghost')) return;
    const data = element.dataset;
    if (kind === 'sort') {
      if (data.uiDatatableRow !== undefined) return 'row:' + data.value;
      if (data.uiDatatableDetail !== undefined) return 'detail:' + element.previousElementSibling?.dataset.value;
      return;
    }
    if (kind === 'tags' && !element.matches('[data-ui-tag], [role="listitem"], [data-ui-motion-key]')) return;
    if (kind === 'toasts' && data.uiToast === undefined) return;
    if (data.uiMotionKey !== undefined || kind === 'group') return data.uiMotionKey;
    return (kind === 'tags' ? data.value : element.id) || element;
  };

  const snapshot = () => {
    const items = new Map();
    const frame = root.getBoundingClientRect();
    for (const element of root.children) {
      const key = keyFor(element);
      if (!key) continue;
      if (items.has(key)) {
        // Keep ambiguity across both snapshots so duplicates cannot create spurious fades.
        items.set(key, null);
        continue;
      }
      // The fixed toast stack grows upward at the bottom edge. Use viewport offsets that
      // exclude each toast's own CSS entry transform. Other lists use local scroll coordinates.
      const rect = element.getBoundingClientRect();
      const left = kind === 'toasts' ? root.offsetLeft + element.offsetLeft :
        rect.left - frame.left - root.clientLeft + root.scrollLeft;
      const top = kind === 'toasts' ? root.offsetTop + element.offsetTop :
        rect.top - frame.top - root.clientTop + root.scrollTop;
      items.set(key, { element, left, top, width: rect.width, height: rect.height });
    }
    return items;
  };

  const animate = (element, frames, options, ghost, move = false) => {
    try {
      const animation = element.animate(frames, options);
      animations.set(animation, ghost);
      if (move) moves.set(element, animation);
      const finish = () => {
        if (moves.get(element) === animation) moves.delete(element);
        animations.delete(animation);
        ghost?.remove();
      };
      animation.finished.then(finish, finish);
    } catch {
      ghost?.remove();
    }
  };

  // An inert, presentation-only copy can fade without delaying the actual removal. Do not clone
  // custom elements or active content, or let copies retain form, event or Dioxus identities.
  const exit = (item, options) => {
    const unsafe = node => node.localName.includes('-') ||
      node.matches('iframe, object, embed, audio, video, canvas, script, style, link, [is]');
    if ([item.element, ...item.element.querySelectorAll('*')].some(unsafe)) return;
    const ghost = item.element.cloneNode(true);
    for (const node of [ghost, ...ghost.querySelectorAll('*')]) {
      for (const name of node.getAttributeNames()) {
        if (name.startsWith('on') || name.startsWith('data-dioxus-') ||
            ['id', 'name', 'form', 'autofocus', 'data-node-hydration',
             'data-ui-motion-key', 'data-ui-list-motion'].includes(name))
          node.removeAttribute(name);
      }
      // Inert alone does not remove a control from form validation or submission.
      if (node.matches('button, input, select, textarea, fieldset')) node.setAttribute('disabled', '');
    }
    ghost.setAttribute('aria-hidden', 'true');
    ghost.setAttribute('inert', '');
    ghost.dataset.uiMotionGhost = '';
    Object.assign(ghost.style, {
      position: 'absolute', pointerEvents: 'none', margin: '0',
      left: item.left + 'px', top: item.top + 'px', width: item.width + 'px', height: item.height + 'px'
    });
    root.append(ghost);
    animate(ghost, [{ opacity: 1 }, { opacity: 0 }], options, ghost);
  };

  let previous = snapshot();
  let sort = root.dataset.uiMotionSort;
  const refresh = records => {
    if (!root.isConnected || root.dataset.uiListMotion !== id) return;
    // Ignore inserting and cleaning up our own exit copies.
    if (!records.some(record => record.type === 'attributes' ||
        [...record.addedNodes, ...record.removedNodes].some(node =>
          node.nodeType === 1 && !node.hasAttribute('data-ui-motion-ghost')))) return;
    const resumed = resume();
    cancel();
    const before = previous;
    previous = snapshot();
    const sorted = sort !== root.dataset.uiMotionSort;
    sort = root.dataset.uiMotionSort;
    if (!resumed || reduced() || (kind === 'sort' && !sorted)) return;
    const removed = [...before.keys()].filter(key => before.get(key) && !previous.has(key));
    if (kind === 'tags' && !removed.length) return;
    const style = getComputedStyle(root);
    const options = timing(style);
    // Lumen positions both group roots. Skip copies if the host overrides the containing block.
    const fadeExits = presence && style.position !== 'static' && style.display !== 'contents';
    if (!(options.duration > 0)) return;
    for (const [key, item] of previous) {
      const old = before.get(key);
      if (!item || old === null) continue;
      if (old) {
        const x = old.left - item.left;
        const y = old.top - item.top;
        if (x || y) animate(item.element, [
          { translate: x + 'px ' + y + 'px' }, { translate: '0px 0px' }
        ], options, undefined, true);
      } else if (kind === 'group' && presence) {
        animate(item.element, [
          { opacity: 0, translate: '0px 8px' }, { opacity: 1, translate: '0px 0px' }
        ], options);
      }
    }
    if (fadeExits) for (const key of removed) exit(before.get(key), options);
  };

  const changes = new MutationObserver(refresh);
  const reduce = () => { if (reduced()) cancel(); };
  const scopes = new MutationObserver(reduce);
  const resize = typeof ResizeObserver === 'function' ? new ResizeObserver(() => {
    if (!animations.size) previous = snapshot();
  }) : null;
  try {
    changes.observe(root, { childList: true, attributeFilter: ['data-ui-motion-sort'] });
    for (let scope = root; scope; scope = scope.parentElement)
      scopes.observe(scope, { attributeFilter: ['data-ui-motion'] });
    resize?.observe(root);
    preference?.addEventListener?.('change', reduce);
    await dioxus.recv();
  } finally {
    changes.disconnect();
    scopes.disconnect();
    resize?.disconnect();
    preference?.removeEventListener?.('change', reduce);
    cancel();
  }
}
await watch(...await dioxus.recv());
"#;
