/**
 * Debounce function that delays the execution of a function until after
 * a specified delay period has passed since the last time it was invoked.
 *
 * This is useful for limiting the rate at which a function can fire,
 * particularly useful for API calls triggered by user input.
 *
 * @param func - The function to debounce
 * @param delay - The delay in milliseconds to wait before executing the function
 * @returns A debounced version of the function
 *
 * @example
 * const debouncedSearch = debounce((query: string) => {
 *   console.log('Searching for:', query);
 * }, 500);
 *
 * Multiple rapid calls will only execute the last one after 500ms of inactivity
 * debouncedSearch('a');
 * debouncedSearch('ab');
 * debouncedSearch('abc'); Only this will execute after 500ms
 */
export function debounce<T extends (...args: unknown[]) => unknown>(
  func: T,
  delay: number
): (...args: Parameters<T>) => void {
  let timeoutId: ReturnType<typeof setTimeout> | null = null;

  return function debounced(...args: Parameters<T>) {
    // Clear the previous timeout if it exists
    if (timeoutId !== null) {
      clearTimeout(timeoutId);
    }

    // Set a new timeout to execute the function after the delay
    timeoutId = setTimeout(() => {
      func(...args);
    }, delay);
  };
}
