/**
 * Card Component - Compound Component Pattern
 * Reusable card with header, content, footer sections
 */

export class Card {
  static create(content, additionalClasses = '') {
    return `rounded-xl border bg-card text-card-foreground shadow ${additionalClasses}`;
  }

  static header(content, additionalClasses = '') {
    return `flex flex-col space-y-1.5 p-6 ${additionalClasses}`;
  }

  static title(content, additionalClasses = '') {
    return `font-semibold leading-none tracking-tight ${additionalClasses}`;
  }

  static description(content, additionalClasses = '') {
    return `text-sm text-muted-foreground ${additionalClasses}`;
  }

  static content(content, additionalClasses = '') {
    return `p-6 pt-0 ${additionalClasses}`;
  }

  static footer(content, additionalClasses = '') {
    return `flex items-center p-6 pt-0 ${additionalClasses}`;
  }
}

export default Card;
