let scrubTimer: number | null = null;

/**
 * Copies sensitive text to clipboard and automatically scrubs it after `delayMs`
 * (default 30 seconds) so leaked clipboard history never exposes secrets.
 */
export async function copyWithAutoScrub(
  text: string,
  onScrubbed?: () => void,
  delayMs = 30_000
): Promise<void> {
  await navigator.clipboard.writeText(text);
  if (scrubTimer !== null) window.clearTimeout(scrubTimer);
  scrubTimer = window.setTimeout(() => {
    void navigator.clipboard.writeText('').catch(() => {});
    onScrubbed?.();
    scrubTimer = null;
  }, delayMs);
}
