export function debounce<T extends (...args: never[]) => void>(
  fn: T,
  delayMs: number,
): T {
  let timeout: NodeJS.Timeout | undefined;
  return ((...args: never[]) => {
    if (timeout) {
      clearTimeout(timeout);
    }
    timeout = setTimeout(() => {
      fn(...args);
    }, delayMs);
  }) as T;
}
