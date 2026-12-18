/** Fluxo: fictitious data for a 90-day cash forecast and a collections sequence. */
export const HOJE = '2027-03-03';
export const SALDO = 138_400;
export const DIAS = 90;

const D = (s: string) => { const [y, m, d] = s.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)); };
export const iso = (d: Date) => d.toISOString().slice(0, 10);
export const addDias = (s: string, n: number) => { const x = D(s); x.setUTCDate(x.getUTCDate() + n); return iso(x); };
export const diff = (a: string, b: string) => Math.round((D(b).getTime() - D(a).getTime()) / 864e5);
export const br = (s: string) => `${s.slice(8, 10)}/${s.slice(5, 7)}`;

/** Monthly contracts: each one bills on its due day every month. score = chance of paying on time. */
export const contratos = [
  { cliente: 'Rede Sul Farmácias', valor: 48_000, dia: 5, score: 0.97 },
  { cliente: 'Construtora Aurora', valor: 36_500, dia: 10, score: 0.86 },
  { cliente: 'Metalúrgica Guaíba', valor: 29_800, dia: 10, score: 0.92 },
  { cliente: 'Hotel Atlântico', valor: 18_200, dia: 15, score: 0.71 },
  { cliente: 'Agro Vale Verde', valor: 42_000, dia: 20, score: 0.9 },
  { cliente: 'Transportes Pampa', valor: 24_600, dia: 20, score: 0.78 },
  { cliente: 'Clínica Bem Viver', valor: 12_900, dia: 25, score: 0.83 },
  { cliente: 'Supermercado Dalla', valor: 21_300, dia: 25, score: 0.68 },
  { cliente: 'Plásticos Estrela', valor: 16_400, dia: 28, score: 0.88 },
];

export type Fatura = { id: string; cliente: string; valor: number; venc: string; pago: boolean; score: number; acao: string };
const fx = (id: string, cliente: string, valor: number, venc: string, pago: boolean, score: number, acao: string): Fatura => ({ id, cliente, valor, venc, pago, score, acao });

/** Open and recent invoices. The overdue ones are what the collection sequence works on. */
export const faturasBase: Fatura[] = [
  fx('NF 4821', 'Supermercado Dalla', 21_300, '2027-02-25', false, 0.68, 'WhatsApp D0 enviado'),
  fx('NF 4818', 'Hotel Atlântico', 18_200, '2027-02-15', false, 0.52, 'E-mail D-3 enviado'),
  fx('NF 4815', 'Transportes Pampa', 24_600, '2027-02-20', false, 0.74, 'WhatsApp D0 enviado'),
  fx('NF 4809', 'Cerâmica Vale do Taquari', 9_800, '2027-02-08', false, 0.41, 'Sem resposta há 9 dias'),
  fx('NF 4826', 'Clínica Bem Viver', 12_900, '2027-02-25', false, 0.83, 'E-mail D-3 enviado'),
  fx('NF 4830', 'Plásticos Estrela', 16_400, '2027-02-28', true, 0.88, 'Pago por PIX'),
  fx('NF 4829', 'Agro Vale Verde', 42_000, '2027-02-20', true, 0.9, 'Pago por boleto'),
  fx('NF 4833', 'Rede Sul Farmácias', 48_000, '2027-03-05', false, 0.97, 'Lembrete agendado'),
  fx('NF 4834', 'Construtora Aurora', 36_500, '2027-03-10', false, 0.86, 'Lembrete agendado'),
  fx('NF 4835', 'Metalúrgica Guaíba', 29_800, '2027-03-10', false, 0.92, 'Lembrete agendado'),
  fx('NF 4836', 'Hotel Atlântico', 18_200, '2027-03-15', false, 0.71, '—'),
  fx('NF 4837', 'Agro Vale Verde', 42_000, '2027-03-20', false, 0.9, '—'),
  fx('NF 4838', 'Transportes Pampa', 24_600, '2027-03-20', false, 0.78, '—'),
  fx('NF 4839', 'Clínica Bem Viver', 12_900, '2027-03-25', false, 0.83, '—'),
  fx('NF 4840', 'Supermercado Dalla', 21_300, '2027-03-25', false, 0.68, '—'),
  fx('NF 4841', 'Plásticos Estrela', 16_400, '2027-03-28', false, 0.88, '—'),
];

