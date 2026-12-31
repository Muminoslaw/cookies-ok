import { HideMethod } from './rules';
import { Config } from './types';

// get or create a style container for CSS overrides
// Changed for Cookies OK: the styles are not put into the page as a <style> element. Pages keep their own styles there, and some
// (React hydrating the whole document, code that writes to document.styleSheets[0]) lose their layout when a stranger appears
// in or disappears from <head>. An adopted sheet hides the same things without touching the page's elements.
export type StyleHolder = { textContent: string | null; remove(): void };
class AdoptedStyle implements StyleHolder {
    private sheet = new CSSStyleSheet();
    private text = '';
    get textContent() {
        return this.text;
    }
    set textContent(text: string) {
        this.text = text;
        this.sheet.replaceSync(text);
        // the page may have replaced the list meanwhile
        if (!document.adoptedStyleSheets.includes(this.sheet)) document.adoptedStyleSheets = [...document.adoptedStyleSheets, this.sheet];
    }
    remove() {
        this.text = '';
        if (document.adoptedStyleSheets.includes(this.sheet)) document.adoptedStyleSheets = document.adoptedStyleSheets.filter((s) => s !== this.sheet);
    }
}
const adopted = new Map<string, StyleHolder>();
const canAdopt = (() => {
    try {
        // Firefox doesn't let extensions do this
        const before = document.adoptedStyleSheets;
        document.adoptedStyleSheets = [...before, new CSSStyleSheet()];
        document.adoptedStyleSheets = before.filter(() => true);
        return true;
    } catch {
        return false;
    }
})();

export function getStyleElement(styleOverrideElementId = 'autoconsent-css-rules'): StyleHolder {
    if (canAdopt) {
        if (!adopted.has(styleOverrideElementId)) adopted.set(styleOverrideElementId, new AdoptedStyle());
        return adopted.get(styleOverrideElementId)!;
    }
    const existingElement = document.querySelector(`style#${styleOverrideElementId}`);
    if (existingElement && existingElement instanceof HTMLStyleElement) {
        return existingElement;
    }
    const parent = document.head || document.getElementsByTagName('head')[0] || document.documentElement;
    const css = document.createElement('style');
    css.id = styleOverrideElementId;
    parent.appendChild(css);
    return css;
}

export function getHidingStyle(method: HideMethod) {
    const hidingSnippet = method === 'opacity' ? `opacity: 0` : `display: none`; // use display by default
    return `${hidingSnippet} !important; z-index: -1 !important; pointer-events: none !important;`;
}

// hide elements with a CSS rule
export function hideElements(styleEl: StyleHolder, selector: string, method: HideMethod = 'display'): boolean {
    const rule = `${selector} { ${getHidingStyle(method)} } `;

    styleEl.textContent += rule;
    return selector.length > 0;
}

// append a stylesheet rule once; marker is used to avoid duplicate inserts on re-runs
export function appendStylesheetRule(styleEl: StyleHolder, cssRule: string, marker?: string): boolean {
    if (cssRule.length === 0) {
        return false;
    }
    const markerComment = marker ? `/* autoconsent:${marker} */` : '';
    if (markerComment && styleEl.textContent?.includes(markerComment)) {
        return true;
    }
    if (!markerComment && styleEl.textContent?.includes(cssRule.trim())) {
        return true;
    }
    styleEl.textContent += `${markerComment}${markerComment ? ' ' : ''}${cssRule} `;
    return true;
}

export async function waitFor(predicate: () => Promise<boolean> | boolean, maxTimes: number, interval: number): Promise<boolean> {
    const result = await predicate();
    if (!result && maxTimes > 0) {
        return new Promise((resolve) => {
            setTimeout(async () => {
                resolve(waitFor(predicate, maxTimes - 1, interval));
            }, interval);
        });
    }
    return Promise.resolve(result);
}

export function isElementVisible(elem: HTMLElement): boolean {
    if (!elem) {
        return false;
    }
    if (elem.offsetParent !== null) {
        return true;
    } else {
        const css = window.getComputedStyle(elem);
        if (css.position === 'fixed' && css.display !== 'none') {
            // fixed elements may be visible even if the parent is not
            return true;
        }
    }
    return false;
}

