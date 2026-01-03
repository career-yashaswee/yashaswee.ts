/**
 * Rate limiter function that restricts the number of times a function can be called
 * within a specified time window.
 *
 * This is useful for limiting API calls or expensive operations to prevent
 * overwhelming a service or resource.
 *
 * @param func - The function to rate limit
 * @param maxCalls - Maximum number of calls allowed in the time window
 * @param windowMs - Time window in milliseconds
 * @returns An object with the rate-limited function and a method to check if a call would be allowed
 *
 * @example
 * const rateLimitedSearch = rateLimiter((query: string) => {
 *   console.log('Searching for:', query);
 * }, {maxCalls}, {windowMs});
 *
 * Only {maxCalls} calls will be executed within any {windowMs}ms window
 * Additional calls will be rejected
 */
export function rateLimiter<T extends (...args: unknown[]) => unknown>(
  func: T,
  maxCalls: number,
  windowMs: number
): {
  limited: (...args: Parameters<T>) => boolean;
  wouldAllow: () => boolean;
} {
  const callHistory: number[] = [];

  function cleanup() {
    const now = Date.now();
    while (callHistory.length > 0 && callHistory[0] < now - windowMs) {
      callHistory.shift();
    }
  }

  function limited(...args: Parameters<T>): boolean {
    cleanup();

    if (callHistory.length >= maxCalls) {
      return false;
    }

    callHistory.push(Date.now());
    func(...args);
    return true;
  }

  function wouldAllow(): boolean {
    cleanup();
    return callHistory.length < maxCalls;
  }

  return { limited, wouldAllow };
}
