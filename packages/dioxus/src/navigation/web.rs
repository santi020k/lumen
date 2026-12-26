//! Optional web and desktop (webview) enhancements through `dioxus::document::eval`.
//!
//! Dioxus Native has no JavaScript, so every helper here fails quietly there: calls return `false`
//! or `None`, and watchers never report. Values always travel through the eval channel
//! (`dioxus.recv()`), never by formatting them into the script, so author input cannot inject code.
// cspell:words focusout unobserve

use dioxus::document::{self, Eval};
use dioxus::prelude::*;

/// Writes text to the system clipboard. Returns whether the write succeeded.
pub(crate) async fn write_clipboard(text: String) -> bool {
    let eval = document::eval(
        "const text = await dioxus.recv();\n\
         await navigator.clipboard.writeText(text);\n\
         return true;",
    );

    if eval.send(text).is_err() {
        return false;
    }

    eval.join::<bool>().await.unwrap_or(false)
}

/// Reads the value (form controls) or text of the first element matching a CSS selector.
pub(crate) async fn read_selector_text(selector: String) -> Option<String> {
    let eval = document::eval(
        "const selector = await dioxus.recv();\n\
         let target = null;\n\
         try { target = document.querySelector(selector); } catch { return null; }\n\
         if (!target) return null;\n\
         if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) return target.value;\n\
         return target.innerText ?? target.textContent ?? null;",
    );

    eval.send(selector).ok()?;
    eval.join::<Option<String>>().await.ok().flatten()
}

/// The current page URL, or `None` when there is no browser location.
pub(crate) async fn location_href() -> Option<String> {
    document::eval("return window.location.href;")
        .join::<String>()
        .await
        .ok()
}

/// Scrolls the window to the top, smoothly unless the user prefers reduced motion.
pub(crate) fn scroll_window_to_top() {
    let _ = document::eval(
        "const reduce = typeof window.matchMedia === 'function' &&\n\
           window.matchMedia('(prefers-reduced-motion: reduce)').matches;\n\
         window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });",
    );
}

/// Focuses the first element matching `selector` without scrolling, making it temporarily
/// focusable when needed (like the `focusTarget` of `BackToTop` in lumen-react).
pub(crate) async fn focus_selector(selector: String) -> bool {
    let eval = document::eval(
        "const selector = await dioxus.recv();\n\
         let target = null;\n\
         try { target = document.querySelector(selector); } catch { return false; }\n\
         if (!(target instanceof HTMLElement)) return false;\n\
         const focusable = 'a[href], area[href], button, input, select, textarea, iframe, summary, [contenteditable=\"\"], [contenteditable=\"true\"], [tabindex]';\n\
         if (!target.matches(focusable)) {\n\
           target.setAttribute('tabindex', '-1');\n\
           target.addEventListener('blur', () => {\n\
             if (target.getAttribute('tabindex') === '-1') target.removeAttribute('tabindex');\n\
           }, { once: true });\n\
         }\n\
         target.focus({ preventScroll: true });\n\
         return document.activeElement === target;",
    );

    if eval.send(selector).is_err() {
        return false;
    }

    eval.join::<bool>().await.unwrap_or(false)
}

/// Focuses the element with `id`, or its child at `child` when set, making it temporarily
/// focusable. Used for anchor destinations and newly loaded feed items.
pub(crate) async fn focus_element_by_id(id: String, child: Option<usize>) -> bool {
    let eval = document::eval(
        "const [id, child] = await dioxus.recv();\n\
         const owner = document.getElementById(id);\n\
         const target = child === null ? owner : owner?.children.item(child);\n\
         if (!(target instanceof HTMLElement)) return false;\n\
         const temporary = !target.hasAttribute('tabindex') && target.tabIndex < 0 && !target.isContentEditable;\n\
         const cleanup = () => { if (target.getAttribute('tabindex') === '-1') target.removeAttribute('tabindex'); };\n\
         if (temporary) {\n\
           target.setAttribute('tabindex', '-1');\n\
           target.addEventListener('blur', cleanup, { once: true });\n\
         }\n\
         target.focus({ preventScroll: child === null });\n\
         const focused = document.activeElement === target;\n\
         if (temporary && !focused) { target.removeEventListener('blur', cleanup); cleanup(); }\n\
         return focused;",
    );

    if eval.send((id, child)).is_err() {
        return false;
    }

    eval.join::<bool>().await.unwrap_or(false)
}

