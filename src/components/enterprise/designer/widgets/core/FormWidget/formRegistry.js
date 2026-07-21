import React from "react";

export const ENTERPRISE_FORM_FIELD_TYPES = Object.freeze({
  TEXT: "text",
  NUMBER: "number",
  CURRENCY: "currency",
  PERCENTAGE: "percentage",
  DATE: "date",
  SELECT: "select",
  MULTI_SELECT: "multiSelect",
  CHECKBOX: "checkbox",
  RADIO: "radio",
  SWITCH: "switch",
  TEXTAREA: "textarea",
  FILE: "file",
  HIDDEN: "hidden",
  COMPUTED: "computed",
});

const normalizeOptions = (options = []) =>
  Array.isArray(options)
    ? options.map((option) =>
        typeof option === "object"
          ? option
          : { label: String(option), value: option }
      )
    : [];

const BaseInput = ({ field, value, onChange, onBlur, disabled, aria }) => (
  <input
    id={field.id}
    name={field.name || field.id}
    type={field.inputType || "text"}
    value={value ?? ""}
    placeholder={field.placeholder || ""}
    disabled={disabled}
    readOnly={field.readOnly}
    onChange={(event) => onChange(field.id, event.target.value)}
    onBlur={() => onBlur(field.id)}
    aria-invalid={aria.invalid}
    aria-describedby={aria.describedBy}
    className="int-form-input"
  />
);

const NumberInput = ({ field, value, onChange, onBlur, disabled, aria }) => (
  <input
    id={field.id}
    name={field.name || field.id}
    type="number"
    value={value ?? ""}
    min={field.min}
    max={field.max}
    step={field.step ?? "any"}
    placeholder={field.placeholder || ""}
    disabled={disabled}
    readOnly={field.readOnly}
    onChange={(event) => {
      const raw = event.target.value;
      onChange(field.id, raw === "" ? "" : Number(raw));
    }}
    onBlur={() => onBlur(field.id)}
    aria-invalid={aria.invalid}
    aria-describedby={aria.describedBy}
    className="int-form-input"
  />
);

const DateInput = ({ field, value, onChange, onBlur, disabled, aria }) => (
  <input
    id={field.id}
    name={field.name || field.id}
    type="date"
    value={value ?? ""}
    min={field.min}
    max={field.max}
    disabled={disabled}
    readOnly={field.readOnly}
    onChange={(event) => onChange(field.id, event.target.value)}
    onBlur={() => onBlur(field.id)}
    aria-invalid={aria.invalid}
    aria-describedby={aria.describedBy}
    className="int-form-input"
  />
);

const SelectInput = ({ field, value, onChange, onBlur, disabled, aria }) => (
  <select
    id={field.id}
    name={field.name || field.id}
    value={value ?? ""}
    disabled={disabled}
    onChange={(event) => onChange(field.id, event.target.value)}
    onBlur={() => onBlur(field.id)}
    aria-invalid={aria.invalid}
    aria-describedby={aria.describedBy}
    className="int-form-input"
  >
    {!field.required && <option value="">{field.emptyLabel || "Seleziona"}</option>}
    {normalizeOptions(field.options).map((option) => (
      <option key={String(option.value)} value={option.value}>
        {option.label}
      </option>
    ))}
  </select>
);

