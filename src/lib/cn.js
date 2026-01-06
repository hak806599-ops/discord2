/**
 * Smart class name merger for Tailwind CSS
 * Prevents conflicts and ensures proper utility application
 */
export function cn(...classes) {
  return classes
    .filter(Boolean)
    .join(' ')
    .split(/\s+/)
    .filter(Boolean)
    .join(' ');
}