/// Sets or removes `aria-busy="true"` on the element with `id`.
pub(crate) fn set_busy_by_id(id: String, busy: bool) {
    let eval = document::eval(
        "const [id, busy] = await dioxus.recv();\n\
         const target = document.getElementById(id);\n\
         if (!target) return;\n\
         if (busy) target.setAttribute('aria-busy', 'true'); else target.removeAttribute('aria-busy');",
    );
    let _ = eval.send((id, busy));
}

/// Sets `data-theme` on the document root and toggles its `dark` class, like the Lumen web
/// runtime's theme toggle.
pub(crate) fn apply_root_theme(theme: String, dark: bool) {
    let eval = document::eval(
        "const [theme, dark] = await dioxus.recv();\n\
         const root = document.documentElement;\n\
         root.dataset.theme = theme;\n\
         root.classList.toggle('dark', dark);",
    );
    let _ = eval.send((theme, dark));
}

/// Starts the dots of a theme change from the button marked with `origin`, like lumen-core's
/// `runLumenThemeDots`. Resolves to `true` once the theme should change: when the browser has its
/// picture of the old page, or at once where the dots cannot run. Resolves to `false` when the
/// press is ignored because dots are already running.
pub(crate) async fn start_theme_dots(origin: String) -> bool {
    let eval = document::eval(THEME_DOTS_SCRIPT);

    if eval.send(origin).is_err() {
        return true;
    }

    eval.join::<bool>().await.unwrap_or(true)
}

// The browser holds rendering while the update callback runs, and a webview applies Rust's edits in a
// frame, so the callback answers at once instead of waiting for them. The dots show the live page, so
// the theme can land a moment after they start.
const THEME_DOTS_SCRIPT: &str = r#"
const origin = await dioxus.recv();
const root = document.documentElement;
const attribute = 'data-ui-theme-dots';
const properties = ['--ui-theme-dots-x', '--ui-theme-dots-y', '--ui-theme-dots-reach'];
if (root.hasAttribute(attribute)) return false;
const control = document.querySelector(`[data-ui-theme-dots-origin="${origin}"]`);
const matches = query => typeof window.matchMedia === 'function' && window.matchMedia(query).matches;
if (
  !control ||
  typeof document.startViewTransition !== 'function' ||
  control.closest('[data-ui-motion="reduce"]') ||
  matches('(prefers-reduced-motion: reduce)') ||
  matches('(forced-colors: active)')
) return true;
const rect = control.getBoundingClientRect();
const x = Math.round(rect.left + rect.width / 2);
const y = Math.round(rect.top + rect.height / 2);
const reach = Math.ceil(Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y)));
[x, y, reach].forEach((value, index) => root.style.setProperty(properties[index], `${value}px`));
root.setAttribute(attribute, '');
return await new Promise(resolve => {
  let settled = false;
  const settle = () => {
    if (settled) return;
    settled = true;
    root.removeAttribute(attribute);
    for (const property of properties) root.style.removeProperty(property);
    if (!root.getAttribute('style')) root.removeAttribute('style');
    resolve(true);
  };
  try {
    const transition = document.startViewTransition(() => { resolve(true); });
    transition.ready.catch(settle);
    transition.finished.then(settle, settle);
  } catch {
    settle();
  }
});
"#;

/// Sets the document language, like lumen-react's language toggle.
pub(crate) fn apply_root_lang(lang: String) {
    let eval = document::eval("document.documentElement.lang = await dioxus.recv();");
    let _ = eval.send(lang);
}

