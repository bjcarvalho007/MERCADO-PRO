import { UnitDefinition, UnitType } from '../types';

export const UNITS: Record<UnitType, UnitDefinition> = {
  un: { id: 'un', label: 'Unidade(s)', short: 'un', step: 1, allowsFractions: false },
  kg: { id: 'kg', label: 'Quilograma(s)', short: 'kg', step: 0.1, allowsFractions: true },
  g: { id: 'g', label: 'Grama(s)', short: 'g', step: 50, allowsFractions: false },
  l: { id: 'l', label: 'Litro(s)', short: 'L', step: 0.5, allowsFractions: true },
  ml: { id: 'ml', label: 'Mililitro(s)', short: 'ml', step: 50, allowsFractions: false },
  pct: { id: 'pct', label: 'Pacote(s)', short: 'pct', step: 1, allowsFractions: false },
  cx: { id: 'cx', label: 'Caixa(s)', short: 'cx', step: 1, allowsFractions: false },
  dz: { id: 'dz', label: 'Dúzia(s)', short: 'dz', step: 0.5, allowsFractions: true },
  bdj: { id: 'bdj', label: 'Bandeja(s)', short: 'bdj', step: 1, allowsFractions: false },
  gf: { id: 'gf', label: 'Garrafa(s)', short: 'gf', step: 1, allowsFractions: false },
  lata: { id: 'lata', label: 'Lata(s)', short: 'lata', step: 1, allowsFractions: false },
  fardo: { id: 'fardo', label: 'Fardo(s)', short: 'fardo', step: 1, allowsFractions: false },
  rolo: { id: 'rolo', label: 'Rolo(s)', short: 'rolo', step: 1, allowsFractions: false },
  par: { id: 'par', label: 'Par(es)', short: 'par', step: 1, allowsFractions: false },
  pote: { id: 'pote', label: 'Pote(s)', short: 'pote', step: 1, allowsFractions: false },
  saco: { id: 'saco', label: 'Saco(s)', short: 'saco', step: 1, allowsFractions: false },
  maço: { id: 'maço', label: 'Maço(s)', short: 'maço', step: 1, allowsFractions: false },
  peça: { id: 'peça', label: 'Peça(s)', short: 'pç', step: 1, allowsFractions: false },
};

export const UNIT_LIST: UnitDefinition[] = Object.values(UNITS);

export function formatQuantityWithUnit(qty: number, unitKey: UnitType): string {
  const unit = UNITS[unitKey] || UNITS.un;
  const formattedQty = Number.isInteger(qty) ? qty.toString() : qty.toFixed(1).replace('.', ',');
  return `${formattedQty} ${unit.short}`;
}
