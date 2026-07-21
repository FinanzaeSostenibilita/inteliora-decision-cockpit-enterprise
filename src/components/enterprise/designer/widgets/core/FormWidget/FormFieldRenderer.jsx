import React, { memo } from "react";
import { resolveEnterpriseFieldComponent } from "./formRegistry";
import { evaluateFieldVisibility } from "./formValidation";

const FormFieldRenderer = memo(
  ({
    field,
    values,
    errors,
    touched,
    registry,
    disabled,
    onChange,
    onBlur,
  }) => {
    const visible = evaluateFieldVisibility(field, values);
    if (!visible) return null;

    const FieldComponent = resolveEnterpriseFieldComponent(registry, field.type);
    const error = errors[field.id];
    const isTouched = touched[field.id];
    const showError = Boolean(error && isTouched);
    const errorId = `${field.id}-error`;
    const helpId = `${field.id}-help`;

    if (field.type === "hidden") {
      return (
        <FieldComponent
          field={field}
          value={values[field.id]}
          onChange={onChange}
          onBlur={onBlur}
          disabled={disabled}
          aria={{ invalid: false, describedBy: undefined }}
        />
      );
    }

    return (
      <div
        className={[
          "int-form-field",
          field.fullWidth ? "is-full" : "",
          showError ? "has-error" : "",
          field.readOnly ? "is-readonly" : "",
        ]
          .filter(Boolean)
          .join(" ")}
        data-field-id={field.id}
        data-field-type={field.type}
      >
        <label htmlFor={field.id} className="int-form-label">
          <span>{field.label}</span>
          {field.required && <strong aria-label="obbligatorio">*</strong>}
        </label>

        {field.description && (
          <p id={helpId} className="int-form-help">
            {field.description}
          </p>
        )}

        <FieldComponent
          field={field}
          value={values[field.id]}
          values={values}
          onChange={onChange}
          onBlur={onBlur}
          disabled={disabled || field.disabled}
          aria={{
            invalid: showError,
            describedBy: [field.description ? helpId : null, showError ? errorId : null]
              .filter(Boolean)
              .join(" "),
          }}
        />

        {showError && (
          <p id={errorId} className="int-form-error" role="alert">
            {error}
          </p>
        )}
      </div>
    );
  }
);

FormFieldRenderer.displayName = "FormFieldRenderer";

export default FormFieldRenderer;