/// Whether the browser exposes the Web Share API.
pub(crate) async fn native_share_supported() -> bool {
    document::eval("return typeof navigator.share === 'function';")
        .join::<bool>()
        .await
        .unwrap_or(false)
}

/// Opens the platform share sheet. Resolves to `shared`, `aborted`, `failed`, or `unsupported`,
/// like `requestLumenNativeShare`.
pub(crate) async fn native_share(
    url: String,
    title: Option<String>,
    text: Option<String>,
) -> String {
    let eval = document::eval(
        "const [url, title, text] = await dioxus.recv();\n\
         if (typeof navigator.share !== 'function') return 'unsupported';\n\
         const data = { url };\n\
         if (title) data.title = title;\n\
         if (text) data.text = text;\n\
         try {\n\
           if (typeof navigator.canShare === 'function' && !navigator.canShare(data)) return 'unsupported';\n\
           await navigator.share(data);\n\
           return 'shared';\n\
         } catch (error) {\n\
           return error && error.name === 'AbortError' ? 'aborted' : 'failed';\n\
         }",
    );

    if eval.send((url, title, text)).is_err() {
        return "unsupported".to_string();
    }

    eval.join::<String>()
        .await
        .unwrap_or_else(|_| "unsupported".to_string())
}

/// A long-running script that reports values until it is told to stop.
#[derive(Clone, Copy)]
pub(crate) struct Watcher {
    eval: Eval,
}

impl Watcher {
    /// Sends a command, such as `"refresh"`, to the running script.
    pub(crate) fn send(self, command: &str) {
        let _ = self.eval.send(command.to_string());
    }

    /// Ends the script and removes its listeners.
    pub(crate) fn stop(self) {
        self.send("stop");
    }
}

/// Reports whether the window has scrolled past `threshold` pixels, on every change. Reports
/// `None` once when the renderer cannot run the script, as on Dioxus Native.
pub(crate) fn watch_scroll_past(
    threshold: f64,
    mut on_change: impl FnMut(Option<bool>) + 'static,
) -> Watcher {
    let mut eval = document::eval(
        "const threshold = await dioxus.recv();\n\
         let last = null;\n\
         const update = () => {\n\
           const next = Number.isFinite(window.scrollY) && window.scrollY > threshold;\n\
           if (next !== last) { last = next; dioxus.send(next); }\n\
         };\n\
         window.addEventListener('scroll', update, { passive: true });\n\
         window.addEventListener('resize', update, { passive: true });\n\
         update();\n\
         while ((await dioxus.recv()) !== 'stop') update();\n\
         window.removeEventListener('scroll', update);\n\
         window.removeEventListener('resize', update);",
    );
    let _ = eval.send(threshold);

    spawn(async move {
        let mut received = false;

        while let Ok(value) = eval.recv::<bool>().await {
            received = true;
            on_change(Some(value));
        }

        if !received {
            on_change(None);
        }
    });

    Watcher { eval }
}

/// Reports whether a hide-on-scroll `SiteHeader` is hidden, like lumen-core's
/// `resolveLumenSiteHeaderScrollHide`: scrolling down past the header hides it, any scroll back up
/// of at least six pixels shows it, and it stays shown while it holds focus or its menu is open.
/// The header is found from its panel, `panel_id`.
pub(crate) fn watch_scroll_hide(
    panel_id: String,
    mut on_change: impl FnMut(bool) + 'static,
) -> Watcher {
    let mut eval = document::eval(
        "const panelId = await dioxus.recv();\n\
         let anchor = window.scrollY;\n\
         let hidden = false;\n\
         const update = () => {\n\
           const header = document.getElementById(panelId)?.closest('[data-ui-site-header]');\n\
           const y = window.scrollY;\n\
           let next = hidden;\n\
           if (!header || !Number.isFinite(y)) next = false;\n\
           else if (header.dataset.state === 'open' || header.matches(':focus-within') || y <= Math.max(header.offsetHeight || 0, 8)) { anchor = y; next = false; }\n\
           else if (Math.abs(y - anchor) >= 6) { next = y > anchor; anchor = y; }\n\
           if (next !== hidden) { hidden = next; dioxus.send(next); }\n\
         };\n\
         window.addEventListener('scroll', update, { passive: true });\n\
         document.addEventListener('focusin', update);\n\
         while ((await dioxus.recv()) !== 'stop') update();\n\
         window.removeEventListener('scroll', update);\n\
         document.removeEventListener('focusin', update);",
    );
    let _ = eval.send(panel_id);

    spawn(async move {
        while let Ok(value) = eval.recv::<bool>().await {
            on_change(value);
        }
    });

    Watcher { eval }
}

