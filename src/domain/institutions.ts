// Well-known brokers and banks, to choose from. The database keeps the ID, so an ID never changes and
// is never removed. A name can. Anyone can add their own in the app.
export const listedInstitutions = [
  { id: 'abanca', name: 'ABANCA' },
  { id: 'banco-sabadell', name: 'Banco Sabadell' },
  { id: 'banco-santander', name: 'Banco Santander' },
  { id: 'bankinter', name: 'Bankinter' },
  { id: 'bbva', name: 'BBVA' },
  { id: 'binance', name: 'Binance' },
  { id: 'bit2me', name: 'Bit2Me' },
  { id: 'caixabank', name: 'CaixaBank' },
  { id: 'coinbase', name: 'Coinbase' },
  { id: 'degiro', name: 'DEGIRO' },
  { id: 'etoro', name: 'eToro' },
  { id: 'evo-banco', name: 'EVO Banco' },
  { id: 'finizens', name: 'Finizens' },
  { id: 'ibercaja', name: 'Ibercaja' },
  { id: 'imagin', name: 'imagin' },
  { id: 'indexa-capital', name: 'Indexa Capital' },
  { id: 'ing', name: 'ING' },
  { id: 'interactive-brokers', name: 'Interactive Brokers' },
  { id: 'kraken', name: 'Kraken' },
  { id: 'kutxabank', name: 'Kutxabank' },
  { id: 'myinvestor', name: 'MyInvestor' },
  { id: 'n26', name: 'N26' },
  { id: 'openbank', name: 'Openbank' },
  { id: 'renta-4', name: 'Renta 4' },
  { id: 'revolut', name: 'Revolut' },
  { id: 'scalable-capital', name: 'Scalable Capital' },
  { id: 'trade-republic', name: 'Trade Republic' },
  { id: 'unicaja', name: 'Unicaja' },
  { id: 'wise', name: 'Wise' },
  { id: 'xtb', name: 'XTB' },
] as const;

const names = new Map<string, string>(listedInstitutions.map(({ id, name }) => [id, name]));

export const nameOfListed = (id: string) => names.get(id);

// Whether a name that somebody typed is one of the list, however it was written.
export function listedByName(name: string) {
  const typed = name.trim().toLowerCase();
  return listedInstitutions.find((listed) => listed.name.toLowerCase() === typed)?.id;
}