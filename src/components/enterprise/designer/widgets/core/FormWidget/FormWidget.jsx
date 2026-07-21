import React, { useMemo, useState } from "react";
import "./FormWidget.css";
import FormFieldRenderer from "./FormFieldRenderer";
import { createEnterpriseFieldRegistry } from "./formRegistry";
import { useFormWidgetState } from "./useFormWidgetState";
import {
  createFormWidgetIntegrationBridge,
  normalizeFormSubmitPayload,
} from "./formWidgetIntegrations";

const flattenFields = (schema = {}) => {
  if (Array.isArray(schema.fields)) return schema.fields;

  const fields = [];

  schema.sections?.forEach((section) => {
    section.fields?.forEach((field) => fields.push({ ...field, sectionId: section.id }));
  });

  schema.tabs?.forEach((tab) => {
    tab.sections?.forEach((section) => {
      section.fields?.forEach((field) =>
        fields.push({ ...field, tabId: tab.id, sectionId: section.id })
      );
    });

    tab.fields?.forEach((field) => fields.push({ ...field, tabId: tab.id }));
  });

  schema.steps?.forEach((step) => {
    step.sections?.forEach((section) => {
      section.fields?.forEach((field) =>
        fields.push({ ...field, stepId: step.id, sectionId: section.id })
      );
    });

    step.fields?.forEach((field) => fields.push({ ...field, stepId: step.id }));
  });

  return fields;
};

const getFieldsForView = ({ fields, mode, activeTab, activeStep }) => {
  if (mode === "tabs") return fields.filter((field) => field.tabId === activeTab);
  if (mode === "wizard") return fields.filter((field) => field.stepId === activeStep);
  return fields;
};

const groupBySection = (fields) =>
  fields.reduce((acc, field) => {
    const key = field.sectionId || "__default";
    acc[key] = acc[key] || [];
    acc[key].push(field);
    return acc;
  }, {});