/// Whether a hide-on-scroll `SiteHeader` is hidden, tracked on web and desktop while `panel_id`
/// is set. Always `false` during server rendering and on Dioxus Native.
pub(crate) fn use_scroll_hidden(panel_id: Option<&str>) -> Signal<bool> {
    let panel_id = panel_id.map(str::to_string);
    let mut hidden = use_signal(|| false);
    let mut watcher = use_hook(|| CopyValue::new(None::<Watcher>));

    use_effect(use_reactive((&panel_id,), move |(panel_id,)| {
        if let Some(previous) = watcher.write().take() {
            previous.stop();
        }

        if *hidden.peek() {
            hidden.set(false);
        }

        if let Some(panel_id) = panel_id {
            let next = watch_scroll_hide(panel_id, move |value| {
                if *hidden.peek() != value {
                    hidden.set(value);
                }
            });
            watcher.set(Some(next));
        }
    }));

    use_drop(move || {
        if let Some(previous) = watcher.write().take() {
            previous.stop();
        }
    });

    hidden
}

/// Reports the index of the active section among `ids` while the page scrolls, like
/// `getLumenActiveAnchorIndex`: the last heading whose top passed the landing line, or the last
/// one at the end of the document.
pub(crate) fn watch_active_section(
    ids: Vec<String>,
    offset: f64,
    mut on_change: impl FnMut(usize) + 'static,
) -> Watcher {
    let mut eval = document::eval(
        "const [ids, offset] = await dioxus.recv();\n\
         let frame = 0;\n\
         let last = -1;\n\
         const length = value => Number.parseFloat(value) || 0;\n\
         const update = () => {\n\
           frame = 0;\n\
           const scroller = document.scrollingElement ?? document.documentElement;\n\
           const maximum = scroller.scrollHeight - scroller.clientHeight;\n\
           let active = 0;\n\
           if (maximum > 0 && scroller.scrollTop > 0 && scroller.scrollTop >= maximum - 1) {\n\
             active = ids.length - 1;\n\
           } else {\n\
             const padding = length(getComputedStyle(scroller).scrollPaddingTop);\n\
             for (let index = 0; index < ids.length; index++) {\n\
               const target = document.getElementById(ids[index]);\n\
               if (!target) continue;\n\
               const line = Math.max(offset, padding + length(getComputedStyle(target).scrollMarginTop));\n\
               if (target.getBoundingClientRect().top > line + 1) break;\n\
               active = index;\n\
             }\n\
           }\n\
           if (active !== last) { last = active; dioxus.send(active); }\n\
         };\n\
         const schedule = () => { frame ||= requestAnimationFrame(update); };\n\
         window.addEventListener('scroll', schedule, { passive: true });\n\
         window.addEventListener('resize', schedule, { passive: true });\n\
         update();\n\
         while ((await dioxus.recv()) !== 'stop') schedule();\n\
         if (frame) cancelAnimationFrame(frame);\n\
         window.removeEventListener('scroll', schedule);\n\
         window.removeEventListener('resize', schedule);",
    );
    let _ = eval.send((ids, offset));

    spawn(async move {
        while let Ok(value) = eval.recv::<usize>().await {
            on_change(value);
        }
    });

    Watcher { eval }
}

