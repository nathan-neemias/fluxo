import { useMemo, useRef, useState } from 'react';
import { TourLayer, Toast, useToast, useTourCursor, Icon, brl, brlK, type TourBase } from '../kit/tour';
import { HOJE, DIAS, SALDO, br, diff, faturasBase, despesas, reguaBase, recuperacao, projetar, canalNome, addDias, type Etapa, type Canal, type Fatura } from './data';
import './fluxo.css';

/**
 * Fluxo: 90-day cash forecast with a what-if on late payments, and the collection sequence that changes it.
 * demo = a tour step (scripted, read-only); null = fully interactive.
 */
type View = 'caixa' | 'receber' | 'regua';
type Tab = 'todos' | 'vencidos' | 'avencer' | 'pagos';
type Step = TourBase & { view: View; inad?: number; on?: string[]; etapa?: string; tab?: Tab; marcados?: string[]; cobrado?: boolean; hover?: boolean; toast?: string };

export const TOUR: Step[] = [
  { view: 'caixa', cursor: 'chart', caption: 'O saldo do caixa projetado dia a dia, pelos próximos 90 dias.' },
  { view: 'caixa', cursor: 'kpi-min', hover: true, caption: 'O pior dia aparece antes de virar problema.' },
  { view: 'caixa', cursor: 'inad', inad: 0.28, hover: true, caption: 'E se 28% dos clientes atrasarem? O caixa fica negativo em maio.' },
  { view: 'regua', cursor: 'nav-regua', inad: 0.28, click: true, caption: 'A régua de cobrança decide quem recebe o quê, e quando.' },
  { view: 'regua', cursor: 'tg-e3', inad: 0.28, on: ['e3'], etapa: 'e3', click: true, caption: 'Liga o segundo aviso no WhatsApp, três dias após o vencimento…' },
  { view: 'regua', cursor: 'tg-e4', inad: 0.28, on: ['e3', 'e4'], etapa: 'e4', click: true, caption: '…e a ligação do financeiro no sétimo dia.' },
  { view: 'caixa', cursor: 'kpi-min', inad: 0.28, on: ['e3', 'e4'], hover: true, toast: 'O menor saldo volta a ficar positivo', caption: 'Com a régua, o trimestre fecha no azul.' },
  { view: 'receber', cursor: 'tab-vencidos', inad: 0.28, on: ['e3', 'e4'], tab: 'vencidos', click: true, caption: 'Os vencidos, com a chance de cada cliente pagar.' },
  { view: 'receber', cursor: 'cobrar', inad: 0.28, on: ['e3', 'e4'], tab: 'vencidos', marcados: ['NF 4821', 'NF 4818', 'NF 4815', 'NF 4809', 'NF 4826'], cobrado: true, click: true, toast: '5 cobranças enviadas pelo WhatsApp', caption: 'Cobra todos de uma vez, com o PIX na mensagem.' },
];

const NAV: { id: View; label: string; icon: string }[] = [
  { id: 'caixa', label: 'Visão de caixa', icon: 'M3 17l5-5 4 3 8-8M15 7h5v5' },
  { id: 'receber', label: 'Contas a receber', icon: 'M4 6h16v12H4zM4 10h16M8 15h3' },
  { id: 'regua', label: 'Régua de cobrança', icon: 'M4 12h16M7 8v8M12 8v8M17 8v8' },
];
const CANAL_ICON: Record<Canal, string> = {
  email: 'M4 6h16v12H4zM4 7l8 6 8-6',
  whatsapp: 'M4 20l1.3-3.9A8 8 0 1112 20a8 8 0 01-3.9-1z',
  ligacao: 'M6.6 10.8a15 15 0 006.6 6.6l2.2-2.2a1 1 0 011-.25 11 11 0 003.5.56 1 1 0 011 1V20a1 1 0 01-1 1A17 17 0 013 4a1 1 0 011-1h3.5a1 1 0 011 1 11 11 0 00.56 3.5 1 1 0 01-.25 1z',
  sms: 'M4 5h16v11H8l-4 4z',
  protesto: 'M12 3l8 4v2H4V7zM6 10v7M10 10v7M14 10v7M18 10v7M4 20h16',
};
const W = 666, H = 520, PL = 64, PB = 28;

