{% include links.md %}


{% if sampletabs_ctrl_already_loaded != true %}
{% assign sampletabs_ctrl_already_loaded = true %}

<script src="{{ smarkform_umd_dld_link }}?v={{ site.time | date: '%s' }}"></script>
<script src="https://cdn.jsdelivr.net/npm/ace-builds@1.43.6/src-min-noconflict/ace.js" crossorigin="anonymous"></script>
<script>
if (typeof ace !== 'undefined') {
    ace.config.set('basePath', 'https://cdn.jsdelivr.net/npm/ace-builds@1.43.6/src-min-noconflict/');
    ace.config.set('useWorker', false);
}
var SMARKFORM_EDITOR_KINDS = ['html', 'css', 'js', 'data', 'assets'];
var SMARKFORM_ACE_MIN_LINES = 5;
var SMARKFORM_ACE_MAX_LINES = 35;
/* Minimum iframe height applied when no explicit minHeight is given. Matches the
   .smarkform-preview-frame CSS min-height so short content never collapses the
   preview into nothing. This is the only default floor — it is never derived
   from the HTML source, so the auto-sized height always reflects the truly
   rendered content rather than a guess based on the amount of markup. */
var SMARKFORM_MIN_HEIGHT_PX = 75;
/* Explicit minHeight values are expressed as a % of the viewport and clamped to
   this range. */
var SMARKFORM_HEIGHT_PCT_MIN = 25;
var SMARKFORM_HEIGHT_PCT_MAX = 90;
/* Breathing room added to the measured content height. */
var SMARKFORM_AUTOSIZE_SLACK = 20;
/* After the first measurement the content is re-sampled a few times within a
   short window and the largest value wins. Async-initializing examples (mixins,
   masks, lists...) render additional content shortly after the iframe has
   finished loading; re-sampling sizes them to that final content instead of
   locking in a premature (too small) height. */
var SMARKFORM_AUTOSIZE_RETRIES = 3;
var SMARKFORM_AUTOSIZE_RETRY_DELAY = 150;
/* Maximum number of iframes that may be initializing concurrently.
   High-priority tasks (visible or user-activated) bypass this limit; once the
   active count exceeds it due to those bursts, lower-priority tasks are held
   back until active renders return to at/below this number. */
var SMARKFORM_MAX_CONCURRENT_RENDERS = 3;
var SMARKFORM_MAXIMIZED_CONTAINER = null;
var SMARKFORM_MAXIMIZED_INERT_STATE = [];
var SMARKFORM_MAXIMIZED_SCROLL = null;
function smarkformAnimateMaximizedGeometry(container, before, after) {
    if (
        !container.animate
        || !before
        || !after.width
        || !after.height
        || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)
    ) return;
    var dx = before.left - after.left;
    var dy = before.top - after.top;
    var sx = before.width / after.width;
    var sy = before.height / after.height;
    container.animate([
        {
            transformOrigin: 'top left',
            transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + sx + ',' + sy + ')',
        },
        {transformOrigin: 'top left', transform: 'none'},
    ], {
        duration: 280,
        easing: 'cubic-bezier(.2,.8,.2,1)',
    });
}
function smarkformSyncMaximizedLogo(container) {
    if (!container || !container.classList.contains('smarkform-maximized')) return;
    var bar = container.querySelector('.tab-labels');
    var group = container.querySelector('.smarkform-tab-label-group');
    var brand = container.querySelector('.smarkform-maximized-brand');
    var logo = brand && brand.querySelector('img');
    if (!bar || !group || !brand || !logo) return;

    var tabsWidth = Array.prototype.reduce.call(group.children, function(total, tab) {
        var style = window.getComputedStyle(tab);
        return total + tab.offsetWidth
            + (parseFloat(style.marginLeft) || 0)
            + (parseFloat(style.marginRight) || 0);
    }, 0);
    var brandStyle = window.getComputedStyle(brand);
    var height = logo.offsetHeight || 30;
    var freeWidth = bar.clientWidth - tabsWidth
        - (parseFloat(brandStyle.paddingLeft) || 0)
        - (parseFloat(brandStyle.marginRight) || 0)
        - 4;
    var compact = freeWidth < height * 4.1;
    var dark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    var source = compact
        ? (dark ? logo.dataset.compactDark : logo.dataset.compactLight)
        : (dark ? logo.dataset.fullDark : logo.dataset.fullLight);
    if (source && logo.getAttribute('src') !== source) logo.setAttribute('src', source);
    brand.classList.toggle('smarkform-maximized-brand-compact', compact);
}
function smarkformObserveMaximizedLogo(container, observe) {
    if (!container) return;
    if (!observe) {
        if (container.__smarkformLogoResizeObserver) {
            container.__smarkformLogoResizeObserver.disconnect();
            container.__smarkformLogoResizeObserver = null;
        }
        return;
    }
    var bar = container.querySelector('.tab-labels');
    if (!bar || typeof ResizeObserver === 'undefined') return;
    if (!container.__smarkformLogoResizeObserver) {
        container.__smarkformLogoResizeObserver = new ResizeObserver(function() {
            smarkformSyncMaximizedLogo(container);
        });
    }
    container.__smarkformLogoResizeObserver.observe(bar);
}
window.addEventListener('resize', function() {
    smarkformSyncMaximizedLogo(SMARKFORM_MAXIMIZED_CONTAINER);
});
if (window.matchMedia) {
    var smarkformColorScheme = window.matchMedia('(prefers-color-scheme: dark)');
    var smarkformUpdateMaximizedLogo = function() {
        smarkformSyncMaximizedLogo(SMARKFORM_MAXIMIZED_CONTAINER);
    };
    if (smarkformColorScheme.addEventListener) {
        smarkformColorScheme.addEventListener('change', smarkformUpdateMaximizedLogo);
    } else if (smarkformColorScheme.addListener) {
        smarkformColorScheme.addListener(smarkformUpdateMaximizedLogo);
    }
}
function smarkformGetFocusable(root) {
    if (!root || !root.querySelectorAll) return [];
    return Array.prototype.filter.call(
        root.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), iframe, [tabindex]:not([tabindex="-1"])'),
        function(node) {
            return node.tabIndex >= 0 && !node.hidden && node.getClientRects().length > 0;
        }
    );
}
function smarkformSyncMaximizeButton(container, maximized) {
    var button = container && container.querySelector('.smarkform-maximize-btn');
    if (!button) return;
    button.textContent = maximized ? '🗗 ' : '🗖 ';
    button.title = maximized ? 'Restore' : 'Maximize';
    button.setAttribute('aria-label', maximized ? 'Restore' : 'Maximize');
    button.setAttribute('aria-pressed', maximized ? 'true' : 'false');
}
function smarkformSyncFrameMaximized(container, maximized) {
    var iframe = container && container.querySelector('.smarkform-preview-frame');
    var body = iframe && iframe.contentDocument && iframe.contentDocument.body;
    if (!body) return;
    body.classList.toggle('smarkform-maximized', maximized);
    body.classList.toggle('smarkform-has-editor', iframe.dataset.hasEditor === '1');
}
function smarkformSyncPreviewQr(container) {
    if (!container || !container.classList.contains('smarkform-maximized')) return;
    var iframe = container.querySelector('.smarkform-preview-frame');
    var doc = iframe && iframe.contentDocument;
    var qr = doc && doc.querySelector('.smarkform-maximized-qr');
    var link = qr && qr.querySelector('a');
    var image = qr && qr.querySelector('img');
    var urlText = qr && qr.querySelector('.smarkform-maximized-qr-url');
    if (!link || !image) return;
    var shareUrl = new URL(window.location.href);
    shareUrl.hash = container.id + ':preview_fs';
    link.href = shareUrl.href;
    image.src = 'https://api.qrserver.com/v1/create-qr-code/?size=320x320&format=png&data='
        + encodeURIComponent(shareUrl.href);
    if (urlText) urlText.textContent = shareUrl.href;
}
function smarkformSyncMaximizedHash(container, maximized) {
    if (!container || !container.id) return;
    var marker = window.location.hash.slice(1).replace(/_fs$/, '');
    var belongsToContainer = marker === container.id
        || marker.indexOf(container.id + ':') === 0
        || marker.indexOf(container.id + '@') === 0;
    if (!belongsToContainer) {
        var activeTab = container.querySelector('.tab-label-active');
        marker = container.id + (activeTab ? ':' + activeTab.dataset.tab : '');
    } else if (marker === container.id) {
        var defaultTab = container.querySelector('.tab-label-active');
        if (defaultTab) marker += ':' + defaultTab.dataset.tab;
    }
    var nextHash = '#' + marker + (maximized ? '_fs' : '');
    if (window.location.hash !== nextHash) {
        window.history.replaceState(window.history.state, '', nextHash);
    }
}
function smarkformSetBackgroundInert(container) {
    SMARKFORM_MAXIMIZED_INERT_STATE = [];
    var branch = container;
    while (branch && branch !== document.body) {
        var parent = branch.parentElement;
        if (!parent) break;
        Array.prototype.forEach.call(parent.children, function(sibling) {
            if (sibling === branch) return;
            SMARKFORM_MAXIMIZED_INERT_STATE.push([sibling, sibling.inert]);
            sibling.inert = true;
        });
        branch = parent;
    }
}
function smarkformRestoreBackgroundInert() {
    SMARKFORM_MAXIMIZED_INERT_STATE.forEach(function(saved) {
        saved[0].inert = saved[1];
    });
    SMARKFORM_MAXIMIZED_INERT_STATE = [];
}
/* Ace's minLines/maxLines size the editor by line count and write an inline
   pixel height. In fullscreen, source tabs should instead fill the available
   .tab-content height; restore the line-based sizing when leaving fullscreen. */