/// Reports when the element with `id` scrolls into view (`IntersectionObserver`). Send `"refresh"`
/// to observe it again, so a sentinel that stays visible after a load fires once more.
pub(crate) fn watch_visible(
    id: String,
    root_margin: String,
    mut on_visible: impl FnMut() + 'static,
) -> Watcher {
    let mut eval = document::eval(
        "const [id, rootMargin] = await dioxus.recv();\n\
         const target = document.getElementById(id);\n\
         if (!target || typeof IntersectionObserver !== 'function') return;\n\
         const observer = new IntersectionObserver(entries => {\n\
           if (entries.some(entry => entry.isIntersecting)) dioxus.send(true);\n\
         }, { rootMargin });\n\
         observer.observe(target);\n\
         while ((await dioxus.recv()) !== 'stop') { observer.unobserve(target); observer.observe(target); }\n\
         observer.disconnect();",
    );
    let _ = eval.send((id, root_margin));

    spawn(async move {
        while eval.recv::<bool>().await.is_ok() {
            on_visible();
        }
    });

    Watcher { eval }
}

/// Whether the window has scrolled past `threshold` pixels, tracked on web and desktop.
///
/// `Some(false)` during server rendering and while `threshold` is `None`; `None` once the
/// renderer turns out to have no scroll position to read, as on Dioxus Native.
pub(crate) fn use_scroll_past(threshold: Option<f64>) -> Signal<Option<bool>> {
    let mut past = use_signal(|| Some(false));
    let mut watcher = use_hook(|| CopyValue::new(None::<Watcher>));

    use_effect(use_reactive((&threshold,), move |(threshold,)| {
        if let Some(previous) = watcher.write().take() {
            previous.stop();
        }

        match threshold {
            Some(threshold) => {
                let next = watch_scroll_past(threshold, move |value| {
                    if *past.peek() != value {
                        past.set(value);
                    }
                });
                watcher.set(Some(next));
            }
            None => {
                if *past.peek() != Some(false) {
                    past.set(Some(false));
                }
            }
        }
    }));

    use_drop(move || {
        if let Some(previous) = watcher.write().take() {
            previous.stop();
        }
    });

    past
}

/// Mirrors a `SiteHeader` sheet, like the `sheet` mode of lumen-core's
/// `createLumenSiteHeaderController`. It reports whether the popover panel is open after every
/// toggle, moves focus to the close button when the sheet opens and back to the toggle when
/// Escape, the close button, or an outside press hides it, and hides the sheet itself after a
/// plain link click, when focus leaves it, and when the header grows wide enough to hide the
/// toggle. It returns without reporting when the panel is missing or the browser has no Popover
/// API.
const SITE_HEADER_SHEET_SCRIPT: &str = r#"
const panelId = await dioxus.recv();
const doc = document;
const view = window;
const panel = doc.getElementById(panelId);
const root = panel instanceof HTMLElement ? panel.closest('[data-ui-site-header]') : null;
if (!root || !panel.hasAttribute('popover') || !('showPopover' in panel)) return;
const owned = selector =>
  Array.from(root.querySelectorAll(selector)).find(element => element.closest('[data-ui-site-header]') === root);
