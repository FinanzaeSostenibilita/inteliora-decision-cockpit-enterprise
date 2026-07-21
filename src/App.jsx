import { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import Shell from './components/layout/Shell';
import EnterpriseErrorBoundary from './components/layout/EnterpriseErrorBoundary';
import companies, { getCompanyById } from './data/master/companies';
import { buildUnifiedBusinessModel } from './data/businessModel';
import './styles/enterprise.css';
import './styles/enterprise-design-system.css';
import './styles/rc1-production-readiness.css';
import './styles/rc2-demo-commerciale.css';
import './styles/rc3-enterprise-intelligence.css';
import './styles/rc4-enterprise-freeze.css';
import './styles/enterprise-ux-polish-sprint2.css';
import './styles/enterprise-ux-polish-sprint3.css';
import './styles/enterprise-stabilization-106.css';
import './styles/enterprise-2-rc1-milestone-e.css';
import './styles/enterprise-2-rc1-visual-fix.css';
import './styles/enterprise-widget-modal-v2.css';
import './styles/enterprise-2-rc1-layout-fix-02.css';
import './styles/enterprise-widget-popup-preview-fix.css';
import './styles/enterprise-2-rc1-visual-polish-04.css';
import './styles/enterprise-surface.css';
import './styles/enterprise-theme-layer.css';

const PASSWORD = 'Inteliora2026';

const GuidedHome = lazy(() => import('./pages/GuidedHome'));
const ExecutiveCockpit = lazy(() => import('./pages/ExecutiveCockpit'));
const PortfolioExecutive = lazy(() => import('./pages/PortfolioExecutive'));
const GeoIntelligence = lazy(() => import('./pages/GeoIntelligence'));
const SearchCompanies = lazy(() => import('./pages/SearchCompanies'));
const DigitalTwin = lazy(() => import('./pages/DigitalTwin'));
const Scorecard360 = lazy(() => import('./pages/Scorecard360'));
const RiskIntelligence = lazy(() => import('./pages/RiskIntelligence'));
const CustomerIntelligence = lazy(() => import('./pages/CustomerIntelligence'));
const SupplierIntelligence = lazy(() => import('./pages/SupplierIntelligence'));
const ESGCockpit = lazy(() => import('./pages/ESGCockpit'));
const FinancialCockpit = lazy(() => import('./pages/FinancialCockpit'));
const AiAdvisor = lazy(() => import('./pages/AiAdvisor'));
const AlertsMonitoring = lazy(() => import('./pages/AlertsMonitoring'));
const NewCustomerApproval = lazy(() => import('./pages/NewCustomerApproval'));
const CustomerCreditIntelligence = lazy(() => import('./pages/CustomerCreditIntelligence'));
const CreditPolicyDesigner = lazy(() => import('./pages/CreditPolicyDesigner'));
const ReportsAnalytics = lazy(() => import('./pages/ReportsAnalytics'));
const CollectionIntelligence = lazy(() => import('./pages/CollectionIntelligence'));
const ModulePlaceholder = lazy(() => import('./pages/ModulePlaceholder'));
const Administration = lazy(() => import('./pages/Administration'));
const PlatformConfiguration = lazy(() => import('./pages/PlatformConfiguration'));
const PlatformTour = lazy(() => import('./components/guided/PlatformTour'));
const WidgetMarketplace = lazy(() => import('./pages/WidgetMarketplace'));

function Login({ onLogin }) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState(false);
  const submit = () => (password === PASSWORD ? onLogin() : setError(true));

  return <div className="login">
    <div className="login-card">
      <div className="brand big">
        <div className="brand-mark">▰</div>
        <div><strong>Inteliora®</strong><small>Decision Cockpit Enterprise</small></div>
      </div>
      <h1>Corporate Intelligence riservata</h1>
      <p>Ambiente demo protetto con dataset aziendale reale, funzioni export, reportistica e AI Advisor simulato.</p>
      <input
        type="password"
        autoFocus
        placeholder="Password demo"
        value={password}
        onChange={(event) => setPassword(event.target.value)}
        onKeyDown={(event) => event.key === 'Enter' && submit()}
      />
      <button onClick={submit}>Accedi alla piattaforma</button>
      {error && <em>Password non corretta. Usa Inteliora2026</em>}
    </div>
  </div>;
}

function PageLoader() {
  return <div className="rc1-page-loader">
    <div className="rc1-page-loader-card">
      <strong>Caricamento modulo Inteliora®</strong>
      <p>Code splitting attivo: il modulo viene caricato solo quando necessario.</p>
      <div className="rc1-loader-bar"><i /></div>
    </div>
  </div>;
}

