const english: Readonly<Record<string, string>> = {
  '暂时没能打开这一页。': 'We could not open this page.',
  '请稍后重试，你的内容仍保存在服务器上。': 'Please try again. Your content is still saved on the server.',
  '重新加载': 'Try again',
  '复制代码': 'Copy code',
  '有些来自推演，有些来自凌晨的窗边。': 'Some come from reasoning. Others, from a window before dawn.',
};

export type CopyEntries = Record<string, { en?: string; zh?: string }>;
export type CopyDocument = { revision: number; entries: CopyEntries };

export function copyText(key: string, entries: CopyEntries) {
  const override = Object.hasOwn(entries, key) ? entries[key].en : undefined;
  return override ?? (Object.hasOwn(english, key) ? english[key] : key);
}