const toggle = owned('[data-ui-site-header-toggle]');
const closeButton = owned('[data-slot="site-header-close"]');
if (!(toggle instanceof HTMLElement)) return;
const isOpen = () => {
  try { return panel.matches(':popover-open'); } catch { return false; }
};
// CSS hides the toggle once the header is wide enough to show the navigation inline.
const collapsed = () => view.getComputedStyle(toggle).display !== 'none';
const focusAway = active => active === null || active === doc.body;
// A close this script starts (a followed link, focus leaving, a wider header) leaves focus alone.
let keepFocus = false;
const hide = restoreFocus => {
  if (!isOpen()) return;
  keepFocus = !restoreFocus;
  try { panel.hidePopover(); } catch { keepFocus = false; }
};
const onToggle = event => {
  if (event.target !== panel) return;
  const restoreFocus = !keepFocus;
  const active = doc.activeElement;
  const focusInside = active instanceof Node && panel.contains(active);
  keepFocus = false;
  const open = isOpen();
  dioxus.send(open);
  // The open sheet covers the toggle, so focus moves to its close button instead.
  if (open) {
    if (!focusInside) closeButton?.focus({ preventScroll: true });
    return;
  }
  if (restoreFocus && (focusInside || focusAway(active))) toggle.focus({ preventScroll: true });
};
// Client routers cancel the click to navigate in place, so a cancelled click still closes the
// sheet; a modified click opens another tab and keeps it open.
const onClick = event => {
  if (!isOpen() || event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  if (event.target instanceof Element && event.target.closest('a[href]')) hide(false);
};
// The sheet is not modal, so focus moving behind it closes it.
const onFocusOut = event => {
  const next = event.relatedTarget;
  if (next instanceof Node && !panel.contains(next)) hide(false);
};
const onResize = () => {
  if (!isOpen() || collapsed()) return;
  const active = doc.activeElement;
  // The browser may already have dropped focus from the close button the wider layout hides.
  const focusLost = active === closeButton || focusAway(active);
  hide(false);
  // The same links now sit inline in the header.
  if (focusLost) panel.querySelector('a[href]')?.focus({ preventScroll: true });
};
panel.addEventListener('toggle', onToggle);
panel.addEventListener('click', onClick);
panel.addEventListener('focusout', onFocusOut);
view.addEventListener('resize', onResize, { passive: true });
const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(onResize) : null;
observer?.observe(root);
dioxus.send(isOpen());
while ((await dioxus.recv()) !== 'stop') dioxus.send(isOpen());
observer?.disconnect();
view.removeEventListener('resize', onResize);
panel.removeEventListener('focusout', onFocusOut);
panel.removeEventListener('click', onClick);
panel.removeEventListener('toggle', onToggle);
"#;

/// Runs `SITE_HEADER_SHEET_SCRIPT` for the sheet panel with `panel_id` and reports whether the
/// sheet is open, once at the start and after every toggle. Reports nothing where the renderer
/// cannot run the script, as on Dioxus Native, or the browser has no Popover API.
pub(crate) fn watch_site_header_sheet(
    panel_id: String,
    mut on_change: impl FnMut(bool) + 'static,
) -> Watcher {
    let mut eval = document::eval(SITE_HEADER_SHEET_SCRIPT);
    let _ = eval.send(panel_id);

    spawn(async move {
        while let Ok(open) = eval.recv::<bool>().await {
            on_change(open);
        }
    });

    Watcher { eval }
}

/// Whether a `SiteHeader` sheet is open, mirrored from its native popover on web and desktop.
///
/// `None` during server rendering, while `panel_id` is `None` (the header is not a sheet), and
/// where the script cannot run or the browser has no Popover API, as on Dioxus Native, so the
/// toggle keeps the server markup's lack of `aria-expanded` there.
pub(crate) fn use_site_header_sheet(panel_id: Option<&str>) -> Signal<Option<bool>> {
    let mut open = use_signal(|| None::<bool>);
    let mut watcher = use_hook(|| CopyValue::new(None::<Watcher>));
    let panel_id = panel_id.map(str::to_string);

    use_effect(use_reactive((&panel_id,), move |(panel_id,)| {
        if let Some(previous) = watcher.write().take() {
            previous.stop();
        }

        if open.peek().is_some() {
            open.set(None);
        }

        if let Some(panel_id) = panel_id {
            let next = watch_site_header_sheet(panel_id, move |value| {
                if *open.peek() != Some(value) {
                    open.set(Some(value));
                }
            });
            watcher.set(Some(next));
        }
    }));

    use_drop(move || {
        if let Some(previous) = watcher.write().take() {
            previous.stop();
        }
    });

    open
}

/// Keep the offset on the parent so sibling sticky elements can consume it. Own the browser
/// listeners for exactly the lifetime of this panel, including changes to its id.
pub(crate) fn use_site_header_layout(panel_id: &str, mut open: Signal<bool>) {
    let mut watcher = use_hook(|| CopyValue::new(None::<Watcher>));
    let panel_id = panel_id.to_owned();
    use_effect(use_reactive((&panel_id,), move |(id,)| {
        if let Some(old) = watcher.write().take() {
            old.stop();
        }
        let mut eval = document::eval(
            r#"
const panel = document.getElementById(await dioxus.recv());
const root = panel?.closest('[data-ui-site-header]');
const parent = root?.parentElement;
if (!parent) return;
const property = '--ui-site-header-offset';
const original = parent.style.getPropertyValue(property);
const update = () => parent.style.setProperty(property, root.offsetHeight + 'px');
const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(update) : null;
observer?.observe(root);
update();
const controller = new AbortController();
const { signal } = controller;
const selector = 'details[data-slot="site-header-submenu"][open]';
const close = except => {
  for (const menu of root.querySelectorAll(selector)) if (menu !== except) menu.open = false;
};
document.addEventListener('click', e => {
  if (e.button || e.metaKey || e.shiftKey || e.altKey || e.ctrlKey) return;
  close(e.target.closest('a[href]') ? null : e.target.closest('details'));
}, { signal });
root.addEventListener('focusout', e => {
  if (e.relatedTarget instanceof Element) close(e.relatedTarget.closest('details'));
}, { signal });
root.addEventListener('keydown', e => {
  if (e.key !== 'Escape' || e.isComposing || e.defaultPrevented) return;
  const menu = e.target.closest(selector);
  if (!menu) return;
  e.preventDefault();
  e.stopPropagation();
  menu.open = false;
  menu.querySelector('summary')?.focus();
}, { signal, capture: true });
document.addEventListener('astro:before-swap', () => {
  close();
  if (panel.hidePopover && panel.matches(':popover-open')) panel.hidePopover();
  dioxus.send(false);
}, { signal });
await dioxus.recv();
controller.abort();
observer?.disconnect();
parent.style.setProperty(property, original);
"#,
        );
        let _ = eval.send(id);
        spawn(async move {
            while let Ok(value) = eval.recv::<bool>().await {
                open.set(value);
            }
        });
        watcher.set(Some(Watcher { eval }));
    }));
    use_drop(move || {
        if let Some(old) = watcher.write().take() {
            old.stop();
        }
    });
}

/// Track stacked sticky notices for the lifetime of their mounted views.
pub(crate) fn use_banner_layout(key: Option<&str>) {
    let key = key.map(str::to_string);
    let mut watcher = use_hook(|| CopyValue::new(None::<Watcher>));
    use_effect(use_reactive((&key,), move |(key,)| {
        if let Some(old) = watcher.write().take() {
            old.stop();
        }
        let Some(key) = key else { return };
        let eval = document::eval(
            r"
const key = await dioxus.recv();
const selector = '[data-lumen-banner]';
const node = [...document.querySelectorAll(selector)].find(el => el.dataset.lumenBanner === key);
if (!node) return;
const scope = node.closest('[data-ui-banner-scope]') ?? document.documentElement;
const style = scope.style;
const name = '--ui-banner-height';
const stack = scope[Symbol.for('lumen.banners')] ??= { members: new Set(), previous: style.getPropertyValue(name) };
stack.members.add(node);
function update() {
  let height = 0;
  for (const el of document.querySelectorAll(selector)) {
    if (!stack.members.has(el)) continue;
    el.style.setProperty('--ui-banner-offset', height + 'px');
    height += el.getBoundingClientRect().height;
  }
  style.setProperty(name, height + 'px');
}
const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(update) : null;
observer?.observe(node);
window.addEventListener('resize', update);
update();
await dioxus.recv();
observer?.disconnect();
window.removeEventListener('resize', update);
node.style.removeProperty('--ui-banner-offset');
stack.members.delete(node);
if (stack.members.size) update();
else {
  style.setProperty(name, stack.previous);
  delete scope[Symbol.for('lumen.banners')];
}
",
        );
        let _ = eval.send(key);
        watcher.set(Some(Watcher { eval }));
    }));
    use_drop(move || {
        if let Some(old) = watcher.write().take() {
            old.stop();
        }
    });
}
