export function formatarMoeda(valor) {
  if (isNaN(valor)) return 'R$ 0,00';
  return `R$ ${Number(valor).toFixed(2).replace('.', ',')}`;
}