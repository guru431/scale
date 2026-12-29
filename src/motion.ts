export function reducedMotion() {
  return document.documentElement.classList.contains('reduce') || matchMedia('(prefers-reduced-motion: reduce)').matches
}
