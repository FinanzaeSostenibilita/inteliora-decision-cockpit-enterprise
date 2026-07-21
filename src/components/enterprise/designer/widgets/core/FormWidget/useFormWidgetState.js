import { useCallback, useMemo, useRef, useState } from "react";
import {
  evaluateComputedFields,
  validateEnterpriseForm,
  validateEnterpriseField,
  evaluateFieldVisibility,
} from "./formValidation";

const buildInitialValues = (fields, initialValues = {}) => {
  const values = {};

  fields.forEach((field) => {
    if (Object.prototype.hasOwnProperty.call(initialValues, field.id)) {
      values[field.id] = initialValues[field.id];
    } else if (Object.prototype.hasOwnProperty.call(field, "defaultValue")) {
      values[field.id] = field.defaultValue;
    } else if (field.type === "checkbox" || field.type === "switch") {
      values[field.id] = false;
    } else if (field.type === "multiSelect") {
      values[field.id] = [];
    } else {
      values[field.id] = "";
    }
  });

  return evaluateComputedFields(fields, values);
};

export const useFormWidgetState = ({
  fields,
  initialValues,
  onRuntimeEvent,
  historyEngine,
  persistenceEngine,
  widgetId,
  autoSave,
  autoSaveDelay = 700,
}) => {
  const [values, setValues] = useState(() => buildInitialValues(fields, initialValues));
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [dirty, setDirty] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [draftSavedAt, setDraftSavedAt] = useState(null);

  const undoStack = useRef([]);
  const redoStack = useRef([]);
  const autoSaveTimer = useRef(null);

  const visibleFields = useMemo(
    () => fields.filter((field) => evaluateFieldVisibility(field, values)),
    [fields, values]
  );

  const persistDraft = useCallback(
    async (nextValues) => {
      if (!persistenceEngine?.saveWidgetState || !widgetId) return;

      await persistenceEngine.saveWidgetState(widgetId, {
        values: nextValues,
        updatedAt: new Date().toISOString(),
        type: "formDraft",
      });

      setDraftSavedAt(new Date().toISOString());
      onRuntimeEvent?.("form:draftSaved", { widgetId, values: nextValues });
    },
    [persistenceEngine, widgetId, onRuntimeEvent]
  );

  const scheduleAutoSave = useCallback(
    (nextValues) => {
      if (!autoSave) return;

      window.clearTimeout(autoSaveTimer.current);
      autoSaveTimer.current = window.setTimeout(() => {
        persistDraft(nextValues);
      }, autoSaveDelay);
    },
    [autoSave, autoSaveDelay, persistDraft]
  );

  const setFieldValue = useCallback(
    async (fieldId, value) => {
      setValues((previous) => {
        undoStack.current.push(previous);
        redoStack.current = [];

        const rawNext = { ...previous, [fieldId]: value };
        const next = evaluateComputedFields(fields, rawNext);

        historyEngine?.record?.({
          type: "FORM_FIELD_CHANGE",
          widgetId,
          fieldId,
          previousValue: previous[fieldId],
          nextValue: value,
          timestamp: Date.now(),
        });

        onRuntimeEvent?.("form:fieldChanged", { widgetId, fieldId, value, values: next });

        scheduleAutoSave(next);
        return next;
      });

      setDirty(true);

      const field = fields.find((item) => item.id === fieldId);
      if (field) {
        const currentValues = { ...values, [fieldId]: value };
        const error = await validateEnterpriseField({
          field,
          value,
          values: currentValues,
          visible: evaluateFieldVisibility(field, currentValues),
        });

        setErrors((previous) => {
          const next = { ...previous };
          if (error) next[fieldId] = error;
          else delete next[fieldId];
          return next;
        });
      }
    },
    [fields, values, historyEngine, widgetId, onRuntimeEvent, scheduleAutoSave]
  );

  const touchField = useCallback((fieldId) => {
    setTouched((previous) => ({ ...previous, [fieldId]: true }));
  }, []);

  const validate = useCallback(async () => {
    const nextErrors = await validateEnterpriseForm({ fields, values });
    setErrors(nextErrors);
    return nextErrors;
  }, [fields, values]);

  const reset = useCallback(() => {
    const next = buildInitialValues(fields, initialValues);
    undoStack.current.push(values);
    redoStack.current = [];
    setValues(next);
    setErrors({});
    setTouched({});
    setDirty(false);
    onRuntimeEvent?.("form:reset", { widgetId });
  }, [fields, initialValues, values, onRuntimeEvent, widgetId]);

  const undo = useCallback(() => {
    const previous = undoStack.current.pop();
    if (!previous) return;

    redoStack.current.push(values);
    setValues(previous);
    setDirty(true);
    onRuntimeEvent?.("form:undo", { widgetId, values: previous });
  }, [values, onRuntimeEvent, widgetId]);

  const redo = useCallback(() => {
    const next = redoStack.current.pop();
    if (!next) return;

    undoStack.current.push(values);
    setValues(next);
    setDirty(true);
    onRuntimeEvent?.("form:redo", { widgetId, values: next });
  }, [values, onRuntimeEvent, widgetId]);

  const saveDraft = useCallback(async () => {
    await persistDraft(values);
  }, [persistDraft, values]);

  return {
    values,
    errors,
    touched,
    dirty,
    submitting,
    setSubmitting,
    draftSavedAt,
    visibleFields,
    setFieldValue,
    touchField,
    validate,
    reset,
    undo,
    redo,
    saveDraft,
  };
};