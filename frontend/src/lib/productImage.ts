const FALLBACKS: Record<string,string> = {
  'Audio and Studio': '/images/demo/audio.svg',
  'Precision Horology': '/images/demo/watch.svg',
  'Edge Computing': '/images/demo/computing.svg',
  'Optics and Gear': '/images/demo/optics.svg'
};

export function getProductFallbackImage(category: string): string {
  return FALLBACKS[category] ?? '/product-fallback.svg';
}