function smarkformSyncMaximizedAceEditors(container, maximized) {
    if (!container || !container.querySelectorAll) return;
    container.querySelectorAll('.tab-content > .smarkform-ace-editor').forEach(function(div) {
        if (div.closest('.smarkform-assets-data-source, .smarkform-assets-extra-source')) return;
        var editor = div.env && div.env.editor;
        if (editor && typeof editor.setOptions === 'function') {
            editor.setOptions({
                minLines: maximized ? 0 : SMARKFORM_ACE_MIN_LINES,
                maxLines: maximized ? 0 : SMARKFORM_ACE_MAX_LINES
            });
            editor.resize(true);
        }
    });
}
function smarkformSetMaximized(container, maximized, restoreFocus, syncHash) {
    if (!container) return;
    if (maximized) {
        if (SMARKFORM_MAXIMIZED_CONTAINER && SMARKFORM_MAXIMIZED_CONTAINER !== container) {
            smarkformSetMaximized(SMARKFORM_MAXIMIZED_CONTAINER, false, false, false);
        }
        if (container.classList.contains('smarkform-maximized')) return;
        var before = container.getBoundingClientRect();
        SMARKFORM_MAXIMIZED_CONTAINER = container;
        SMARKFORM_MAXIMIZED_SCROLL = {x: window.scrollX, y: window.scrollY};
        container.classList.add('smarkform-maximized');
        smarkformSyncMaximizedAceEditors(container, true);
        container.setAttribute('role', 'dialog');
        container.setAttribute('aria-modal', 'true');
        container.setAttribute('aria-label', 'Maximized example');
        document.documentElement.classList.add('smarkform-has-maximized-sampletab');
        document.body.classList.add('smarkform-has-maximized-sampletab');
        smarkformSetBackgroundInert(container);
        smarkformSyncMaximizeButton(container, true);
        smarkformSyncFrameMaximized(container, true);
        smarkformSyncPreviewQr(container);
        smarkformSyncMaximizedLogo(container);
        smarkformObserveMaximizedLogo(container, true);
        smarkformAnimateMaximizedGeometry(container, before, container.getBoundingClientRect());
        if (syncHash !== false) smarkformSyncMaximizedHash(container, true);
        var maximizeButton = container.querySelector('.smarkform-maximize-btn');
        if (maximizeButton) maximizeButton.focus();
        return;
    }
    if (!container.classList.contains('smarkform-maximized')) return;
    var before = container.getBoundingClientRect();
    container.classList.remove('smarkform-maximized');
    smarkformSyncMaximizedAceEditors(container, false);
    container.removeAttribute('role');
    container.removeAttribute('aria-modal');
    container.removeAttribute('aria-label');
    document.documentElement.classList.remove('smarkform-has-maximized-sampletab');
    document.body.classList.remove('smarkform-has-maximized-sampletab');
    smarkformRestoreBackgroundInert();
    smarkformSyncMaximizeButton(container, false);
    smarkformSyncFrameMaximized(container, false);
    smarkformObserveMaximizedLogo(container, false);
    if (syncHash !== false) smarkformSyncMaximizedHash(container, false);
    if (SMARKFORM_MAXIMIZED_CONTAINER === container) SMARKFORM_MAXIMIZED_CONTAINER = null;
    var iframe = container.querySelector('.smarkform-preview-frame');
    if (iframe && iframe.__smarkformData) {
        smarkformAutosize(iframe, iframe.__smarkformData, false, true);
    }
    var savedScroll = SMARKFORM_MAXIMIZED_SCROLL;
    SMARKFORM_MAXIMIZED_SCROLL = null;
    window.requestAnimationFrame(function() {
        if (restoreFocus && savedScroll) window.scrollTo(savedScroll.x, savedScroll.y);
        smarkformAnimateMaximizedGeometry(container, before, container.getBoundingClientRect());
        if (!restoreFocus) return;
        var button = container.querySelector('.smarkform-maximize-btn');
        if (!button) return;
        try { button.focus({preventScroll: true}); }
        catch (_error) { button.focus(); }
    });
}
document.addEventListener('keydown', function(event) {
    var container = SMARKFORM_MAXIMIZED_CONTAINER;
    if (!container) return;
    if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        smarkformSetMaximized(container, false, true);
        return;
    }
    if (event.key !== 'Tab') return;
    var focusable = smarkformGetFocusable(container);
    if (!focusable.length) {
        event.preventDefault();
        var button = container.querySelector('.smarkform-maximize-btn');
        if (button) button.focus();
        return;
    }
    var active = document.activeElement;
    if (event.shiftKey && (active === focusable[0] || !container.contains(active))) {
        event.preventDefault();
        focusable[focusable.length - 1].focus();
    } else if (!event.shiftKey && active === focusable[focusable.length - 1]) {
        event.preventDefault();
        focusable[0].focus();
    }
}, true);
function smarkformBindFrameMaximizeKeys(iframe, container) {
    var doc = iframe && iframe.contentDocument;
    if (!doc || doc.__smarkformMaximizeKeysBound) return;
    doc.__smarkformMaximizeKeysBound = true;
    doc.addEventListener('keydown', function(event) {
        if (SMARKFORM_MAXIMIZED_CONTAINER !== container) return;
        if (event.key === 'Escape') {
            event.preventDefault();
            event.stopPropagation();
            smarkformSetMaximized(container, false, true);
            return;
        }
        if (event.key !== 'Tab') return;
        var innerFocusable = smarkformGetFocusable(doc);
        if (!innerFocusable.length) return;
        var firstOrLast = event.shiftKey
            ? doc.activeElement === innerFocusable[0]
            : doc.activeElement === innerFocusable[innerFocusable.length - 1];
        if (!firstOrLast) return;
        event.preventDefault();
        var outerFocusable = smarkformGetFocusable(container);
        var frameIndex = outerFocusable.indexOf(iframe);
        var targetIndex = event.shiftKey ? frameIndex - 1 : frameIndex + 1;
        if (targetIndex < 0 || targetIndex >= outerFocusable.length) {
            targetIndex = event.shiftKey ? outerFocusable.length - 1 : 0;
        }
        if (outerFocusable[targetIndex]) outerFocusable[targetIndex].focus();
    }, true);
}
/* Minimum iframe height for a given data object, in pixels:
   - data.minHeight (explicit override from the template) → that % of the
     viewport, clamped to [25, 90];
   - otherwise → SMARKFORM_MIN_HEIGHT_PX.
   The explicit value is a genuine floor: the iframe never goes below it, but it
   only binds when the measured content is shorter than it. */
function smarkformMinHeightPx(data) {
    if (typeof data.minHeight === 'number' && data.minHeight > 0) {
        var pct = Math.max(SMARKFORM_HEIGHT_PCT_MIN, Math.min(SMARKFORM_HEIGHT_PCT_MAX, data.minHeight));
        return Math.round(window.innerHeight * pct / 100);
    }
    return SMARKFORM_MIN_HEIGHT_PX;
}
/* Preserve the reader's document position while the preview iframe is measured
   or resized. Browsers can apply outer-page scroll anchoring to intermediate
   iframe-height changes, moving the page away from a focused field inside it. */
function smarkformRestoreOuterScroll(x, y) {
    function restore() {
        if (window.scrollX !== x || window.scrollY !== y) {
            window.scrollTo({left: x, top: y, behavior: 'instant'});
        }
    }
    restore();
    window.requestAnimationFrame(restore);
}
/* Measure the true rendered content height of the example document.
   The iframe is temporarily collapsed to 0px so scrollHeight reflects the content
   itself and not the iframe's own height (html/body would otherwise stretch to
   it). Maximized previews fill their available pane and skip this measurement.
   In normal editor mode, editorCss forces
   height:100%/overflow:hidden on html, body, #myForm and its flex child, which
   makes scrollHeight circular; those rules are temporarily overridden with
   inline styles (higher specificity), then restored so the flex layout re-applies
   on the final sized iframe. Returns -1 when the document is not ready. */
function smarkformMeasureContent(iframe) {
    var doc = iframe.contentDocument;
    if (!doc || !doc.documentElement) return -1;
    var outerScrollX = window.scrollX, outerScrollY = window.scrollY;
    var prevH = iframe.style.height;
    iframe.style.height = '0';
    var h = -1;
    try {
        if (iframe.dataset.hasEditor === '1') {
            var html = doc.documentElement, body = doc.body;
            var myForm = doc.querySelector('#myForm');
            var myFormDiv = myForm ? myForm.firstElementChild : null;
            var demoDiv = myFormDiv ? myFormDiv.firstElementChild : null;
            var saved = [
                [html, 'height', html.style.height], [html, 'overflow', html.style.overflow],
                [body, 'height', body.style.height], [body, 'overflow', body.style.overflow]
            ];
            if (myForm) saved.push([myForm, 'height', myForm.style.height]);
            if (myFormDiv) { saved.push([myFormDiv, 'height', myFormDiv.style.height]); saved.push([myFormDiv, 'overflow', myFormDiv.style.overflow]); }
            if (demoDiv) { saved.push([demoDiv, 'flexGrow', demoDiv.style.flexGrow], [demoDiv, 'flexShrink', demoDiv.style.flexShrink], [demoDiv, 'flexBasis', demoDiv.style.flexBasis], [demoDiv, 'minHeight', demoDiv.style.minHeight]); }
            html.style.height = 'auto'; html.style.overflow = 'visible';
            body.style.height = 'auto'; body.style.overflow = 'visible';
            if (myForm) myForm.style.height = 'auto';
            if (myFormDiv) { myFormDiv.style.height = 'auto'; myFormDiv.style.overflow = 'visible'; }
            if (demoDiv) { demoDiv.style.flexGrow = '0'; demoDiv.style.flexShrink = '0'; demoDiv.style.flexBasis = 'auto'; demoDiv.style.minHeight = ''; }
            /* With editor mode's flex stack, the body can overflow the root's
               fixed height while documentElement.scrollHeight reports only
               that root height. Measure both so long demos don't clip the
               playground action row or editor below them. */
            h = Math.max(html.scrollHeight, body.scrollHeight);
            saved.forEach(function(s) { s[0].style[s[1]] = s[2]; });
        } else {
            h = doc.documentElement.scrollHeight;
        }
    } catch (e) { h = -1; }
    iframe.style.height = prevH;
    smarkformRestoreOuterScroll(outerScrollX, outerScrollY);
    return h;
}
/* Apply a measured natural height to the iframe. `minHeight` is a floor (see
   smarkformMinHeightPx); tall examples may extend beyond the viewport and grow
   the outer page. */
function smarkformApplySize(iframe, data, naturalH) {
    var outerScrollX = window.scrollX, outerScrollY = window.scrollY;
    var minH = smarkformMinHeightPx(data);
    iframe.style.height = Math.max(minH, naturalH + SMARKFORM_AUTOSIZE_SLACK) + 'px';
    smarkformRestoreOuterScroll(outerScrollX, outerScrollY);
}
/* Observe preview DOM changes so list additions, disclosure toggles, and other
   content changes resize the iframe after the initial render as well. */