/** Fixed costs. dia = day of month; 'sex' = every Friday. */
export const despesas = [
  { nome: 'Folha de pagamento', valor: 132_000, dia: 5 },
  { nome: 'Pró-labore', valor: 24_000, dia: 1 },
  { nome: 'Aluguel e condomínio', valor: 16_500, dia: 10 },
  { nome: 'Impostos (Simples)', valor: 31_200, dia: 20 },
  { nome: 'Nuvem e software', valor: 7_900, dia: 15 },
  { nome: 'Fornecedores', valor: 6_800, dia: 'sex' as const },
];

export type Canal = 'email' | 'whatsapp' | 'ligacao' | 'sms' | 'protesto';
export type Etapa = { id: string; d: number; canal: Canal; nome: string; on: boolean; ef: number; msg: string };
export const reguaBase: Etapa[] = [
  { id: 'e1', d: -3, canal: 'email', nome: 'Lembrete amigável', on: true, ef: 0.16, msg: 'Olá, {{cliente}}! Sua fatura de {{valor}} vence em {{vencimento}}. O boleto e o PIX estão aqui: {{link}}' },
  { id: 'e2', d: 0, canal: 'whatsapp', nome: 'Boleto e PIX no dia', on: false, ef: 0.2, msg: 'Oi, {{cliente}}. Hoje vence a fatura de {{valor}}. Pague pelo PIX copia e cola: {{link}}' },
  { id: 'e3', d: 3, canal: 'whatsapp', nome: 'Segundo aviso', on: false, ef: 0.18, msg: '{{cliente}}, a fatura de {{valor}} venceu em {{vencimento}}. Se já pagou, desconsidere. Para pagar: {{link}}' },
  { id: 'e4', d: 7, canal: 'ligacao', nome: 'Ligação do financeiro', on: false, ef: 0.2, msg: 'Roteiro: confirmar recebimento da fatura de {{valor}}, entender o motivo do atraso e oferecer nova data.' },
  { id: 'e5', d: 15, canal: 'email', nome: 'Proposta de acordo', on: false, ef: 0.12, msg: '{{cliente}}, podemos dividir {{valor}} em até 3 vezes sem juros. Responda este e-mail para fechar o acordo.' },
  { id: 'e6', d: 30, canal: 'protesto', nome: 'Protesto em cartório', on: false, ef: 0.1, msg: 'Envio do título ao cartório de protesto. O cliente é avisado por e-mail 48 horas antes.' },
];

/** Share of late money the sequence brings back: each active step converts part of what is still open. */
export const recuperacao = (r: Etapa[]) => 1 - r.filter((e) => e.on && e.d >= -3).reduce((a, e) => a * (1 - e.ef), 1);

export type Dia = { data: string; saldo: number; ent: number; sai: number };

/**
 * Daily balance for the next 90 days.
 * inad = share of invoices not paid on the due date; rec = share of that late money recovered, about 12 days later.
 */
export function projetar(faturas: Fatura[], inad: number, rec: number): Dia[] {
  const ent = new Array(DIAS + 1).fill(0), sai = new Array(DIAS + 1).fill(0);
  const put = (arr: number[], data: string, v: number) => { const i = diff(HOJE, data); if (i >= 1 && i <= DIAS) arr[i] += v; };
  const lateIn = (venc: string, v: number) => {
    put(ent, venc, v * (1 - inad));
    put(ent, addDias(venc, 12), v * inad * rec);
  };
  // open invoices already issued
  for (const f of faturas) {
    if (f.pago) continue;
    if (f.venc < HOJE) put(ent, addDias(HOJE, 6 + Math.round((1 - f.score) * 20)), f.valor * Math.min(0.95, f.score * (0.35 + rec)));
    else lateIn(f.venc, f.valor);
  }
  // contracts billed in April and May
  for (const m of ['2027-04', '2027-05']) for (const c of contratos) lateIn(`${m}-${String(c.dia).padStart(2, '0')}`, c.valor);
  // fixed costs
  for (let i = 1; i <= DIAS; i++) {
    const data = addDias(HOJE, i); const dia = Number(data.slice(8)); const w = D(data).getUTCDay();
    for (const d of despesas) if (d.dia === 'sex' ? w === 5 : d.dia === dia) sai[i] += d.valor;
  }
  const out: Dia[] = [{ data: HOJE, saldo: SALDO, ent: 0, sai: 0 }];
  for (let i = 1; i <= DIAS; i++) out.push({ data: addDias(HOJE, i), saldo: out[i - 1].saldo + ent[i] - sai[i], ent: ent[i], sai: sai[i] });
  return out;
}

export const canalNome: Record<Canal, string> = { email: 'E-mail', whatsapp: 'WhatsApp', ligacao: 'Ligação', sms: 'SMS', protesto: 'Protesto' };
