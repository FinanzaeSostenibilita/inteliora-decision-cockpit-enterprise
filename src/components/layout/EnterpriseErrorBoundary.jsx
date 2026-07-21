import { Component } from 'react';
import Button from '../ui/Button';

export default class EnterpriseErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    try {
      console.error('Inteliora Enterprise UI boundary', error, info);
    } catch (_) {}
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    return <div className="rc1-error-state" role="alert">
      <div className="rc1-error-card">
        <span>Inteliora® Platform Guard</span>
        <h2>Modulo temporaneamente non disponibile</h2>
        <p>Il sistema ha isolato l'errore per evitare pagina bianca. Ricarica la schermata oppure torna alla home guidata.</p>
        <small>{String(this.state.error?.message || 'Errore non classificato')}</small>
        <div>
          <Button variant="primary" onClick={() => window.location.reload()}>Ricarica</Button>
          <Button onClick={() => { window.location.hash = '#home'; window.location.reload(); }}>Torna alla home</Button>
        </div>
      </div>
    </div>;
  }
}
