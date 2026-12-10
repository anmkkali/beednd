export interface HiveTierPrices {
  starter: string;
  standard: string;
  swarm: string;
}

export const HIVE_PRICING_BY_MARKET: Record<string, HiveTierPrices> = {
  US: { starter: '$19', standard: '$49', swarm: '$99' },
  GB: { starter: '£15', standard: '£39', swarm: '£79' },
  AE: { starter: 'AED 70', standard: 'AED 180', swarm: 'AED 365' },
  SA: { starter: 'SAR 72', standard: 'SAR 185', swarm: 'SAR 370' },
  PK: { starter: 'Rs 5,300', standard: 'Rs 13,600', swarm: 'Rs 27,500' },
  IN: { starter: '₹1,600', standard: '₹4,150', swarm: '₹8,400' },
  CA: { starter: 'CA$26', standard: 'CA$67', swarm: 'CA$135' },
  AU: { starter: 'A$29', standard: 'A$75', swarm: 'A$150' },
  DE: { starter: '€18', standard: '€45', swarm: '€92' },
  NL: { starter: '€18', standard: '€45', swarm: '€92' },
  TR: { starter: '₺650', standard: '₺1,680', swarm: '₺3,400' },
  SG: { starter: 'S$26', standard: 'S$66', swarm: 'S$133' },
  MY: { starter: 'RM 85', standard: 'RM 218', swarm: 'RM 440' },
  QA: { starter: 'QAR 70', standard: 'QAR 179', swarm: 'QAR 360' },
  KW: { starter: 'KWD 6', standard: 'KWD 15', swarm: 'KWD 30' },
  GLOBAL: { starter: '$19', standard: '$49', swarm: '$99' },
};
