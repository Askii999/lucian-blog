'use client';

import { Copy } from 'lucide-react';
import { CopyButton } from './copy-button';
import { useSiteText } from './site-text';

function readCode(button: HTMLButtonElement) {
  const code = button.closest('.code-wrap')?.querySelector('pre');
  if (!code) throw new Error('Code block unavailable');
  return code.textContent;
}

export function CodeCopy() {
  const label = useSiteText('复制代码');
  return (
    <CopyButton label={label} read={readCode} success="Code copied" failure="Select the code and copy it manually.">
      <Copy size={15} />
    </CopyButton>
  );
}