export function copyObject(data: any) {
    // @ts-expect-error - globalThis.structuredClone may be undefined
    if (globalThis.structuredClone) {
        return structuredClone(data);
    }
    return JSON.parse(JSON.stringify(data));
}

export function normalizeConfig(providedConfig: any): Config {
    const defaultConfig: Config = {
        enabled: true,
        autoAction: 'optOut', // if falsy, the extension will wait for an explicit user signal before opting in/out
        disabledCmps: [],
        enablePrehide: true,
        enableCosmeticRules: true,
        enableGeneratedRules: true,
        enableHeuristicDetection: false,
        enablePopupMutationObserver: false,
        detectRetries: 20,
        isMainWorld: false,
        prehideTimeout: 2000,
        visualTest: false,
        logs: {
            lifecycle: false,
            rulesteps: false,
            detectionsteps: false,
            evals: false,
            errors: true,
            messages: false,
            waits: false,
        },
        performanceLoggingEnabled: false,
        heuristicPopupSearchTimeout: 100,
        detectionBatchSize: 25,
        enableHeuristicHitTest: false,
        heuristicMode: 'off', // heuristic disabled by default
        detectMultipleCmps: false,
    };
    const updatedConfig: Config = copyObject(defaultConfig);
    // filter out any unknown entries
    for (const key of Object.keys(defaultConfig)) {
        if (typeof providedConfig[key] !== 'undefined') {
            // @ts-expect-error - TS doesn't know that we've checked for undefined
            updatedConfig[key] = providedConfig[key];
        }
    }
    return updatedConfig;
}

/**
 * Yield to the event loop, so the page can handle input and render, and continue in a new task.
 * Uses a user-visible scheduler task where available: detection starts in an idle callback (scheduleWhenIdle), and
 * scheduler.yield() would inherit its background priority, leaving detection behind every other task on a busy page.
 */
export function yieldToMain(): Promise<void> {
    const scheduler = (globalThis as { scheduler?: { postTask?: (cb: () => void, options: { priority: string }) => Promise<void> } })
        .scheduler;
    if (scheduler?.postTask) {
        return scheduler.postTask(() => {}, { priority: 'user-visible' });
    }
    return new Promise((resolve) => setTimeout(resolve, 0));
}

export function scheduleWhenIdle(callback: () => void, timeout = 500) {
    // @ts-expect-error - globalThis.requestIdleCallback may be undefined
    if (globalThis.requestIdleCallback) {
        requestIdleCallback(callback, { timeout });
    } else {
        setTimeout(callback, 0);
    }
}

type HighlightedHTMLElement = HTMLElement & {
    __oldStyles?: string;
};

export function highlightNode(node: HTMLElement) {
    const highlightedNode = node as HighlightedHTMLElement;
    if (!node.style) return;
    if (highlightedNode.__oldStyles !== undefined) {
        return; // already highlighted
    }
    if (node.hasAttribute('style')) {
        highlightedNode.__oldStyles = node.style.cssText;
    }
    node.style.animation = 'pulsate .5s infinite';
    node.style.outline = 'solid red';

    let styleTag = document.querySelector('style#autoconsent-debug-styles');
    if (!styleTag) {
        styleTag = document.createElement('style');
        styleTag.id = 'autoconsent-debug-styles';
    }

    styleTag.textContent = `
      @keyframes pulsate {
        0% {
          outline-width: 8px;
          outline-offset: -4px;
        }
        50% {
          outline-width: 4px;
          outline-offset: -2px;
        }
        100% {
          outline-width: 8px;
          outline-offset: -4px;
        }
      }
    `;
    document.head.appendChild(styleTag);
}

export function unhighlightNode(node: HTMLElement) {
    const highlightedNode = node as HighlightedHTMLElement;
    if (!node.style || !node.hasAttribute('style')) return;
    if (highlightedNode.__oldStyles !== undefined) {
        node.style.cssText = highlightedNode.__oldStyles;
        delete highlightedNode.__oldStyles;
    } else {
        node.removeAttribute('style');
    }
}

export function isTopFrame(): boolean {
    return window.top === window && (!globalThis.location.ancestorOrigins || globalThis.location.ancestorOrigins.length === 0);
}