export default function FluxoApp({ demo = null }: { demo?: number | null }) {
  const root = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<View>('caixa');
  const [inad, setInad] = useState(0.08);
  const [regua, setRegua] = useState<Etapa[]>(reguaBase);
  const [etapa, setEtapa] = useState('e1');
  const [tab, setTab] = useState<Tab>('todos');
  const [faturas, setFaturas] = useState<Fatura[]>(faturasBase);
  const [marcados, setMarcados] = useState<string[]>([]);
  const [hover, setHover] = useState<number | null>(null);
  const [nova, setNova] = useState<null | { d: number; canal: Canal; nome: string }>(null);
  const [toast, setToast] = useToast();

  const st = demo !== null ? TOUR[Math.max(0, Math.min(TOUR.length - 1, demo))] : null;
  const V = st ? st.view : view;
  const IN = st ? st.inad ?? 0.08 : inad;
  const R = useMemo(() => (st ? reguaBase.map((e) => (st.on?.includes(e.id) ? { ...e, on: true } : e)) : regua), [st, regua]);
  const ET = st ? st.etapa ?? 'e1' : etapa;
  const TAB = st ? st.tab ?? 'todos' : tab;
  const MK = st ? st.marcados ?? [] : marcados;
  const F = useMemo(() => (st?.cobrado ? faturas.map((f) => (MK.includes(f.id) ? { ...f, acao: 'Cobrança enviada agora' } : f)) : faturas), [st, faturas, MK]);
  const TOAST = st ? st.toast ?? null : toast;
  const cur = useTourCursor(root, demo, st?.cursor);
  const act = <A extends unknown[]>(fn: (...a: A) => void) => (...a: A) => { if (demo === null) fn(...a); };

  const rec = recuperacao(R);
  const proj = useMemo(() => projetar(F, IN, rec), [F, IN, rec]);
  const semRegua = useMemo(() => projetar(F, IN, 0), [F, IN]);
  const min = proj.reduce((a, b) => (b.saldo < a.saldo ? b : a));
  const e30 = proj.slice(1, 31).reduce((a, d) => a + d.ent, 0);
  const s30 = proj.slice(1, 31).reduce((a, d) => a + d.sai, 0);
  const volta = proj[DIAS].saldo - semRegua[DIAS].saldo;

  // chart geometry
  const lo = Math.min(0, ...proj.map((d) => d.saldo)), hi = Math.max(...proj.map((d) => d.saldo));
  const yMin = lo < 0 ? lo * 1.25 : 0, yMax = hi * 1.12;
  const x = (i: number) => PL + (i / DIAS) * (W - PL - 10);
  const y = (v: number) => 10 + (1 - (v - yMin) / (yMax - yMin)) * (H - PB - 10);
  const line = proj.map((d, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(d.saldo).toFixed(1)}`).join('');
  const area = `${line}L${x(DIAS)},${y(yMin)}L${x(0)},${y(yMin)}Z`;
  const ticks = Array.from({ length: 5 }, (_, i) => yMin + ((yMax - yMin) * i) / 4);
  const minI = proj.indexOf(min);
  const HV = st ? (st.hover ? minI : null) : hover;
  const move = (e: React.PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect(); const px = ((e.clientX - r.left) / r.width) * W;
    setHover(Math.max(0, Math.min(DIAS, Math.round(((px - PL) / (W - PL - 10)) * DIAS))));
  };

  const shown = F.filter((f) => TAB === 'todos' || (TAB === 'pagos' ? f.pago : !f.pago && (TAB === 'vencidos' ? f.venc < HOJE : f.venc >= HOJE)));
  const status = (f: Fatura) => f.pago ? ['Pago', 'ok'] : f.venc < HOJE ? [`Vencido há ${diff(f.venc, HOJE)} dias`, 'late'] : diff(HOJE, f.venc) === 0 ? ['Vence hoje', 'soon'] : [`Vence em ${diff(HOJE, f.venc)} dias`, diff(HOJE, f.venc) <= 3 ? 'soon' : ''];
  const toggle = (id: string) => setRegua((r) => r.map((e) => (e.id === id ? { ...e, on: !e.on } : e)));
  const et = R.find((e) => e.id === ET) ?? R[0];
  const ex = faturasBase[0];
  const preview = et.msg.replaceAll('{{cliente}}', ex.cliente).replaceAll('{{valor}}', brl(ex.valor)).replaceAll('{{vencimento}}', br(ex.venc)).replaceAll('{{link}}', 'pix.fluxo.app/4821');
  const proxSaidas = proj.slice(1).flatMap((d) => despesas.filter((x) => x.dia !== 'sex' && Number(d.data.slice(8)) === x.dia).map((x) => ({ ...x, data: d.data }))).slice(0, 5);

  return (
    <div className={`fx${demo !== null ? ' is-demo' : ''}`} ref={root}>
      <aside className="fx-side">
        <div className="fx-brand"><svg width="28" height="28" viewBox="0 0 28 28"><rect width="28" height="28" rx="8" fill="#2dd4a7" /><path d="M5 18c4 0 4-8 9-8s5 8 9 8" stroke="#0d1420" strokeWidth="2.6" fill="none" strokeLinecap="round" /></svg>Fluxo</div>
        <nav>{NAV.map((n) => <button key={n.id} data-tour={`nav-${n.id}`} className={V === n.id ? 'on' : ''} onClick={act(() => setView(n.id))}><Icon d={n.icon} />{n.label}</button>)}</nav>
        <div className="fx-co"><small>Empresa</small><b>Estúdio Norte Software</b><span>Conta principal · Banco fictício</span></div>
        <div className="fx-me"><i>LP</i><div><b>Lívia Prates</b><span>Financeiro</span></div></div>
      </aside>

      <section className="fx-main">
        {V === 'caixa' && (
          <div className="fx-caixa">
            <div className="fx-head"><h2>Caixa dos próximos 90 dias</h2><span>Hoje, {br(HOJE)}/2027</span></div>
            <div className="fx-kpis">
              <div><small>Saldo hoje</small><b>{brl(SALDO)}</b></div>
              <div><small>Entradas em 30 dias</small><b className="up">{brl(e30)}</b></div>
              <div><small>Saídas em 30 dias</small><b>{brl(s30)}</b></div>
              <div data-tour="kpi-min" className={min.saldo < 0 ? 'neg' : 'pos'}><small>Menor saldo em 90 dias</small><b>{min.saldo < 0 ? '−' : ''}{brl(Math.abs(min.saldo))}</b><em>em {br(min.data)}</em></div>
            </div>
            <div className="fx-grid">
              <div className="fx-panel fx-chart" data-tour="chart">
                <div className="fx-panel-h"><h4>Saldo projetado</h4><span><i className="lg a" />com a régua atual<i className="lg b" />sem cobrança</span></div>
                <svg viewBox={`0 0 ${W} ${H}`} onPointerMove={demo === null ? move : undefined} onPointerLeave={act(() => setHover(null))}>
                  <defs>
                    <linearGradient id="fxg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#2dd4a7" stopOpacity=".38" /><stop offset="1" stopColor="#2dd4a7" stopOpacity="0" /></linearGradient>
                    <clipPath id="fxneg"><rect x="0" y={y(0)} width={W} height={H} /></clipPath>
                  </defs>
                  {ticks.map((t) => <g key={t}><line x1={PL} x2={W - 10} y1={y(t)} y2={y(t)} className="gl" /><text x={PL - 10} y={y(t) + 4} textAnchor="end">{brlK(t)}</text></g>)}
                  {[0, 15, 30, 45, 60, 75, 90].map((i) => <text key={i} x={x(i)} y={H - 8} textAnchor="middle">{br(addDias(HOJE, i))}</text>)}
                  <path className="fx-ghost" style={{ d: `path('${semRegua.map((d, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(d.saldo).toFixed(1)}`).join('')}')` } as React.CSSProperties} />
                  <path className="fx-area" style={{ d: `path('${area}')` } as React.CSSProperties} fill="url(#fxg)" />
                  <path className="fx-area neg" style={{ d: `path('${area}')` } as React.CSSProperties} clipPath="url(#fxneg)" />
                  <path className="fx-line" style={{ d: `path('${line}')` } as React.CSSProperties} />
                  {lo < 0 && <line x1={PL} x2={W - 10} y1={y(0)} y2={y(0)} className="zero" />}
                  <circle cx={x(minI)} cy={y(min.saldo)} r="5" className={`fx-min${min.saldo < 0 ? ' neg' : ''}`} />
                  {HV !== null && (() => {
                    const d = proj[HV]; const tx = Math.min(W - 190, Math.max(PL, x(HV) - 90));
                    return <g className="fx-tip"><line x1={x(HV)} x2={x(HV)} y1={10} y2={H - PB} /><circle cx={x(HV)} cy={y(d.saldo)} r="4" />
                      <foreignObject x={tx} y={Math.max(4, y(d.saldo) - 92)} width="180" height="78"><div className="fx-tipbox"><small>{br(d.data)}</small><b className={d.saldo < 0 ? 'neg' : ''}>{d.saldo < 0 ? '−' : ''}{brl(Math.abs(d.saldo))}</b><span>+{brlK(d.ent)} · −{brlK(d.sai)}</span></div></foreignObject></g>;
                  })()}
                </svg>
              </div>
              <div className="fx-side-col">
                <div className="fx-panel" data-tour="inad">
                  <h4>Simular atrasos</h4>
                  <div className="fx-sim"><span>Clientes que pagam atrasado</span><b>{Math.round(IN * 100)}%</b></div>
                  <input type="range" min={0} max={0.4} step={0.01} value={IN} onChange={(e) => setInad(Number(e.target.value))} disabled={demo !== null} style={{ '--p': `${(IN / 0.4) * 100}%` } as React.CSSProperties} />
                  <p className="fx-note">Hoje a média dos últimos 6 meses é 8%.</p>
                </div>
                <div className="fx-panel">
                  <h4>Régua de cobrança</h4>
                  <div className="fx-sim"><span>Recupera dos atrasos</span><b className="up">{Math.round(rec * 100)}%</b></div>
                  <p className="fx-note">{R.filter((e) => e.on).length} de {R.length} etapas ligadas. Traz de volta {brlK(volta)} em 90 dias.</p>
                  <button className="fx-btn ghost" onClick={act(() => setView('regua'))}>Editar régua</button>
                </div>
                <div className="fx-panel fx-out">
                  <h4>Próximas saídas</h4>
                  {proxSaidas.map((s) => <div key={s.nome + s.data}><span>{s.nome}<small>{br(s.data)}</small></span><b>{brl(s.valor)}</b></div>)}
                </div>
              </div>
            </div>
          </div>
        )}

        {V === 'receber' && (
          <div className="fx-rec">
            <div className="fx-head"><h2>Contas a receber</h2>
              <button className="fx-btn" data-tour="cobrar" disabled={!MK.length} onClick={act(() => { setFaturas((fs) => fs.map((f) => (marcados.includes(f.id) ? { ...f, acao: 'Cobrança enviada agora' } : f))); setToast(`${marcados.length} cobranças enviadas pelo WhatsApp`); setMarcados([]); })}>
                <Icon d={CANAL_ICON.whatsapp} s={16} />Cobrar selecionados{MK.length ? ` (${MK.length})` : ''}
              </button>
            </div>
            <div className="fx-tabs">
              {(['todos', 'vencidos', 'avencer', 'pagos'] as Tab[]).map((t) => <button key={t} data-tour={`tab-${t}`} className={TAB === t ? 'on' : ''} onClick={act(() => { setTab(t); setMarcados([]); })}>{{ todos: 'Todas', vencidos: 'Vencidas', avencer: 'A vencer', pagos: 'Pagas' }[t]}<em>{F.filter((f) => t === 'todos' || (t === 'pagos' ? f.pago : !f.pago && (t === 'vencidos' ? f.venc < HOJE : f.venc >= HOJE))).length}</em></button>)}
            </div>
            <div className="fx-table">
              <div className="fx-tr th"><span /><span>Cliente</span><span>Fatura</span><span>Vencimento</span><span>Valor</span><span>Situação</span><span>Chance de pagar</span><span>Última ação</span></div>
              {shown.map((f) => {
                const [s, k] = status(f); const on = MK.includes(f.id);
                return (
                  <label key={f.id} className={`fx-tr${on ? ' sel' : ''}`}>
                    <span><input type="checkbox" checked={on} disabled={f.pago || demo !== null} onChange={() => setMarcados((m) => (on ? m.filter((x) => x !== f.id) : [...m, f.id]))} /></span>
                    <span><b>{f.cliente}</b></span><span className="mute">{f.id}</span><span>{br(f.venc)}</span><span className="num">{brl(f.valor)}</span>
                    <span><i className={`fx-st ${k}`}>{s}</i></span>
                    <span className="fx-score"><span><em style={{ width: `${f.score * 100}%`, background: f.score > 0.8 ? '#2dd4a7' : f.score > 0.6 ? '#f5b546' : '#ff6b6b' }} /></span><b>{Math.round(f.score * 100)}%</b></span>
                    <span className={`mute${f.acao === 'Cobrança enviada agora' ? ' sent' : ''}`}>{f.acao}</span>
                  </label>
                );
              })}
            </div>
          </div>
        )}

        {V === 'regua' && (
          <div className="fx-regua">
            <div className="fx-head"><h2>Régua de cobrança</h2><button className="fx-btn ghost" onClick={act(() => setNova({ d: 10, canal: 'sms', nome: 'Lembrete por SMS' }))}>+ Adicionar etapa</button></div>
            <div className="fx-rg-grid">
              <div className="fx-panel fx-track">
                <h4>Do lembrete ao protesto</h4>
                <div className="fx-steps" style={{ gridTemplateColumns: `repeat(${R.length}, minmax(0, 1fr))` }}>
                  {R.map((e) => (
                    <div key={e.id} className={`fx-step${e.on ? ' on' : ''}${ET === e.id ? ' sel' : ''}`} onClick={act(() => setEtapa(e.id))}>
                      <small className="fx-d">{e.d === 0 ? 'No vencimento' : e.d < 0 ? `${-e.d} dias antes` : `${e.d} dias depois`}</small>
                      <i className="fx-node" />
                      <div className="fx-card">
                        <div className="fx-step-h"><span className={`fx-ch c-${e.canal}`}><Icon d={CANAL_ICON[e.canal]} s={15} /></span>
                          <button className={`fx-tg${e.on ? ' on' : ''}`} data-tour={`tg-${e.id}`} aria-label={e.on ? 'Desligar etapa' : 'Ligar etapa'} onClick={act((ev: React.MouseEvent) => { ev.stopPropagation(); toggle(e.id); setEtapa(e.id); })}><i /></button>
                        </div>
                        <b>{e.nome}</b><span>{canalNome[e.canal]}</span><span className="ef">recupera {Math.round(e.ef * 100)}%</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <div className="fx-panel fx-sum">
                <small>Recuperação estimada</small><b className="big">{Math.round(rec * 100)}%</b>
                <small>Volta para o caixa em 90 dias</small><b className="up">{brl(volta)}</b>
                <small>Menor saldo projetado</small><b className={min.saldo < 0 ? 'neg' : 'up'}>{min.saldo < 0 ? '−' : ''}{brl(Math.abs(min.saldo))}</b>
              </div>
              <div className="fx-panel fx-msg">
                <h4>Mensagem: {et.nome}</h4>
                <textarea value={et.msg} readOnly={demo !== null} onChange={(e) => setRegua((r) => r.map((x) => (x.id === et.id ? { ...x, msg: e.target.value } : x)))} />
                <div className="fx-vars">{['{{cliente}}', '{{valor}}', '{{vencimento}}', '{{link}}'].map((v) => <code key={v}>{v}</code>)}</div>
              </div>
              <div className="fx-panel fx-prev">
                <h4>Como o cliente recebe</h4>
                <div className={`fx-bubble c-${et.canal}`}><small>{canalNome[et.canal]} para {ex.cliente}</small><p>{preview}</p></div>
              </div>
            </div>
          </div>
        )}
      </section>

      {nova && (
        <div className="fx-modal" onClick={() => setNova(null)}>
          <form className="fx-dlg" onClick={(e) => e.stopPropagation()} onSubmit={(e) => { e.preventDefault(); const id = 'e' + Date.now(); setRegua((r) => [...r, { id, d: nova.d, canal: nova.canal, nome: nova.nome, on: true, ef: 0.08, msg: 'Olá, {{cliente}}. A fatura de {{valor}} segue em aberto: {{link}}' }].sort((a, b) => a.d - b.d)); setEtapa(id); setNova(null); setToast('Etapa adicionada à régua'); }}>
            <h3>Nova etapa</h3>
            <label>Nome<input value={nova.nome} onChange={(e) => setNova({ ...nova, nome: e.target.value })} /></label>
            <label>Dias após o vencimento<input type="number" min={-10} max={30} value={nova.d} onChange={(e) => setNova({ ...nova, d: Number(e.target.value) })} /></label>
            <label>Canal<select value={nova.canal} onChange={(e) => setNova({ ...nova, canal: e.target.value as Canal })}>{(Object.keys(canalNome) as Canal[]).map((c) => <option key={c} value={c}>{canalNome[c]}</option>)}</select></label>
            <div className="fx-dlg-f"><button type="button" className="fx-btn ghost" onClick={() => setNova(null)}>Cancelar</button><button className="fx-btn">Adicionar etapa</button></div>
          </form>
        </div>
      )}
      <Toast msg={TOAST} />
      {st && <TourLayer cur={cur} caption={st.caption} click={st.click} id={demo!} tint="#0d1420" />}
    </div>
  );
}
