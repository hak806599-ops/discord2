/**
 * Button Component - CVA Pattern
 * Reusable button with multiple variants
 */

export class Button {
  static variants = {
    default: 'bg-primary text-primary-foreground hover:bg-primary/90 border border-primary',
    destructive: 'bg-destructive text-destructive-foreground hover:bg-destructive/90',
    outline: 'border border-input bg-background hover:bg-accent hover:text-accent-foreground',
    secondary: 'bg-secondary text-secondary-foreground hover:bg-secondary/80 border border-secondary',
    ghost: 'hover:bg-accent hover:text-accent-foreground',
    link: 'text-primary underline-offset-4 hover:underline'
  };

  static sizes = {
    default: 'h-10 px-4 py-2 text-sm',
    sm: 'h-9 px-3 text-xs rounded-md',
    lg: 'h-11 px-8',
    icon: 'h-10 w-10'
  };

  static create(variant = 'default', size = 'default', additionalClasses = '') {
    const variantClass = this.variants[variant] || this.variants.default;
    const sizeClass = this.sizes[size] || this.sizes.default;
    return `inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 ${variantClass} ${sizeClass} ${additionalClasses}`;
  }
}

export default Button;