const MultiSelectInput = ({ field, value, onChange, onBlur, disabled, aria }) => {
  const current = Array.isArray(value) ? value : [];

  return (
    <select
      id={field.id}
      name={field.name || field.id}
      multiple
      value={current}
      disabled={disabled}
      onChange={(event) => {
        const values = Array.from(event.target.selectedOptions).map(
          (option) => option.value
        );
        onChange(field.id, values);
      }}
      onBlur={() => onBlur(field.id)}
      aria-invalid={aria.invalid}
      aria-describedby={aria.describedBy}
      className="int-form-input int-form-multiselect"
    >
      {normalizeOptions(field.options).map((option) => (
        <option key={String(option.value)} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );
};

const CheckboxInput = ({ field, value, onChange, onBlur, disabled, aria }) => (
  <input
    id={field.id}
    name={field.name || field.id}
    type="checkbox"
    checked={Boolean(value)}
    disabled={disabled}
    onChange={(event) => onChange(field.id, event.target.checked)}
    onBlur={() => onBlur(field.id)}
    aria-invalid={aria.invalid}
    aria-describedby={aria.describedBy}
    className="int-form-check"
  />
);

const RadioInput = ({ field, value, onChange, onBlur, disabled, aria }) => (
  <div
    className="int-form-radio-group"
    role="radiogroup"
    aria-invalid={aria.invalid}
    aria-describedby={aria.describedBy}
  >
    {normalizeOptions(field.options).map((option) => {
      const optionId = `${field.id}-${String(option.value)}`;

      return (
        <label key={optionId} htmlFor={optionId} className="int-form-option">
          <input
            id={optionId}
            name={field.name || field.id}
            type="radio"
            value={option.value}
            checked={value === option.value}
            disabled={disabled}
            onChange={() => onChange(field.id, option.value)}
            onBlur={() => onBlur(field.id)}
          />
          <span>{option.label}</span>
        </label>
      );
    })}
  </div>
);

const SwitchInput = ({ field, value, onChange, onBlur, disabled, aria }) => (
  <button
    id={field.id}
    type="button"
    role="switch"
    aria-checked={Boolean(value)}
    aria-invalid={aria.invalid}
    aria-describedby={aria.describedBy}
    disabled={disabled}
    className={`int-form-switch ${value ? "is-on" : ""}`}
    onClick={() => onChange(field.id, !Boolean(value))}
    onBlur={() => onBlur(field.id)}
  >
    <span />
  </button>
);

const TextareaInput = ({ field, value, onChange, onBlur, disabled, aria }) => (
  <textarea
    id={field.id}
    name={field.name || field.id}
    value={value ?? ""}
    rows={field.rows || 4}
    maxLength={field.maxLength}
    placeholder={field.placeholder || ""}
    disabled={disabled}
    readOnly={field.readOnly}
    onChange={(event) => onChange(field.id, event.target.value)}
    onBlur={() => onBlur(field.id)}
    aria-invalid={aria.invalid}
    aria-describedby={aria.describedBy}
    className="int-form-input int-form-textarea"
  />
);

const FileInput = ({ field, onChange, onBlur, disabled, aria }) => (
  <input
    id={field.id}
    name={field.name || field.id}
    type="file"
    accept={field.accept}
    multiple={Boolean(field.multiple)}
    disabled={disabled}
    onChange={(event) => {
      const files = Array.from(event.target.files || []);
      onChange(field.id, field.multiple ? files : files[0] || null);
    }}
    onBlur={() => onBlur(field.id)}
    aria-invalid={aria.invalid}
    aria-describedby={aria.describedBy}
    className="int-form-input"
  />
);

const HiddenInput = ({ field, value }) => (
  <input id={field.id} name={field.name || field.id} type="hidden" value={value ?? ""} />
);

const ComputedInput = ({ field, value }) => (
  <output id={field.id} className="int-form-computed">
    {field.formatter ? field.formatter(value) : value ?? ""}
  </output>
);

export const createEnterpriseFieldRegistry = (extensions = {}) =>
  new Map([
    [ENTERPRISE_FORM_FIELD_TYPES.TEXT, BaseInput],
    [ENTERPRISE_FORM_FIELD_TYPES.NUMBER, NumberInput],
    [ENTERPRISE_FORM_FIELD_TYPES.CURRENCY, NumberInput],
    [ENTERPRISE_FORM_FIELD_TYPES.PERCENTAGE, NumberInput],
    [ENTERPRISE_FORM_FIELD_TYPES.DATE, DateInput],
    [ENTERPRISE_FORM_FIELD_TYPES.SELECT, SelectInput],
    [ENTERPRISE_FORM_FIELD_TYPES.MULTI_SELECT, MultiSelectInput],
    [ENTERPRISE_FORM_FIELD_TYPES.CHECKBOX, CheckboxInput],
    [ENTERPRISE_FORM_FIELD_TYPES.RADIO, RadioInput],
    [ENTERPRISE_FORM_FIELD_TYPES.SWITCH, SwitchInput],
    [ENTERPRISE_FORM_FIELD_TYPES.TEXTAREA, TextareaInput],
    [ENTERPRISE_FORM_FIELD_TYPES.FILE, FileInput],
    [ENTERPRISE_FORM_FIELD_TYPES.HIDDEN, HiddenInput],
    [ENTERPRISE_FORM_FIELD_TYPES.COMPUTED, ComputedInput],
    ...Object.entries(extensions),
  ]);

export const resolveEnterpriseFieldComponent = (registry, fieldType) =>
  registry.get(fieldType) || registry.get(ENTERPRISE_FORM_FIELD_TYPES.TEXT);