function smarkformWatchContent(iframe) {
    var doc = iframe.contentDocument;
    if (!doc || !doc.body || typeof MutationObserver === 'undefined') return;
    if (iframe.__smarkformContentObserver) iframe.__smarkformContentObserver.disconnect();
    if (iframe.__smarkformContentResizeTimer) clearTimeout(iframe.__smarkformContentResizeTimer);
    var observer = new MutationObserver(function(records) {
        var relevant = records.some(function(record) {
            var target = record.target;
            if (target === doc.documentElement || target === doc.body) return false;
            if (record.type === 'attributes' && target.nodeType === 1
                && (target.id === 'myForm'
                    || target.classList.contains('smarkform-editor-stack')
                    || target.getAttribute('data-smark-name') === 'demo')) return false;
            return record.type === 'childList' || record.type === 'characterData'
                || record.type === 'attributes';
        });
        if (!relevant) return;
        if (iframe.__smarkformContentResizeTimer) clearTimeout(iframe.__smarkformContentResizeTimer);
        iframe.__smarkformContentResizeTimer = setTimeout(function() {
            iframe.__smarkformContentResizeTimer = null;
            if (!iframe.isConnected || iframe.contentDocument !== doc) return;
            smarkformAutosize(iframe, iframe.__smarkformData, false, true);
        }, 120);
    });
    observer.observe(doc.body, {
        subtree: true,
        childList: true,
        characterData: true,
        attributes: true,
        attributeFilter: ['class', 'style', 'hidden', 'open']
    });
    iframe.__smarkformContentObserver = observer;
}
/* Auto-size to measured content. The initial render is sampled a few times,
   keeping the largest value while async examples settle. Later DOM changes are
   remeasured at their current height so removing/collapsing content also removes
   excess space. */
function smarkformAutosize(iframe, data, editorModeChanged = false, contentChanged = false) {
    if (
        iframe.contentDocument
        && iframe.contentDocument.body
        && iframe.contentDocument.body.classList.contains('smarkform-maximized')
    ) return;
    if (
        (!editorModeChanged && !contentChanged && iframe.dataset.smarkformAutosized === '1')
        || (iframe.__smarkformSizing && !editorModeChanged)
    ) {
        if (contentChanged && iframe.__smarkformSizing) iframe.__smarkformPendingResize = true;
        return;
    }
    var sizeToken = (iframe.__smarkformSizeToken || 0) + 1;
    iframe.__smarkformSizeToken = sizeToken;
    var naturalH = smarkformMeasureContent(iframe);
    if (naturalH <= 0) return; /* document not rendered yet — onload or the Preview tab will retry */
    iframe.__smarkformSizing = true;
    smarkformApplySize(iframe, data, naturalH);
    if (contentChanged) {
        var updatesRemaining = SMARKFORM_AUTOSIZE_RETRIES;
        (function settleContentChange() {
            setTimeout(function() {
                if (iframe.__smarkformSizeToken !== sizeToken) return;
                var currentH = smarkformMeasureContent(iframe);
                if (currentH > 0) {
                    naturalH = currentH;
                    smarkformApplySize(iframe, data, naturalH);
                }
                if (--updatesRemaining > 0) { settleContentChange(); return; }
                iframe.dataset.smarkformAutosized = '1';
                iframe.__smarkformSizing = false;
                if (iframe.__smarkformPendingResize) {
                    iframe.__smarkformPendingResize = false;
                    smarkformAutosize(iframe, data, false, true);
                }
            }, SMARKFORM_AUTOSIZE_RETRY_DELAY);
        })();
        return;
    }
    var remaining = SMARKFORM_AUTOSIZE_RETRIES;
    (function settle() {
        setTimeout(function() {
            if (iframe.__smarkformSizeToken !== sizeToken) return;
            var nh = smarkformMeasureContent(iframe);
            if (nh > naturalH) { naturalH = nh; smarkformApplySize(iframe, data, naturalH); }
            if (--remaining > 0) { settle(); }
            else {
                iframe.dataset.smarkformAutosized = '1';
                iframe.__smarkformSizing = false;
                if (iframe.__smarkformPendingResize) {
                    iframe.__smarkformPendingResize = false;
                    smarkformAutosize(iframe, data, false, true);
                }
            }
        }, SMARKFORM_AUTOSIZE_RETRY_DELAY);
    })();
}
var SMARKFORM_VIEWPORT_RESIZE_TIMER = null;
window.addEventListener('resize', function() {
    if (SMARKFORM_VIEWPORT_RESIZE_TIMER) clearTimeout(SMARKFORM_VIEWPORT_RESIZE_TIMER);
    SMARKFORM_VIEWPORT_RESIZE_TIMER = setTimeout(function() {
        SMARKFORM_VIEWPORT_RESIZE_TIMER = null;
        smarkformSyncMaximizedAceEditors(SMARKFORM_MAXIMIZED_CONTAINER, true);
        document.querySelectorAll('.smarkform-preview-frame').forEach(function(iframe) {
            if (iframe.dataset.smarkformAutosized === '1' && iframe.__smarkformData) {
                smarkformAutosize(iframe, iframe.__smarkformData, false, true);
            }
        });
    }, 120);
});
/* Extract the opening tag, inner content, closing tag, and any sibling elements
   that follow the root element (e.g. <template> nodes for mixin examples).
   The root element is expected to be a <div id="myForm..."> or <form id="myForm..."> */
function smarkformExtractWrapperAndInner(htmlSrc) {
    var s = htmlSrc.trim();
    var before = ''; /* leading non-root content (e.g. CDN <script> tags, HTML comments) */
    /* Extract leading non-root elements that appear before the form container.
       Some documentation examples include <script> tags (for CDN library loading)
       before the actual form element. Skip those so the form element is correctly
       identified as the root wrapper, while preserving them as siblings. */
    while (s.length) {
        var m = s.match(/^\s*<script[\s>][\s\S]*?<\/script>\s*/i);
        if (m) { before += m[0]; s = s.slice(m[0].length); continue; }
        m = s.match(/^\s*<!--[\s\S]*?-->\s*/);
        if (m) { before += m[0]; s = s.slice(m[0].length); continue; }
        break;
    }
    /* Find the end of the first opening tag (handle quoted attribute values) */
    var i = 0, inQ = null;
    while (i < s.length) {
        var c = s[i];
        if (inQ) { if (c === inQ) inQ = null; }
        else if (c === '"' || c === "'") { inQ = c; }
        else if (c === '>') break;
        i++;
    }
    var openTagEnd = i + 1;
    /* Extract the root element tag name so we can track nesting depth correctly.
       Using depth-tracking avoids falsely matching a </template> or other closing
       tag that belongs to a sibling element appended after the root's </div>. */
    var tnMatch = s.slice(0, openTagEnd).match(/^<([A-Za-z][A-Za-z0-9]*)/);
    var tn = tnMatch ? tnMatch[1].toLowerCase() : 'div';
    var reOpen = new RegExp('<' + tn + '[\\s>\\/]', 'i');
    var reClose = new RegExp('<\\/' + tn + '\\s*>', 'i');
    var depth = 1, j = openTagEnd, closeStart = -1;
    while (j < s.length && depth > 0) {
        var rem = s.slice(j);
        var no = rem.search(reOpen);
        var nc = rem.search(reClose);
        if (nc < 0) break;
        if (no >= 0 && no < nc) { depth++; j += no + 1; }
        else { depth--; if (depth === 0) closeStart = j + nc; j += nc + 1; }
    }
    if (closeStart < 0) closeStart = s.lastIndexOf('</');
    var closeEnd = s.indexOf('>', closeStart) + 1;
    return {
        before: before, /* content to prepend before the root wrapper */
        openTag: s.slice(0, openTagEnd),
        inner: s.slice(openTagEnd, closeStart),
        closeTag: s.slice(closeStart, closeEnd),
        after: s.slice(closeEnd) /* sibling elements after root (e.g. <template> for mixins) */
    };
}
/* Build the SmarkForm playground editor HTML from htmlSource.
   The htmlSource is expected to contain a root wrapper (e.g. <div id="myForm...">...inner...</div>)
   optionally followed by sibling <template> elements.
   The inner content is placed in a "demo" subform, with Export/Import/Reset/Clear buttons
   and a JSON editor textarea — all implemented as SmarkForm components.
   Sibling <template> elements are preserved after the outer container, NOT inside the demo subform. */
function smarkformReindentHtml(content, spaces) {
    /* Prepend `spaces` additional spaces to every non-blank line. */
    var pad = '';
    for (var i = 0; i < spaces; i++) pad += ' ';
    return content.split('\n').map(function(line) {
        return line.trim() ? pad + line : line;
    }).join('\n');
}
function smarkformBuildEditorHtml(htmlSrc, hasDemoValue) {
    var p = smarkformExtractWrapperAndInner(htmlSrc);
    return (p.before || '') + p.openTag + '\n'
        + '    <div class="smarkform-editor-stack">\n'
        + '        <div data-smark-name="demo">\n'
        + smarkformReindentHtml(p.inner, 8)
        + '        </div>\n'
        + '        <div class="smarkform-editor-actions-rail">\n'
        + '          <div class="smarkform-editor-actions">\n'
        + '<span><button\n'
        + '    data-smark=\'{"action":"export","context":"demo","target":"../editor"}\'\n'
        + '    title="Export \'demo\' subform to \'editor\' textarea"\n'
        + '    ><span class="smarkform-editor-arrow-vertical" aria-hidden="true">\u2b07\ufe0f</span><span class="smarkform-editor-arrow-horizontal" aria-hidden="true">\u27a1\ufe0f</span> Export</button></span>\n'
        + '<span><button\n'
        + '    data-smark=\'{"action":"import","context":"demo","target":"../editor","set_default":false}\'\n'
        + '    title="Import \'editor\' textarea contents to \'demo\' subform"\n'
        + '    ><span class="smarkform-editor-arrow-vertical" aria-hidden="true">\u2b06\ufe0f</span><span class="smarkform-editor-arrow-horizontal" aria-hidden="true">\u2b05\ufe0f</span> Import</button></span>\n'
        + '<span' + (hasDemoValue ? '' : ' style="visibility: hidden"') + '><button\n'
        + '    data-smark=\'{"action":"reset"}\'\n'
        + '    title="Reset the form to its default values"\n'
        + '    >\u267b\ufe0f Reset</button></span>\n'
        + '<span><button\n'
        + '    data-smark=\'{"action":"clear","context":"demo"}\'\n'
        + '    title="Clear the whole form"\n'
        + '    >\u274c Clear</button></span>\n'
        + '          </div>\n'
        + '          <div class="smarkform-maximized-qr-hint" aria-hidden="true">Scan QR on your device <span class="smarkform-maximized-qr-hint-arrow">→</span></div>\n'
        + '        </div>\n'
+ '<div class="smarkform-json-editor">\n'
+ '<textarea\n'
+ '    placeholder="JSON playground editor"\n'
+ '    data-smark=\'{"name":"editor","type":"input"}\'\n'
+ '    class="smarkform-json-editor-input"\n'
+ '></textarea>\n'
+ '<button type="button" class="smarkform-editor-clear" aria-label="Clear JSON playground" title="Clear JSON playground">❌</button>\n'
+ '</div>\n'
        + '        <div class="smarkform-maximized-qr" title="Drag to enlarge QR; drag again to restore"><a target="_blank" rel="noopener" aria-label="Open this example in a fullscreen preview"><img alt="QR code linking to this example preview"><div class="smarkform-maximized-qr-url" aria-hidden="true"></div></a></div>\n'
        + '    </div>\n'
        + p.closeTag
        + (p.after || ''); /* append sibling <template> elements outside the form */
}
/* Render SmarkForm example into an iframe. srcs = {html, assets, css, js, hasEditor}
   done (optional): called when the iframe has finished loading, used by the
   render scheduler to know when a slot has freed up. */
