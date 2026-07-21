// KPIWidgetErrorBoundary.jsx

import React from "react";
import styles from "./KPIWidget.module.css";

export class KPIWidgetErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
    };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      error,
    };
  }

  componentDidCatch(error, info) {
    if (typeof this.props.onError === "function") {
      this.props.onError({
        widgetId: this.props.widgetId,
        error,
        info,
        timestamp: new Date().toISOString(),
      });
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <section className={[styles.widget, styles.error].join(" ")}>
          <h3 className={styles.title}>KPI non disponibile</h3>
          <p className={styles.subtitle}>
            Il componente ha intercettato un errore controllato.
          </p>
        </section>
      );
    }

    return this.props.children;
  }
}