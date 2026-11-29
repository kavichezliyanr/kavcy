document.getElementById('clip-btn')?.addEventListener('click', async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id) return;
  const [{ result }] = await chrome.scripting.executeScript({
    target: { tabId: tab.id },
    func: () => window.getSelection()?.toString() || document.body.innerText.slice(0, 2000),
  });
  const md = `# ${tab.title || 'Clipped Page'}\nSource: ${tab.url || ''}\n\n${result || ''}`;
  await navigator.clipboard.writeText(md);
  const el = document.getElementById('status');
  if (el) el.textContent = 'Copied private Markdown clip! Paste or drop into Kavcy.';
});