function smarkformRenderIframe(iframe, data, srcs, done) {
    var hasEditor = !!srcs.hasEditor;
    var previousHasEditor = iframe.dataset.hasEditor;
    if (iframe.__smarkformContentObserver) {
        iframe.__smarkformContentObserver.disconnect();
        iframe.__smarkformContentObserver = null;
    }
    if (iframe.__smarkformContentResizeTimer) {
        clearTimeout(iframe.__smarkformContentResizeTimer);
        iframe.__smarkformContentResizeTimer = null;
    }
    iframe.__smarkformSizeToken = (iframe.__smarkformSizeToken || 0) + 1;
    iframe.__smarkformSizing = false;
    iframe.__smarkformPendingResize = false;
    iframe.dataset.smarkformAutosized = '';
    iframe.__smarkformEditorModeChanged = (
        previousHasEditor !== undefined
        && previousHasEditor !== (hasEditor ? '1' : '')
    );
    iframe.__smarkformData = data;
    var spinner = iframe.closest('.smarkform_example') ? iframe.closest('.smarkform_example').querySelector('.smarkform-preview-spinner') : null;
    if (spinner) spinner.style.display = 'flex';
    iframe.style.display = 'none';
     var baseCss = 'body:not(.smarkform-maximized) #myForm{width:98vw;box-sizing:border-box;}'
         + 'button[data-smark]{padding:.5em;margin:0 4px;}'
         /* Faking a browser-default disabled look; example CSS comes later and can override it.
            Opacity/filter survive the later dark-mode button color override. */
         + 'button:disabled{opacity:.45;filter:grayscale(.75);cursor:not-allowed;}'
         + '.smarkform-json-editor{position:relative;}'
         + '.smarkform-editor-clear{position:absolute;right:.45rem;bottom:.45rem;width:1.5rem;height:1.5rem;margin:0;padding:0;border:0;border-radius:50%;background:#c62828;color:#fff;font-size:.8rem;line-height:1;opacity:0;pointer-events:none;transition:opacity .15s ease;}'
         + '.smarkform-json-editor:hover .smarkform-editor-clear{opacity:1;pointer-events:auto;}'
          + '.smarkform-editor-clear:hover{background:#8e0000;}';
     baseCss += '.smarkform-editor-arrow-horizontal{display:none;}.smarkform-maximized-qr{display:none;}.smarkform-maximized-qr-hint{display:none;}.smarkform-maximized-qr-url{display:none;}.smarkform-maximized-qr-footer{display:none;}';
    var darkModeCss = 'body{background:#202020!important;color:#e9e9e9!important}'
        + 'label{color:#e9e9e9!important}'
        + 'input,textarea,select,button{background:#3a3a3a!important;color:#e9e9e9!important;border-color:#44434d!important}'
        + 'a{color:#8c7aff!important}';
      var editorCss = hasEditor
          ? 'html,body{height:100%;margin:0;padding:0;overflow:hidden;}#myForm{height:100%;}body:not(.smarkform-maximized) .smarkform-editor-stack{display:flex;flex-direction:column;align-items:stretch;gap:1em;width:98vw;box-sizing:border-box;}body:not(.smarkform-maximized) [data-smark-name="demo"]{flex:1 1 auto;} .smarkform-editor-actions{display:flex;justify-content:space-evenly;}body:not(.smarkform-maximized) .smarkform-json-editor-input{resize:vertical;min-height:16em;max-height:24em;flex:1 1 auto;width:98vw;box-sizing:border-box;}'
          : '';
      var outerContainer = iframe.closest('.tab-container');
      var isMaximized = !!(outerContainer && outerContainer.classList.contains('smarkform-maximized'));
      var bodyClasses = (isMaximized ? 'smarkform-maximized ' : '') + (hasEditor ? 'smarkform-has-editor' : '');
      var maximizedCss = 'html.smarkform-maximized,body.smarkform-maximized{height:100%;margin:0;box-sizing:border-box;}'
          + 'body.smarkform-maximized:not(.smarkform-has-editor){min-height:100%;overflow:auto;display:flex;flex-direction:column;}'
          + 'body.smarkform-maximized #myForm{width:100%!important;max-width:none!important;min-height:100%;box-sizing:border-box;}'
          + 'body.smarkform-maximized:not(.smarkform-has-editor) #myForm{display:flex;flex:1 0 auto;flex-direction:column;align-items:center;justify-content:flex-start;min-height:0!important;}'
          + 'body.smarkform-maximized:not(.smarkform-has-editor) #myForm>:not(script):not(template){width:fit-content;max-width:100%;}'
          + 'body.smarkform-maximized.smarkform-has-editor{overflow:hidden;}'
          + 'body.smarkform-maximized.smarkform-has-editor #myForm{display:flex;flex-direction:column;height:100%;overflow:hidden;}'
          + 'body.smarkform-maximized.smarkform-has-editor .smarkform-editor-stack{display:flex;flex:1 1 auto;flex-direction:column;gap:.5rem;width:100%;height:100%;min-height:0;box-sizing:border-box;}'
          + 'body.smarkform-maximized.smarkform-has-editor [data-smark-name="demo"]{display:flex;flex:1 1 0;min-height:0;flex-direction:column;align-items:center;justify-content:flex-start;overflow:auto;}'
          + 'body.smarkform-maximized.smarkform-has-editor [data-smark-name="demo"]>:not(script):not(template){width:fit-content;max-width:100%;}'
           + 'body.smarkform-maximized.smarkform-has-editor .smarkform-editor-actions{display:flex;flex:0 0 auto;flex-direction:column;align-items:stretch;justify-content:flex-start;gap:.35rem;}'
           + 'body.smarkform-maximized.smarkform-has-editor .smarkform-json-editor{display:flex;flex:1 1 35%;flex-direction:column;min-height:0;width:100%;}'
           + 'body.smarkform-maximized.smarkform-has-editor .smarkform-json-editor-input{flex:1 1 auto;width:100%!important;height:100%;min-height:0!important;max-height:none!important;resize:none;}'
           + 'body.smarkform-maximized.smarkform-has-editor .smarkform-editor-actions-rail{min-height:0;overflow:visible;display:flex;flex-direction:column;align-items:stretch;}'
            + 'body.smarkform-maximized.smarkform-has-editor .smarkform-maximized-qr-hint{display:block;margin-top:auto;padding-top:.75rem;color:#555;font:italic 1.1rem/1.35 system-ui,sans-serif;text-align:right;}'
            + 'body.smarkform-maximized:not(.smarkform-has-editor) .smarkform-maximized-qr-footer{display:flex;flex-direction:column;align-items:flex-end;gap:.35rem;width:fit-content;max-width:min(14rem,92vw);margin:auto .5rem .5rem auto;padding-top:1rem;} '
            + 'body.smarkform-maximized:not(.smarkform-has-editor) .smarkform-maximized-qr-footer .smarkform-maximized-qr-hint{display:block;margin-top:0;padding-top:0;color:#555;font:italic 1.1rem/1.35 system-ui,sans-serif;text-align:right;} '
            + 'body.smarkform-maximized:not(.smarkform-has-editor) .smarkform-maximized-qr-footer .smarkform-maximized-qr{display:flex;min-width:0;min-height:0;align-items:center;justify-content:center;text-align:center;touch-action:none;cursor:grab;user-select:none;}'
           + 'body.smarkform-maximized.smarkform-has-editor .smarkform-editor-actions>span{display:flex;flex:0 0 auto;}'
           + 'body.smarkform-maximized.smarkform-has-editor .smarkform-editor-actions button{width:100%;white-space:nowrap;}'
           + 'body.smarkform-maximized.smarkform-has-editor .smarkform-editor-arrow-vertical{display:none;}'
           + 'body.smarkform-maximized.smarkform-has-editor .smarkform-editor-arrow-horizontal{display:inline;}'
           + 'body.smarkform-maximized .smarkform-maximized-qr{display:flex;min-width:0;min-height:0;align-items:center;justify-content:center;text-align:center;touch-action:none;cursor:grab;user-select:none;}'
           + 'body.smarkform-maximized .smarkform-maximized-qr a{display:flex;max-width:100%;flex-direction:column;align-items:center;gap:.5rem;color:inherit;text-decoration:none;font:.8rem/1.3 system-ui,sans-serif;}'
           + 'body.smarkform-maximized .smarkform-maximized-qr img{display:block;width:min(100%,18rem);max-height:70vh;aspect-ratio:1;object-fit:contain;background:#fff;-webkit-user-drag:none;}'
            + 'body.smarkform-maximized .smarkform-maximized-qr.smarkform-maximized-qr-fullscreen{position:fixed!important;inset:0!important;z-index:9999;display:flex!important;flex-direction:column;align-items:center;justify-content:space-evenly;background:#fff;margin:0!important;padding:1rem!important;box-sizing:border-box;grid-column:auto!important;grid-row:auto!important;cursor:grabbing;}'
            + 'body.smarkform-maximized .smarkform-maximized-qr.smarkform-maximized-qr-fullscreen a{width:min(92vw,70rem)!important;height:100vh;justify-content:space-evenly;max-width:92vw!important;max-height:none!important;gap:1rem;}'
            + 'body.smarkform-maximized .smarkform-maximized-qr.smarkform-maximized-qr-fullscreen img{width:min(62vmin,calc(100vh - 12rem))!important;height:min(62vmin,calc(100vh - 12rem))!important;max-width:92vw!important;max-height:calc(100vh - 12rem)!important;}'
            + 'body.smarkform-maximized .smarkform-maximized-qr.smarkform-maximized-qr-fullscreen .smarkform-maximized-qr-url{display:block;width:calc(100vw - 2rem);max-width:calc(100vw - 2rem);color:#111;font:600 clamp(1.1rem,3.2vw,2.8rem)/1.3 ui-monospace,SFMono-Regular,Menlo,monospace;text-align:center;overflow-wrap:anywhere;word-break:break-word;user-select:text;}'
           + '@media (orientation:landscape){body.smarkform-maximized.smarkform-has-editor #myForm>.smarkform-editor-stack{display:grid;grid-template-columns:minmax(0,1fr) minmax(16rem,34vw) minmax(8rem,18vw);grid-template-rows:minmax(0,1fr) auto;gap:.5rem .75rem;align-items:stretch;}body.smarkform-maximized.smarkform-has-editor [data-smark-name="demo"]{grid-column:1;grid-row:1/3;}body.smarkform-maximized.smarkform-has-editor .smarkform-editor-actions-rail{grid-column:2;grid-row:2;}body.smarkform-maximized.smarkform-has-editor .smarkform-json-editor{grid-column:2/4;grid-row:1;width:100%;height:100%;overflow:hidden;}body.smarkform-maximized.smarkform-has-editor .smarkform-maximized-qr{grid-column:3;grid-row:2;}}'
           + '@media (orientation:portrait){body.smarkform-maximized.smarkform-has-editor #myForm>.smarkform-editor-stack{display:grid;grid-template-columns:minmax(0,1fr) minmax(7rem,30vw);grid-template-rows:minmax(0,1fr) minmax(0,30vh) auto;grid-template-rows:minmax(0,1fr) minmax(0,30dvh) auto;gap:.4rem;}body.smarkform-maximized.smarkform-has-editor [data-smark-name="demo"]{grid-column:1/3;grid-row:1;}body.smarkform-maximized.smarkform-has-editor .smarkform-json-editor{grid-column:1/3;grid-row:2;min-height:0;overflow:hidden;}body.smarkform-maximized.smarkform-has-editor .smarkform-editor-actions-rail{grid-column:1;grid-row:3;}body.smarkform-maximized.smarkform-has-editor .smarkform-maximized-qr{grid-column:2;grid-row:3;}body.smarkform-maximized.smarkform-has-editor .smarkform-maximized-qr img{width:min(100%,24vh);max-height:24vh;}body.smarkform-maximized.smarkform-has-editor .smarkform-json-editor-input{max-height:100%!important;}}';
    var S = 'script';
     var runtimeJs = data.jsRuntime && data.jsRuntime !== '-' ? data.jsRuntime : '';
     var jsSrc = [srcs.js, runtimeJs].filter(Boolean).join('\n');
    var sTag = jsSrc ? '\u003c' + S + '\u003e(function(){\n' + jsSrc + '\n})();\u003c/' + S + '\u003e' : '';
    iframe.dataset.hasEditor = hasEditor ? '1' : '';
    var qrFooter = hasEditor ? '' : '<div class="smarkform-maximized-qr-footer"><div class="smarkform-maximized-qr-hint" aria-hidden="true">Scan QR on your device <span class="smarkform-maximized-qr-hint-arrow">→</span></div><div class="smarkform-maximized-qr" title="Drag to enlarge QR; drag again to restore"><a target="_blank" rel="noopener" aria-label="Open this example in a fullscreen preview"><img alt="QR code linking to this example preview"><div class="smarkform-maximized-qr-url" aria-hidden="true"></div></a></div></div>';
    iframe.srcdoc = '<!DOCTYPE html>'
        + '\u003chtml\u003e\u003chead\u003e'
        + '\u003cmeta charset="UTF-8"\u003e'
        + '\u003c' + S + ' src="' + data.smarkformUrl + '"\u003e\u003c/' + S + '\u003e'
         + '\u003cstyle\u003e' + baseCss + '\n' + editorCss + '\n' + (srcs.css || '') + '\n' + maximizedCss + '\u003c/style\u003e'
        + '\u003c/head\u003e\u003cbody class="' + bodyClasses + '"\u003e'
        + (srcs.html || '')
        + (srcs.assets || '')
        + qrFooter
        + sTag
         + '\u003c/body\u003e\u003c/html\u003e';
    iframe.onload = function() {
        if (spinner) spinner.style.display = 'none';
        this.style.display = 'block';
        smarkformBindFrameMaximizeKeys(this, outerContainer);
        smarkformSyncPreviewQr(outerContainer);
        /* Inject dark mode CSS into the iframe's document when system prefers dark */
         try {
            if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
                var doc = this.contentDocument || this.contentWindow.document;
                if (doc && doc.head) {
                    var ds = doc.createElement('style');
                    ds.textContent = darkModeCss;
                    doc.head.appendChild(ds);
                }
            }
         } catch(e) {}
        try {
            var clearEditor = this.contentDocument.querySelector('.smarkform-editor-clear');
            var editorTextarea = this.contentDocument.querySelector('.smarkform-json-editor textarea[data-smark]');
            if (clearEditor && editorTextarea) {
                clearEditor.addEventListener('click', function() {
                    editorTextarea.value = '';
                    editorTextarea.dispatchEvent(new Event('input', {bubbles: true}));
                    editorTextarea.dispatchEvent(new Event('change', {bubbles: true}));
                    editorTextarea.focus();
                });
            }
        } catch(e) {}
        try {
            var qr = this.contentDocument.querySelector('.smarkform-maximized-qr');
            if (qr) {
                var moved = false, startX = 0, startY = 0, suppressClick = false;
                qr.addEventListener('pointerdown', function(e) {
                    if (e.button !== 0) return;
                    moved = false; startX = e.clientX; startY = e.clientY; suppressClick = false;
                    if (qr.setPointerCapture) qr.setPointerCapture(e.pointerId);
                });
                qr.addEventListener('pointermove', function(e) {
                    if (Math.abs(e.clientX - startX) + Math.abs(e.clientY - startY) > 10) moved = true;
                });
                function endDrag() {
                    if (!moved) return;
                    suppressClick = true;
                    var fullscreen = qr.classList.toggle('smarkform-maximized-qr-fullscreen');
                    qr.title = fullscreen ? 'Drag to restore QR' : 'Drag to enlarge QR; drag again to restore';
                }
                qr.addEventListener('pointerup', endDrag);
                qr.addEventListener('pointercancel', function() { moved = false; });
                qr.addEventListener('click', function(e) {
                    if (!suppressClick) return;
                    suppressClick = false;
                    e.preventDefault();
                    e.stopPropagation();
                }, true);
                qr.addEventListener('dragstart', function(e) { e.preventDefault(); });
            }
        } catch(e) {}
        /* Auto-size this render to current content. The content observer keeps
           the frame in sync afterward. */
        try {
            var editorModeChanged = !!this.__smarkformEditorModeChanged;
            this.__smarkformEditorModeChanged = false;
            smarkformWatchContent(this);
            smarkformAutosize(this, data, editorModeChanged);
        } catch(e) {}
        if (done) done();
    };
}
/* ─── Render scheduler ─────────────────────────────────────────────────────
   Shared by all sampletabs instances on the page.
   Controls when each example iframe is rendered, limiting concurrency while
   favouring visible and user-activated examples.

   Priority values (lower = higher priority):
     0  user-activated  – user clicked the Preview tab   → always runs immediately
     1  visible + selected=preview                       → always runs immediately
     2  visible (near viewport via IntersectionObserver) → always runs immediately
     3  selected=preview (not yet visible)               → respects MAX limit
     4  everything else                                  → respects MAX limit

   Tie-breaking within the same priority level: document order (task.index).
   Anti-starvation: document order ensures lower-priority tasks drain in a
   predictable sequence once high-priority work is done. */