const FormWidget = ({
  widgetId,
  formId,
  title,
  description,
  schema,
  initialValues,
  disabled = false,
  mode = "standard",
  autoSave = false,
  autoSaveDelay,
  submitLabel = "Invia",
  resetLabel = "Reset",
  draftLabel = "Salva bozza",
  apiEndpoint,
  webhookUrl,
  connectorId,
  metadata,
  fieldExtensions,
  runtimeEngine,
  persistenceEngine,
  integrationEngine,
  historyEngine,
  clipboardEngine,
  layoutEngine,
  onSubmit,
  onError,
  onSuccess,
}) => {
  const fields = useMemo(() => flattenFields(schema), [schema]);
  const registry = useMemo(
    () => createEnterpriseFieldRegistry(fieldExtensions),
    [fieldExtensions]
  );

  const tabs = schema?.tabs || [];
  const steps = schema?.steps || [];

  const [activeTab, setActiveTab] = useState(tabs[0]?.id);
  const [activeStep, setActiveStep] = useState(steps[0]?.id);

  const bridge = useMemo(
    () =>
      createFormWidgetIntegrationBridge({
        integrationEngine,
        runtimeEngine,
        clipboardEngine,
        layoutEngine,
      }),
    [integrationEngine, runtimeEngine, clipboardEngine, layoutEngine]
  );

  const state = useFormWidgetState({
    fields,
    initialValues,
    autoSave,
    autoSaveDelay,
    widgetId,
    persistenceEngine,
    historyEngine,
    onRuntimeEvent: bridge.emit,
  });

  const currentFields = getFieldsForView({
    fields: state.visibleFields,
    mode,
    activeTab,
    activeStep,
  });

  const fieldsBySection = groupBySection(currentFields);

  const submit = async (event) => {
    event.preventDefault();
    state.setSubmitting(true);

    try {
      const errors = await state.validate();

      if (Object.keys(errors).length > 0) {
        bridge.emit("form:validationFailed", { widgetId, formId, errors });
        onError?.(errors);
        return;
      }

      const payload = normalizeFormSubmitPayload({
        widgetId,
        formId,
        values: state.values,
        metadata,
      });

      bridge.emit("form:submitStarted", payload);

      let result = null;

      if (typeof onSubmit === "function") {
        result = await onSubmit(payload);
      }

      if (apiEndpoint) {
        result = await bridge.submitToApi(apiEndpoint, payload);
      }

      if (webhookUrl) {
        result = await bridge.submitToWebhook(webhookUrl, payload);
      }

      if (connectorId) {
        result = await bridge.submitToIntegrationConnector(connectorId, payload);
      }

      bridge.emit("form:submitCompleted", { widgetId, formId, result });
      onSuccess?.(result, payload);
    } catch (error) {
      bridge.emit("form:submitFailed", {
        widgetId,
        formId,
        message: error.message,
      });
      onError?.(error);
    } finally {
      state.setSubmitting(false);
    }
  };

  const goNextStep = async () => {
    const index = steps.findIndex((step) => step.id === activeStep);
    const next = steps[index + 1];

    if (next) {
      const errors = await state.validate();
      const currentStepFieldIds = fields
        .filter((field) => field.stepId === activeStep)
        .map((field) => field.id);

      const hasCurrentStepErrors = Object.keys(errors).some((fieldId) =>
        currentStepFieldIds.includes(fieldId)
      );

      if (!hasCurrentStepErrors) setActiveStep(next.id);
    }
  };

  const goPreviousStep = () => {
    const index = steps.findIndex((step) => step.id === activeStep);
    const previous = steps[index - 1];
    if (previous) setActiveStep(previous.id);
  };

  return (
    <form
      className="int-form-widget"
      data-widget-id={widgetId}
      data-form-id={formId}
      onSubmit={submit}
      noValidate
    >
      {(title || description) && (
        <header className="int-form-header">
          {title && <h3>{title}</h3>}
          {description && <p>{description}</p>}
        </header>
      )}

      {mode === "tabs" && tabs.length > 0 && (
        <nav className="int-form-tabs" aria-label="Sezioni modulo">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={tab.id === activeTab ? "is-active" : ""}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      )}

      {mode === "wizard" && steps.length > 0 && (
        <div className="int-form-steps" aria-label="Avanzamento modulo">
          {steps.map((step, index) => (
            <span
              key={step.id}
              className={step.id === activeStep ? "is-active" : ""}
            >
              {index + 1}. {step.label}
            </span>
          ))}
        </div>
      )}

      <div className="int-form-body">
        {Object.entries(fieldsBySection).map(([sectionId, sectionFields]) => {
          const section =
            schema?.sections?.find((item) => item.id === sectionId) ||
            schema?.tabs
              ?.flatMap((tab) => tab.sections || [])
              .find((item) => item.id === sectionId) ||
            schema?.steps
              ?.flatMap((step) => step.sections || [])
              .find((item) => item.id === sectionId);

          return (
            <section key={sectionId} className="int-form-section">
              {section && (
                <header className="int-form-section-header">
                  <h4>{section.label}</h4>
                  {section.description && <p>{section.description}</p>}
                </header>
              )}

              <div className="int-form-grid">
                {sectionFields.map((field) => (
                  <FormFieldRenderer
                    key={field.id}
                    field={field}
                    values={state.values}
                    errors={state.errors}
                    touched={state.touched}
                    registry={registry}
                    disabled={disabled || state.submitting}
                    onChange={state.setFieldValue}
                    onBlur={state.touchField}
                  />
                ))}
              </div>
            </section>
          );
        })}
      </div>

      <footer className="int-form-actions">
        <button type="button" onClick={state.undo} disabled={disabled}>
          Annulla
        </button>

        <button type="button" onClick={state.redo} disabled={disabled}>
          Ripristina
        </button>

        <button type="button" onClick={state.reset} disabled={disabled}>
          {resetLabel}
        </button>

        <button type="button" onClick={state.saveDraft} disabled={disabled}>
          {draftLabel}
        </button>

        <button
          type="button"
          onClick={() => bridge.copyValues(state.values)}
          disabled={disabled}
        >
          Copia dati
        </button>

        {mode === "wizard" && (
          <>
            <button type="button" onClick={goPreviousStep} disabled={disabled}>
              Indietro
            </button>
            <button type="button" onClick={goNextStep} disabled={disabled}>
              Avanti
            </button>
          </>
        )}

        <button type="submit" disabled={disabled || state.submitting}>
          {state.submitting ? "Invio in corso..." : submitLabel}
        </button>
      </footer>

      {autoSave && state.draftSavedAt && (
        <p className="int-form-draft-status">
          Bozza salvata: {new Date(state.draftSavedAt).toLocaleString()}
        </p>
      )}
    </form>
  );
};

export default FormWidget;