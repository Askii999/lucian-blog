import type { Element, ElementContent, Root } from 'hast';

function headingText(node: ElementContent): string {
  if (node.type === 'text' || node.type === 'raw') return node.value;
  return node.type === 'element' ? node.children.map(headingText).join('') : '';
}

export function headingIds(headings: readonly string[]) {
  const bases = headings.map(text => 'section-' + text.trim().toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-'));
  const reserved = new Set(bases);
  const nextSuffix = new Map<string, number>();
  return bases.map(base => {
    let suffix = nextSuffix.get(base);
    if (suffix === undefined) {
      nextSuffix.set(base, 2);
      return base;
    }
    // Preserve existing links to headings whose text already ends in a number.
    while (reserved.has(base + '-' + suffix)) suffix++;
    nextSuffix.set(base, suffix + 1);
    return base + '-' + suffix;
  });
}

export function assignHeadingIds() {
  return (root: Root) => {
    const headings: Element[] = [];
    function visit(node: Root | Element) {
      for (const child of node.children) {
        if (child.type !== 'element') continue;
        if (/^h[1-6]$/.test(child.tagName)) headings.push(child);
        visit(child);
      }
    }
    visit(root);
    const ids = headingIds(headings.map(headingText));
    headings.forEach((heading, index) => { heading.properties.id = ids[index]; });
  };
}
