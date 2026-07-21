import { useMemo, useState } from 'react';
import Panel from '../components/ui/Panel';
import Badge from '../components/ui/Badge';
import DataTable from '../components/ui/DataTable';
import { compactMoney, scoreTone } from '../utils/format';

const PAGE_SIZE = 10;

export default function SearchCompanies({companies,setSelectedId,setPage}){
  const [q,setQ]=useState('');
  const [sector,setSector]=useState('Tutti');
  const [region,setRegion]=useState('Tutte');
  const [risk,setRisk]=useState('Tutti');
  const [pageIndex,setPageIndex]=useState(0);

  const sectors = useMemo(()=>['Tutti', ...Array.from(new Set(companies.map(c=>c.sector).filter(Boolean))).sort()], [companies]);
  const regions = useMemo(()=>['Tutte', ...Array.from(new Set(companies.map(c=>c.region).filter(Boolean))).sort()], [companies]);
  const rows=useMemo(()=>{
    const term = q.trim().toLowerCase();
    return companies.filter(c=>{
      const haystack = `${c.name} ${c.sector} ${c.region} ${c.vat} ${c.city||''}`.toLowerCase();
      const matchesText = !term || haystack.includes(term);
      const matchesSector = sector === 'Tutti' || c.sector === sector;
      const matchesRegion = region === 'Tutte' || c.region === region;
      const matchesRisk = risk === 'Tutti' || (risk === 'Basso' && c.risk <= 55) || (risk === 'Medio' && c.risk > 55 && c.risk <= 65) || (risk === 'Alto' && c.risk > 65);
      return matchesText && matchesSector && matchesRegion && matchesRisk;
    });
  },[q,sector,region,risk,companies]);
  const pageCount = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const safePage = Math.min(pageIndex, pageCount - 1);
  const visibleRows = rows.slice(safePage * PAGE_SIZE, safePage * PAGE_SIZE + PAGE_SIZE);
  const openCompany = (r) => { setSelectedId(r.id); setPage('digital'); };
  const updateFilter = (fn) => (value) => { fn(value); setPageIndex(0); };

  return <div className="page search-digital-page">
    <h1>RICERCA AZIENDE · COMPANY DIGITAL TWIN</h1>
    <p>Ricerca anagrafica per aprire la scheda puntuale azienda: governance, soci, cariche, unità operative, KPI, scoring, report e grafo relazionale.</p>
    <div className="search-hero digital-search-only search-companies-hero-v114">
      <input value={q} onChange={e=>updateFilter(setQ)(e.target.value)} placeholder="Cerca per ragione sociale, P.IVA, settore, regione..." autoFocus />
      <select value={sector} onChange={e=>updateFilter(setSector)(e.target.value)}>{sectors.map(item=><option key={item}>{item}</option>)}</select>
      <select value={region} onChange={e=>updateFilter(setRegion)(e.target.value)}>{regions.map(item=><option key={item}>{item}</option>)}</select>
      <select value={risk} onChange={e=>updateFilter(setRisk)(e.target.value)}><option>Tutti</option><option>Basso</option><option>Medio</option><option>Alto</option></select>
      <button type="button" onClick={()=>{setQ('');setSector('Tutti');setRegion('Tutte');setRisk('Tutti');setPageIndex(0);}}>Reset</button>
    </div>
    <div className="search-summary-strip">
      <span><b>{rows.length}</b> aziende trovate</span>
      <span>Pagina {safePage + 1} di {pageCount}</span>
      <span>Filtri attivi su testo, settore, regione e rischio</span>
    </div>
    <Panel title="Risultati ricerca" subtitle="La selezione apre direttamente analisi anagrafica, report e grafo societario dinamico">
      <div className="portfolio-table-toolbar">
        <span>Mostra {rows.length ? safePage * PAGE_SIZE + 1 : 0}-{Math.min((safePage + 1) * PAGE_SIZE, rows.length)} di {rows.length}</span>
        <div className="portfolio-table-pager"><button type="button" disabled={safePage===0} onClick={()=>setPageIndex(p=>Math.max(0,p-1))}>←</button><strong>{safePage+1} / {pageCount}</strong><button type="button" disabled={safePage>=pageCount-1} onClick={()=>setPageIndex(p=>Math.min(pageCount-1,p+1))}>→</button></div>
      </div>
      <DataTable columns={[{key:'name',label:'Ragione sociale'},{key:'vat',label:'P.IVA / CF'},{key:'sector',label:'Settore'},{key:'region',label:'Regione'},{key:'revenue',label:'Ricavi',render:r=>compactMoney(r.revenue)},{key:'score',label:'Score',render:r=><Badge tone={scoreTone(r.score)}>{r.score}/100</Badge>},{key:'risk',label:'Rischio',render:r=><Badge tone={r.risk>65?'red':r.risk>55?'orange':'green'}>{r.risk}/100</Badge>},{key:'creditLimit',label:'Credit limit',render:r=>compactMoney(r.creditLimit)},{key:'action',label:'Azione',render:r=><button className="table-action" onClick={(e)=>{e.stopPropagation();openCompany(r)}}>Apri Twin</button>}]} rows={visibleRows} onRowClick={openCompany}/>
    </Panel>
  </div>;
}