var smarkformRenderScheduler = (function() {
    var queue    = [];
    var taskMap  = new Map(); /* iframe → queued task; enables O(1) lookup for markVisible/activate */
    var active   = 0;
    var MAX      = SMARKFORM_MAX_CONCURRENT_RENDERS;
    function taskPriority(t) {
        if (t.userActivated)                return 0;
        if (t.visible && t.selectedPreview) return 1;
        if (t.visible)                      return 2;
        if (t.selectedPreview)              return 3;
        return 4;
    }
    function run(task) {
        active++;
        taskMap.delete(task.iframe); /* task is now running; remove from lookup map */
        task.fn(function() { active--; schedule(); });
    }
    function schedule() {
        queue.sort(function(a, b) {
            var pa = taskPriority(a), pb = taskPriority(b);
            return pa !== pb ? pa - pb : a.index - b.index;
        });
        var i = 0;
        while (i < queue.length) {
            var t = queue[i];
            /* Silently discard tasks that were canceled by a direct re-render
               (edit mode toggle, run button, etc.) before the scheduler got to them. */
            if (t.canceled) { queue.splice(i, 1); taskMap.delete(t.iframe); continue; }
            /* High-priority tasks (priority ≤ 2) bypass the concurrency limit.
               Normal-priority tasks wait until active count is below the cap. */
            if (taskPriority(t) <= 2 || active < MAX) {
                queue.splice(i, 1);
                run(t);
            } else {
                i++;
            }
        }
    }
    return {
        enqueue: function(task) { queue.push(task); taskMap.set(task.iframe, task); schedule(); },
        /* Mark the task for the given iframe as viewport-visible and reschedule. */
        markVisible: function(iframe) {
            var t = taskMap.get(iframe);
            if (t) { t.visible = true; schedule(); }
        },
        /* User explicitly activated the Preview tab: promote to highest priority. */
        activate: function(iframe) {
            var t = taskMap.get(iframe);
            if (t) { t.userActivated = true; schedule(); }
        }
    };
})();
/* Escape HTML special chars for display in non-edit mode (unchanged source tabs). */
function smarkformEscapeHtml(str) {
    return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
/* Create and return an Ace editor instance inside the given tab element.
   Falls back to a plain contenteditable block if Ace is unavailable. */
function smarkformMakeAceEditor(tab, mode, content) {
    tab.innerHTML = '';
    var fillHeight = !!(
        tab.classList.contains('tab-content')
        && !tab.closest('.smarkform-assets-data-source, .smarkform-assets-extra-source')
        && tab.closest('.tab-container.smarkform-maximized')
    );
    if (typeof ace !== 'undefined') {
        var div = document.createElement('div');
        div.className = 'smarkform-ace-editor';
        tab.appendChild(div);
        var ed = ace.edit(div);
        ed.setTheme(
            (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches)
                ? 'ace/theme/monokai'
                : 'ace/theme/textmate'
        );
        ed.session.setMode(mode);
        ed.setValue(content, -1);
        ed.setOptions({
            minLines: fillHeight ? 0 : SMARKFORM_ACE_MIN_LINES,
            maxLines: fillHeight ? 0 : SMARKFORM_ACE_MAX_LINES,
            wrap: false, showPrintMargin: false, tabSize: 2, useSoftTabs: true
        });
        return ed;
    }
    /* Fallback: plain contenteditable pre (no syntax highlighting) */
    var pre = document.createElement('pre');
    pre.className = 'smarkform-ace-editor smarkform-ace-fallback';
    pre.contentEditable = 'true';
    pre.textContent = content;
    tab.appendChild(pre);
    return {
        getValue: function() { return pre.textContent; },
        setValue: function(v) { pre.textContent = v; },
        destroy: function() {},
        resize: function() {}
    };
}
document.addEventListener('DOMContentLoaded', function() {
    var tabContainers = document.querySelectorAll('.tab-container');
    tabContainers.forEach(function(container, containerIndex) {
        var tabs = container.querySelectorAll('.tab-label');
        var contents = container.querySelectorAll('.tab-content');
        /* --- Tab switching --- */
        var selectTab = function(tab, index) {
            tabs.forEach(function(t) { t.classList.remove('tab-label-active'); });
            contents.forEach(function(c) { c.classList.remove('tab-active'); });
            tab.classList.add('tab-label-active');
            contents[index].classList.add('tab-active');
            /* If the user explicitly opens the Preview tab, promote the render task
               to the highest priority so it starts immediately, even if queued. */
            var frame = contents[index].querySelector('.smarkform-preview-frame');
            if (frame) {
                smarkformRenderScheduler.activate(frame);
                /* Remeasure when Preview becomes visible, then keep it synced
                   with content changes and viewport reflow. */
                try {
                    if (frame.__smarkformData) {
                        smarkformAutosize(frame, frame.__smarkformData, false, true);
                    }
                } catch(e) {}
            }
            /* Resize any Ace editors in the newly visible tab. */
            SMARKFORM_EDITOR_KINDS.forEach(function(k) {
                if (aceEditors[k] && aceEditors[k].resize) aceEditors[k].resize();
            });
            smarkformSyncPreviewQr(container);
        };
        tabs.forEach(function(tab, index) {
            tab.addEventListener('click', function(event) {
                if (tab.hasAttribute('href')) {
                    event.preventDefault();
                    /* Tabs are view state, not separate history stops. Keep the
                       deep link shareable without making Back revisit each tab. */
                    var href = tab.getAttribute('href')
                        + (container.classList.contains('smarkform-maximized') ? '_fs' : '');
                    if (window.location.hash !== href) {
                        window.history.replaceState(window.history.state, '', href);
                    }
                }
                selectTab(tab, index);
            });
        });
        /* Hash-addressable tabs: #example-id:preview. Add _fs to enter the
           maximized overlay, for example #example-id:preview_fs. */
        var applyHashTab = function(scrollToTab) {
            var rawMarker = window.location.hash.slice(1);
            var openFullscreen = rawMarker.slice(-3) === '_fs';
            var marker = openFullscreen ? rawMarker.slice(0, -3) : rawMarker;
            var tabName = marker === container.id ? container.dataset.defaultTab : null;
            var isLegacyTabFragment = false;
            var markerMatchesContainer = marker === container.id;
            if (tabName === null) {
                for (var separator of [':', '@']) {
                    var prefix = container.id + separator;
                    if (marker.indexOf(prefix) === 0) {
                        tabName = marker.slice(prefix.length);
                        isLegacyTabFragment = separator === '@';
                        markerMatchesContainer = true;
                        break;
                    }
                }
            }
            var tab = Array.prototype.find.call(tabs, function(candidate) {
                return candidate.dataset.tab === tabName;
            });
            var validTarget = markerMatchesContainer && (marker === container.id || !!tab);
            if (openFullscreen && validTarget) {
                /* The site may enable smooth scrolling. Finish the initial
                   hash scroll synchronously before maximize saves window.scrollY,
                   so Restore/Escape return to the example rather than the top. */
                container.scrollIntoView({block: 'start', behavior: 'instant'});
            }
            smarkformSetMaximized(container, !!(openFullscreen && validTarget), false, false);
            if (!validTarget) return;
            if (tab && !tab.classList.contains('tab-label-active')) {
                selectTab(tab, Array.prototype.indexOf.call(tabs, tab));
            }
            /* Legacy @ fragments and the _fs alias have no native anchor target.
               Scroll on initial load for @; fullscreen deep links also scroll
               before opening so Escape restores the reader at the example. */
            if (scrollToTab && isLegacyTabFragment && tab) {
                window.requestAnimationFrame(function() {
                    window.requestAnimationFrame(function() {
                        container.scrollIntoView({block: 'start'});
                    });
                });
            }
        };
        window.addEventListener('hashchange', function() { applyHashTab(false); });
        /* --- Source data and preview iframe --- */
        var srcEl = container.querySelector('.smarkform-src-data');
        var iframe = container.querySelector('.smarkform-preview-frame');
        if (!srcEl || !iframe) return;
        var data = JSON.parse(srcEl.textContent);
        var r = function(s) { return (s && s !== '-') ? s.replace(/\$\$/g, '') : ''; };
        /* demoValue is JSON already, so show the data script in a readable
           format without requiring every example author to reindent it. */
        var formatDemoDataScripts = function() {
            if (data.demoValue === '-' || typeof data.demoValue === 'undefined') return;
            var value;
            try {
                value = typeof data.demoValue === 'string'
                    ? JSON.parse(data.demoValue)
                    : data.demoValue;
            } catch (_error) {
                return;
            }
            var jsonFor = function(payload) {
                return JSON.stringify(payload, null, 2)
                    .replace(/</g, '\\u003c')
                    .replace(/>/g, '\\u003e')
                    .replace(/&/g, '\\u0026');
            };
            var scriptFor = function(payload) {
                var json = jsonFor(payload);
                return '<script id="demo-data" type="application/json">\n'
                    + json + '\n</' + 'script>';
            };
            var highlightJson = function(json) {
                var output = '';
                var append = function(className, value) {
                    output += '<span class="' + className + '">'
                        + smarkformEscapeHtml(value) + '</span>';
                };
                for (var index = 0; index < json.length;) {
                    var character = json[index];
                    if (/\s/.test(character)) {
                        output += character;
                        index++;
                    } else if (character === '"') {
                        var end = index + 1;
                        while (end < json.length) {
                            if (json[end] === '\\') { end += 2; continue; }
                            if (json[end] === '"') { end++; break; }
                            end++;
                        }
                        append('s2', json.slice(index, end));
                        index = end;
                    } else if (/[{}[\],:]/.test(character)) {
                        append('p', character);
                        index++;
                    } else {
                        var number = /^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/.exec(json.slice(index));
                        if (number) {
                            var numberClass = /[.eE]/.test(number[0]) ? 'mf' : 'mi';
                            append(numberClass, number[0]);
                            index += number[0].length;
                            continue;
                        }
                        var keyword = /^(?:true|false|null)/.exec(json.slice(index));
                        if (keyword) {
                            append('kc', keyword[0]);
                            index += keyword[0].length;
                            continue;
                        }
                        output += smarkformEscapeHtml(character);
                        index++;
                    }
                }
                return output;
            };
            var highlightedScriptFor = function(payload) {
                return '<span class="nt">&lt;script </span>'
                    + '<span class="na">id=</span><span class="s">"demo-data"</span> '
                    + '<span class="na">type=</span><span class="s">"application/json"</span>'
                    + '<span class="nt">&gt;</span>\n'
                    + highlightJson(jsonFor(payload))
                    + '\n<span class="nt">&lt;/script&gt;</span>';
            };
            data.demoDataScript = scriptFor(value);
            data.demoDataScriptWithEditor = scriptFor({demo: value});
            container.querySelectorAll('.smarkform-demo-data-variant').forEach(function(variant) {
                var code = variant.querySelector('pre code');
                if (!code) return;
                var payload = variant.dataset.demoDataMode === 'editor'
                    ? {demo: value}
                    : value;
                code.innerHTML = highlightedScriptFor(payload);
            });
        };
        formatDemoDataScripts();
        var showEditor = !!data.showEditor;
        var includeEditor = false;
        var editMode = false;
        var savedContents = {};
        var aceEditors = {};
        applyHashTab(true);
        var syncAssetsDataVariants = function() {
            /* The reader-facing Assets tab shows the example's own payload by
               default. Only source-edit mode exposes the editor-wrapped JSON. */
            var useEditor = editMode && includeEditor;
            var mode = useEditor ? 'editor' : 'plain';
            container.querySelectorAll('.smarkform-demo-data-variant').forEach(function(source) {
                source.hidden = source.dataset.demoDataMode !== mode;
            });
        };
        syncAssetsDataVariants();
        var previewSrcs = function() {
            var useEditor = editMode ? includeEditor : showEditor;
            /* The copyable demo-data script is prepended to the example source in
               either preview mode. The Liquid template provides a plain or
               playground-wrapped payload while the JS accessor stays identical. */
            var jsHeadSrc = useEditor
                ? (data.jsHeadDisplayWithEditor || data.jsHead)
                : (data.jsHeadDisplay || data.jsHead);
            var demoDataScript = (
                useEditor
                    ? data.demoDataScriptWithEditor
                    : data.demoDataScript
            );
            if (!demoDataScript || demoDataScript === '-') {
                demoDataScript = '';
            }
            var assetsSource = r(data.assetsSource);
            var exampleHtml = r(data.htmlSource);
            var editableHtml = useEditor
                ? smarkformBuildEditorHtml(
                    exampleHtml,
                    !!(data.demoValue && data.demoValue !== '-')
                )
                : exampleHtml;
            var css = [r(data.css), r(data.cssHidden)].filter(Boolean).join('\n');
            if (useEditor) {
                css = css.replace(/#myForm\b/g, '[data-smark-name="demo"]');
            }
            return {
                html: [demoDataScript, editableHtml].filter(Boolean).join('\n'),
                htmlSource: editableHtml,
                demoDataScript: demoDataScript,
                /* Supporting assets stay separate from the authored HTML and JS tabs. */
                assets: assetsSource,
                css:  css,
                js:   [r(jsHeadSrc), r(data.jsHidden), r(data.jsSource)].filter(Boolean).join('\n'),
                hasEditor: useEditor
            };
        };
        var activatePreview = function() {
            var previewEl = container.querySelector('.tab-content-preview');
            var idx = Array.prototype.indexOf.call(contents, previewEl);
            if (idx < 0) return;
            tabs.forEach(function(t) { t.classList.remove('tab-label-active'); });
            contents.forEach(function(c) { c.classList.remove('tab-active'); });
            if (tabs[idx]) tabs[idx].classList.add('tab-label-active');
            previewEl.classList.add('tab-active');
        };
        var populateEditable = function() {
            var srcs = previewSrcs();
            /* Destroy any lingering Ace editors before recreating */
            Object.keys(aceEditors).forEach(function(k) { aceEditors[k].destroy(); });
            aceEditors = {};
            var htmlTab = container.querySelector('.tab-content-html');
            if (htmlTab) {
                savedContents.html = htmlTab.innerHTML;
                aceEditors.html = smarkformMakeAceEditor(htmlTab, 'ace/mode/html', srcs.htmlSource);
            }
            var cssTab = container.querySelector('.tab-content-css');
            if (cssTab) {
                savedContents.css = cssTab.innerHTML;
                aceEditors.css = smarkformMakeAceEditor(cssTab, 'ace/mode/css', srcs.css);
            }
            var jsTab = container.querySelector('.tab-content-js');
            if (jsTab) {
                savedContents.js = jsTab.innerHTML;
                aceEditors.js = smarkformMakeAceEditor(jsTab, 'ace/mode/javascript', srcs.js);
            }
            var dataSource = container.querySelector('.smarkform-assets-data-source');
            if (dataSource && srcs.demoDataScript) {
                savedContents.data = dataSource.innerHTML;
                aceEditors.data = smarkformMakeAceEditor(dataSource, 'ace/mode/html', srcs.demoDataScript);
            }
            var assetsSource = container.querySelector('.smarkform-assets-extra-source');
            if (assetsSource && srcs.assets) {
                savedContents.assets = assetsSource.innerHTML;
                aceEditors.assets = smarkformMakeAceEditor(assetsSource, 'ace/mode/html', srcs.assets);
            }
        };
        /* --- Schedule initial render via shared priority scheduler --- */
        var previewTabEl = container.querySelector('.tab-content-preview');
        var renderTask = {
            iframe: iframe,
            index: containerIndex,
            selectedPreview: previewTabEl ? previewTabEl.classList.contains('tab-active') : false,
            visible: false,
            userActivated: false,
            canceled: false,
            fn: function(done) {
                /* If a direct (user-triggered) re-render has already happened by the
                   time the scheduler picks this task up, skip it to avoid a stale
                   overwrite and free the concurrency slot immediately. */
                if (renderTask.canceled) { done(); return; }
                smarkformRenderIframe(iframe, data, previewSrcs(), done);
            }
        };
        smarkformRenderScheduler.enqueue(renderTask);
        /* --- Controls --- */
        var editToggle   = container.querySelector('.smarkform-edit-toggle');
        var showEditorToggle = container.querySelector('.smarkform-show-editor-toggle');
        var includeEditorToggle = container.querySelector('.smarkform-include-editor-toggle');
        var runBtn       = container.querySelector('.smarkform-run-btn');
        var maximizeBtn  = container.querySelector('.smarkform-maximize-btn');
        if (!editToggle || !runBtn) return;
        if (maximizeBtn) {
            maximizeBtn.addEventListener('click', function() {
                smarkformSetMaximized(
                    container,
                    !container.classList.contains('smarkform-maximized'),
                    true
                );
            });
        }
        var syncEditorToggles = function() {
            if (showEditorToggle) {
                showEditorToggle.checked = showEditor;
                showEditorToggle.closest('label').style.display = editMode ? 'none' : '';
            }
            if (includeEditorToggle) {
                includeEditorToggle.checked = includeEditor;
                includeEditorToggle.closest('label').style.display = editMode ? '' : 'none';
            }
            syncAssetsDataVariants();
        };
        syncEditorToggles();
        editToggle.addEventListener('change', function() {
            editMode = this.checked;
            if (editMode) includeEditor = false; /* source-edit mode starts without the playground scaffold */
            renderTask.canceled = true; /* cancel scheduled initial render if still pending */
            syncEditorToggles();
            if (editMode) {
                runBtn.style.display = '';
                savedContents = {};
                populateEditable();
                smarkformRenderIframe(iframe, data, previewSrcs());
            } else {
                runBtn.style.display = 'none';
                /* Destroy Ace editors and restore saved syntax-highlighted content */
                Object.keys(aceEditors).forEach(function(k) { if (aceEditors[k] && typeof aceEditors[k].destroy === 'function') aceEditors[k].destroy(); });
                aceEditors = {};
                SMARKFORM_EDITOR_KINDS.forEach(function(kind) {
                    if (Object.prototype.hasOwnProperty.call(savedContents, kind)) {
                        var selector = kind === 'data'
                            ? '.smarkform-assets-data-source'
                            : kind === 'assets'
                                ? '.smarkform-assets-extra-source'
                                : '.tab-content-' + kind;
                        var tab = container.querySelector(selector);
                        if (tab) tab.innerHTML = savedContents[kind] || '';
                    }
                });
                savedContents = {};
                syncAssetsDataVariants();
                smarkformRenderIframe(iframe, data, previewSrcs());
            }
        });
        var rerenderWithCurrentEditorState = function(updateEditableSource) {
            syncEditorToggles();
            renderTask.canceled = true; /* cancel scheduled initial render if still pending */
            if (editMode && updateEditableSource) {
                var srcs = previewSrcs();
                /* Update HTML, JS and sample-data editors when the playground wrapper changes. */
                if (aceEditors.html) aceEditors.html.setValue(srcs.htmlSource, -1);
                if (aceEditors.js) aceEditors.js.setValue(srcs.js, -1);
                if (aceEditors.data) aceEditors.data.setValue(srcs.demoDataScript, -1);
                if (aceEditors.assets) srcs.assets = aceEditors.assets.getValue();
                smarkformRenderIframe(iframe, data, srcs);
            } else {
                smarkformRenderIframe(iframe, data, previewSrcs());
            }
        };
        if (showEditorToggle) {
            showEditorToggle.addEventListener('change', function() {
                showEditor = this.checked;
                rerenderWithCurrentEditorState(false);
            });
        }
        if (includeEditorToggle) {
            includeEditorToggle.addEventListener('change', function() {
                includeEditor = this.checked;
                rerenderWithCurrentEditorState(true);
            });
        }
        /* Hint icon: show tooltip as alert on tap/click (mobile accessibility) */
        container.querySelectorAll('.smarkform-hint-icon').forEach(function(hintIcon) {
            hintIcon.addEventListener('click', function(e) {
                e.preventDefault();
                window.alert(this.title);
            });
        });
        runBtn.addEventListener('click', function() {
            renderTask.canceled = true; /* cancel scheduled initial render if still pending */
            var srcs = previewSrcs();
            var exampleHtml = aceEditors.html ? aceEditors.html.getValue() : srcs.htmlSource;
            var demoDataScript = aceEditors.data ? aceEditors.data.getValue() : srcs.demoDataScript;
            var assetsSource = aceEditors.assets ? aceEditors.assets.getValue() : srcs.assets;
            smarkformRenderIframe(iframe, data, {
                html: [demoDataScript, exampleHtml].filter(Boolean).join('\n'),
                assets: assetsSource,
                css:  aceEditors.css  ? aceEditors.css.getValue()  : srcs.css,
                js:   aceEditors.js   ? aceEditors.js.getValue()   : srcs.js,
                hasEditor: srcs.hasEditor
            });
            activatePreview();
        });
    });
    /* ── IntersectionObserver: boost render priority for near-viewport examples ──
       rootMargin "100% 0px" means: trigger when the container is within one full
       viewport height above or below the visible area, giving enough lead time to
       start rendering before the user actually sees the example.
       Once a container is marked visible its priority is permanently raised (we do
       not downgrade it if it scrolls back out of view). */
    if (typeof IntersectionObserver !== 'undefined') {
        var smarkformIO = new IntersectionObserver(function(entries) {
            entries.forEach(function(entry) {
                if (entry.isIntersecting) {
                    var frame = entry.target.querySelector('.smarkform-preview-frame');
                    if (frame) smarkformRenderScheduler.markVisible(frame);
                    smarkformIO.unobserve(entry.target); /* one-shot: no need to keep watching */
                }
            });
        }, {rootMargin: '100% 0px'});
        tabContainers.forEach(function(container) {
            smarkformIO.observe(container);
        });
    }
});
</script>
<style>
.tab-container {
  display: flex;
  flex-direction: column;
  transition: opacity 0.2s;
}

.tab-container:not(.smarkform-maximized) {
  max-width: 100%;
  position: relative;
}

.tab-container:not(.smarkform-maximized) .link-anchor {
    position: absolute;
    top: 5px;
    left: -25px;
    opacity: 0.20;
}

.tab-container:not(.smarkform-maximized) .link-anchor:hover {
    opacity: 1;
}

.tab-labels {
  display: flex;
  justify-content: flex-start;
}

.smarkform-tab-label-group {
  display: flex;
  flex: 1 1 auto;
  min-width: 0;
}

.smarkform-maximized-brand {
  display: none;
}

.tab-label {
  flex-grow: 0;
  cursor: pointer;
  color: inherit;
  text-decoration: none;
  padding: 10px 15px;
  background-color: #f8f9fa;
  border: 1px solid #dee2e6;
  margin-right: 5px;
  transition: background-color 0.3s;
  user-select: none;
}

.tab-label.tab-label-right {
  margin-left: auto;
  margin-right: 0;
}

.tab-label:hover {
  background-color: #e2e6ea;
}

.tab-content {
  display: none;
  border: 1px solid #dee2e6;
  border-top: none;
  padding: 15px;
  background-color: #fff;
}

.tab-content.tab-code {
  padding: 0px;
  min-height: 3em;
}
.tab-content.tab-code>* {
  margin-bottom: 0px;
}

.tab-container:not(.smarkform-maximized) .tab-content pre.highlight {
  max-height: 50vh;
  overflow-y: auto;
}

.tab-active {
  display: block;
}

.tab-label-active {
  background-color: #e9ecef;
  border-bottom: none;
}

button[data-smark] {
    padding: .5em;
    margin: 0px 4px;
}

.smarkform-edit-toolbar {
    display: flex;
    align-items: center;
    gap: 0.75em;
    padding: 4px 8px;
    background: #f0f0f0;
    border: 1px solid #dee2e6;
    border-top: none;
    font-size: 0.9em;
}

.smarkform-run-btn {
    padding: 2px 10px;
    cursor: pointer;
    margin-left: 0;
}

.smarkform-maximize-btn {
    margin-left: auto;
    padding: 2px 6px;
    border: 1px solid transparent;
    background: transparent;
    color: inherit;
    cursor: pointer;
    font-size: 1rem;
    line-height: 1.2;
}

.smarkform-maximize-btn:hover,
.smarkform-maximize-btn:focus-visible {
    border-color: #adb5bd;
    border-radius: 3px;
    background: rgba(127, 127, 127, .12);
}

.smarkform-playground-help {
    margin-left: 0;
    font-size: 0.72em;
    line-height: 1;
    text-decoration: none;
    opacity: 0.7;
}

.smarkform-playground-help:hover,
.smarkform-playground-help:focus-visible {
    opacity: 1;
}

.smarkform-ace-editor {
    border: 1px solid #adb5bd;
    border-radius: 2px;
    font-size: 0.88em;
}

.smarkform-ace-fallback {
    white-space: pre-wrap;
    word-break: break-all;
    padding: 0.75em;
    background: #f8f9fa;
    min-height: 4em;
    font-family: monospace;
    outline: none;
    margin: 0;
}

.tab-container:not(.smarkform-maximized) .smarkform-preview-frame {
    min-height: 75px;
}

.tab-container:not(.smarkform-maximized) .smarkform-preview-spinner {
    display: flex;
    justify-content: center;
    align-items: center;
    min-height: 75px;
}

html.smarkform-has-maximized-sampletab,
body.smarkform-has-maximized-sampletab {
  overflow: hidden;
}

.tab-container.smarkform-maximized {
  position: fixed;
  inset: 0;
  z-index: 10000;
  width: 100vw;
  height: 100vh;
  height: 100dvh;
  max-width: none;
  box-sizing: border-box;
  overflow: hidden;
  padding: max(.5rem, env(safe-area-inset-top)) max(.5rem, env(safe-area-inset-right))
    max(.5rem, env(safe-area-inset-bottom)) max(.5rem, env(safe-area-inset-left));
  background: Canvas;
  color: CanvasText;
}

.tab-container.smarkform-maximized .link-anchor {
  display: none !important;
}

.tab-container.smarkform-maximized .tab-labels {
  flex: 0 0 auto;
  align-items: flex-end;
  min-width: 0;
}

.tab-container.smarkform-maximized .smarkform-tab-label-group {
  flex: 0 1 auto;
  align-items: flex-end;
  min-width: 0;
  overflow-x: auto;
}

.tab-container.smarkform-maximized .tab-label.tab-label-right {
  margin-left: 0;
  margin-right: 5px;
}

.tab-container.smarkform-maximized .tab-label {
  flex-shrink: 0;
}

.tab-container.smarkform-maximized .smarkform-maximized-brand {
  display: flex;
  flex: 0 0 auto;
  align-self: stretch;
  align-items: center;
  justify-content: flex-end;
  margin-left: auto;
  margin-right: 1em;
  padding-left: .5rem;
}

.tab-container.smarkform-maximized .smarkform-maximized-brand img {
  display: block;
  width: auto;
  height: 3.7rem;
  max-width: none;
  object-fit: contain;
}

.tab-container.smarkform-maximized .smarkform-edit-toolbar {
  flex: 0 0 auto;
  flex-wrap: wrap;
}

.tab-container.smarkform-maximized .tab-content.tab-active {
  flex: 1 1 0;
  min-height: 0;
  overflow: auto;
  box-sizing: border-box;
}

.tab-container.smarkform-maximized .tab-content.tab-active:has(> .smarkform-ace-editor) {
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.tab-container.smarkform-maximized .tab-content.tab-active > .smarkform-ace-editor {
  flex: 1 1 auto;
  min-height: 0;
  height: 100%;
  max-height: none;
  overflow: auto;
  box-sizing: border-box;
}

.tab-container.smarkform-maximized .tab-content-preview.tab-active {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  padding: 0;
}

.tab-container.smarkform-maximized .smarkform_example {
  display: flex;
  flex: 1 1 0;
  flex-direction: column;
  min-height: 0;
  overflow: hidden !important;
}

.tab-container.smarkform-maximized .smarkform-preview-spinner {
  flex: 1 1 auto;
  min-height: 0;
}

.tab-container.smarkform-maximized .smarkform-preview-frame {
  flex: 1 1 auto;
  width: 100%;
  height: 100% !important;
  min-height: 0;
  max-height: none;
  border: 0;
}

.tab-container.smarkform-maximized .tab-content pre.highlight {
  max-height: calc(100dvh - 10rem);
}

.tab-content-notes > * {
  max-width: 72ch;
}

.smarkform-preview-spinner::after {
    content: '';
    width: 32px;
    height: 32px;
    border: 3px solid #dee2e6;
    border-top-color: #6c757d;
    border-radius: 50%;
    animation: smarkform-spin 0.8s linear infinite;
}

@keyframes smarkform-spin {
    to { transform: rotate(360deg); }
}

.smarkform-hint-icon {
    cursor: help;
    font-size: 0.85em;
    opacity: 0.7;
    user-select: none;
}

 
/* Reset Jekyll styles for the preview tab */
#main-content .tab-content.tab-content-preview ul > li::before {
  position: initial;
  margin-left: initial;
  color: initial;
  content: "";
}
#main-content .tab-content-preview li {
    list-style-type: initial;
}


/* Print-friendly styles */
@media print {
  /* Make tab-container a flex container for ordering */
  .tab-container {
    display: flex !important;
    flex-direction: column !important;
    border: 2px solid #333;
    padding: 10px;
    margin: 20px 0;
    page-break-inside: avoid;
  }

  .tab-container.smarkform-maximized {
    position: relative;
    inset: auto;
    width: auto;
    height: auto;
    max-width: 100%;
    overflow: visible;
    padding: 10px;
    z-index: auto;
  }
  
  /* Hide the link anchor in print */
  .link-anchor {
    display: none;
  }
  
  /* Hide the tab labels container - we'll use pseudo-elements on content instead */
  .tab-labels {
    display: none;
  }
  
  /* Show all tab content */
  .tab-content {
    display: block !important;
    border: none !important;
    padding: 0 !important;
    margin-bottom: 0.75em;
    page-break-inside: avoid;
  }
  
  /* Hide JSON editor scaffold in print */
  #sf-editor-scaffold {
    display: none !important;
  }

  /* Hide the edit toolbar in print */
  .smarkform-edit-toolbar {
    display: none !important;
  }

  /* Make iframe fill width in print */
  .smarkform-preview-frame {
    width: 100% !important;
    border: 1px solid #ccc !important;
    display: block !important;
  }

  /* Hide spinner in print */
  .smarkform-preview-spinner {
    display: none !important;
  }
  
  /* Add heading before each tab content using pseudo-elements */
  .tab-content::before {
    display: block;
    font-size: 1.2em;
    font-weight: bold;
    padding: 0.8em 0 0.2em 0;
    margin: 0.75em 0 0.5em 0;
    border-top: 1px solid #999;
  }
  
  /* First content block shouldn't have top border */
  .tab-content:first-of-type::before {
    border-top: none;
    margin-top: 0;
    padding-top: 0;
  }
  
  /* Add specific labels for each tab type */
  .tab-content-html::before {
    content: "🗒️ HTML";
  }
  
  .tab-content-css::before {
    content: "🎨 CSS";
  }
  
  .tab-content-js::before {
    content: "⚙️ JS";
  }

  .tab-content-assets::before {
    content: "📦 Assets";
  }
  
  .tab-content-preview::before {
    content: "👁️ Preview";
  }
  
  .tab-content-notes::before {
    content: "📝 Notes";
  }
  
  /* Remove height restrictions and fix horizontal overflow on code blocks for print */
  /* Apply to both pre and code elements to ensure consistent wrapping in all browsers */
  .tab-content pre.highlight {
    max-height: none !important;
    overflow-y: visible !important;
    overflow-x: visible !important;
    white-space: pre-wrap !important;
    word-wrap: break-word !important; /* Fallback for older browsers */
    overflow-wrap: break-word !important; /* Modern standard */
  }
  
  .tab-content pre.highlight code {
    white-space: pre-wrap !important;
    word-wrap: break-word !important; /* Fallback for older browsers */
    overflow-wrap: break-word !important; /* Modern standard */
  }
  
  /* Ensure proper ordering for standard tabs */
  .tab-content-html { order: 10; }
  .tab-content-css { order: 20; }
  .tab-content-js { order: 30; }
  .tab-content-assets { order: 40; }
  .tab-content-preview { order: 50; }
  .tab-content-notes { order: 60; }
  /* Active tab always comes first */
  .tab-content.tab-active {
    order: 0 !important;
  }
  
  /* Make buttons visible in preview tab (override browser default print styles) */
  .tab-content-preview button {
    display: inline-block !important;
  }
  
  /* Hide only the Import/Export/Clear action buttons */
  button[data-smark*='"action":"export"'],
  button[data-smark*='"action":"import"'],
  button[data-smark*='"action":"reset"'],
  button[data-smark*='"action":"clear"'] {
    display: none !important;
  }
}


</style>

{% endif %}
