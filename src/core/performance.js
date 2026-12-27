export const QUALITY_TIERS = {
  low:    { label: 'LOW',   dpr: 1.0,  shadowSize: 512,  reflectScale: 0.35, bloom: false },
  medium: { label: 'MED',   dpr: 1.25, shadowSize: 1024, reflectScale: 0.5,  bloom: true },
  high:   { label: 'HIGH',  dpr: 1.5,  shadowSize: 2048, reflectScale: 0.7,  bloom: true },
  ultra:  { label: 'ULTRA', dpr: 2.0,  shadowSize: 2048, reflectScale: 1.0,  bloom: true }
};

export const Performance = {
  order: ['low', 'medium', 'high', 'ultra'],
  active: 'high',
  isMobile: /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || window.innerWidth <= 820,
  detect() {
    const cores = navigator.hardwareConcurrency || 4;
    const ram = navigator.deviceMemory || 4;
    let score = 0;
    if (cores >= 8) score += 2; else if (cores >= 4) score += 1;
    if (ram >= 8) score += 2; else if (ram >= 4) score += 1;
    if (this.isMobile) score -= 1;
    this.active = score >= 4 ? 'ultra' : score >= 2 ? 'high' : score >= 1 ? 'medium' : 'low';
    return QUALITY_TIERS[this.active];
  },
  cycle() {
    const i = (this.order.indexOf(this.active) + 1) % this.order.length;
    this.active = this.order[i];
    return QUALITY_TIERS[this.active];
  },
  get config() {
    return QUALITY_TIERS[this.active];
  }
};
