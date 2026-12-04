/**
 * Wires CMS About / CV tablists (same markup as tmp/CV/index.html) after innerHTML mount.
 */
export class CmsHtmlTabs {
  static activate(root: ParentNode): () => void {
    const tablists = Array.from(root.querySelectorAll<HTMLElement>('[role="tablist"]'));
    const cleanups: Array<() => void> = [];

    for (const tablist of tablists) {
      const tabs = Array.from(tablist.querySelectorAll<HTMLElement>('[role="tab"]'));
      if (tabs.length === 0) {
        continue;
      }

      const activate = (tab: HTMLElement): void => {
        for (const candidate of tabs) {
          const on = candidate === tab;
          candidate.setAttribute('aria-selected', on ? 'true' : 'false');
          const panelId = candidate.getAttribute('aria-controls');
          if (!panelId) {
            continue;
          }
          const panel = candidate.ownerDocument.getElementById(panelId);
          if (panel) {
            panel.hidden = !on;
          }
        }
      };

      for (const tab of tabs) {
        const onClick = (): void => {
          activate(tab);
        };
        tab.addEventListener('click', onClick);
        cleanups.push(() => tab.removeEventListener('click', onClick));
      }
    }

    return () => {
      for (const cleanup of cleanups) {
        cleanup();
      }
    };
  }
}