function getInitialPage() {
  try { return window.location.hash?.replace('#', '') || 'home'; } catch (_) { return 'home'; }
}

export default function App() {
  const [auth, setAuth] = useState(() => localStorage.getItem('inteliora-auth') === '1');
  const [page, setRawPage] = useState(getInitialPage);
  const [tourRun, setTourRun] = useState(0);
  const [selectedId, setSelectedId] = useState(companies[0].id);

  const businessModel = useMemo(() => buildUnifiedBusinessModel(companies), []);
  const company = useMemo(() => businessModel.entities.find((entity) => entity.id === selectedId) || getCompanyById(selectedId), [selectedId, businessModel]);

  const scrollTop = useCallback(() => {
    window.setTimeout(() => window.scrollTo({ top: 0, behavior: 'smooth' }), 30);
  }, []);

  const setPage = useCallback((nextPage) => {
    setRawPage(nextPage);
    try {
      if (window.location.hash !== `#${nextPage}`) window.history.pushState({ page: nextPage }, '', `#${nextPage}`);
    } catch (_) {}
    scrollTop();
  }, [scrollTop]);

  const startGuidedTour = useCallback(() => setTourRun((count) => count + 1), []);

  useEffect(() => {
    try {
      if (!window.location.hash) window.history.replaceState({ page }, '', `#${page}`);
      const onPop = (event) => {
        const hashPage = window.location.hash?.replace('#', '');
        const next = event.state?.page || hashPage || 'home';
        setRawPage(next);
        scrollTop();
      };
      window.addEventListener('popstate', onPop);
      return () => window.removeEventListener('popstate', onPop);
    } catch (_) {
      return undefined;
    }
  }, [page, scrollTop]);

  useEffect(() => { scrollTop(); }, [page, scrollTop]);

  const props = useMemo(() => ({
    company,
    companies: businessModel.entities,
    businessModel,
    setSelectedId,
    setPage,
    onStartTour: startGuidedTour,
  }), [company, businessModel, setPage, startGuidedTour]);

  const pages = useMemo(() => ({
    home: <GuidedHome {...props} />,
    executive: <ExecutiveCockpit {...props} />,
    portfolio: <PortfolioExecutive {...props} />,
    geo: <GeoIntelligence {...props} />,
    search: <SearchCompanies {...props} />,
    digital: <DigitalTwin {...props} />,
    scorecard: <Scorecard360 {...props} />,
    risk: <RiskIntelligence {...props} />,
    customer: <CustomerIntelligence {...props} />,
    supplier: <SupplierIntelligence {...props} />,
    esg: <ESGCockpit {...props} />,
    financial: <FinancialCockpit {...props} />,
    advisor: <AiAdvisor {...props} />,
    alerts: <AlertsMonitoring {...props} />,
    newcustomer: <NewCustomerApproval {...props} />,
    customercredit: <CustomerCreditIntelligence {...props} />,
    creditpolicy: <CreditPolicyDesigner {...props} />,
    reports: <ReportsAnalytics {...props} />,
    marketplace: <WidgetMarketplace {...props} />,
    collection: <CollectionIntelligence {...props} />,
    treasury: <ModulePlaceholder type="treasury" {...props} />,
    cashflow: <ModulePlaceholder type="cashflow" {...props} />,
    banking: <ModulePlaceholder type="banking" {...props} />,
    strategy: <ModulePlaceholder type="strategy" {...props} />,
    board: <ModulePlaceholder type="board" {...props} />,
    territory: <ModulePlaceholder type="territory" {...props} />,
    competitive: <ModulePlaceholder type="competitive" {...props} />,
    supplierrisk: <ModulePlaceholder type="supplierrisk" {...props} />,
    esggap: <ModulePlaceholder type="esggap" {...props} />,
    administration: <Administration {...props} />,
    platformconfig: <PlatformConfiguration {...props} />,
  }), [props]);

  if (!auth) {
    return <Login onLogin={() => {
      localStorage.setItem('inteliora-auth', '1');
      setAuth(true);
      scrollTop();
    }} />;
  }

  return <EnterpriseErrorBoundary>
    <Shell
      page={page}
      setPage={setPage}
      companies={companies}
      selectedId={selectedId}
      setSelectedId={setSelectedId}
      company={company}
      onLogout={() => {
        localStorage.removeItem('inteliora-auth');
        setAuth(false);
        scrollTop();
      }}
    >
      <Suspense fallback={<PageLoader />}>
        {pages[page] || pages.home}
        <PlatformTour runId={tourRun} setPage={setPage} />
      </Suspense>
    </Shell>
  </EnterpriseErrorBoundary>;
}
