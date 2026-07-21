const isEmpty = (value) =>
  value === undefined ||
  value === null ||
  value === "" ||
  (Array.isArray(value) && value.length === 0);

export const evaluateFieldVisibility = (field, values) => {
  if (typeof field.visibleWhen === "function") {
    return Boolean(field.visibleWhen(values, field));
  }

  if (!field.visibleWhen || typeof field.visibleWhen !== "object") {
    return true;
  }

  const { field: sourceField, equals, notEquals, includes } = field.visibleWhen;
  const sourceValue = values[sourceField];

  if (Object.prototype.hasOwnProperty.call(field.visibleWhen, "equals")) {
    return sourceValue === equals;
  }

  if (Object.prototype.hasOwnProperty.call(field.visibleWhen, "notEquals")) {
    return sourceValue !== notEquals;
  }

  if (Object.prototype.hasOwnProperty.call(field.visibleWhen, "includes")) {
    return Array.isArray(sourceValue) && sourceValue.includes(includes);
  }

  return true;
};

export const evaluateComputedFields = (fields, values) => {
  const nextValues = { ...values };

  fields.forEach((field) => {
    if (field.type === "computed" && typeof field.compute === "function") {
      nextValues[field.id] = field.compute(nextValues, field);
    }
  });

  return nextValues;
};

export const validateEnterpriseField = async ({ field, value, values, visible }) => {
  if (!visible) return null;

  if (field.required && isEmpty(value)) {
    return field.requiredMessage || "Campo obbligatorio.";
  }

  if (isEmpty(value)) return null;

  if (field.min !== undefined && Number(value) < Number(field.min)) {
    return field.minMessage || `Il valore minimo consentito è ${field.min}.`;
  }

  if (field.max !== undefined && Number(value) > Number(field.max)) {
    return field.maxMessage || `Il valore massimo consentito è ${field.max}.`;
  }

  if (field.minLength !== undefined && String(value).length < field.minLength) {
    return field.minLengthMessage || `Inserire almeno ${field.minLength} caratteri.`;
  }

  if (field.maxLength !== undefined && String(value).length > field.maxLength) {
    return field.maxLengthMessage || `Inserire massimo ${field.maxLength} caratteri.`;
  }

  if (field.pattern && !new RegExp(field.pattern).test(String(value))) {
    return field.patternMessage || "Formato non valido.";
  }

  if (Array.isArray(field.validators)) {
    for (const validator of field.validators) {
      const result = await validator(value, values, field);
      if (result !== true && result) return String(result);
    }
  }

  if (typeof field.validate === "function") {
    const result = await field.validate(value, values, field);
    if (result !== true && result) return String(result);
  }

  return null;
};

export const validateEnterpriseForm = async ({ fields, values }) => {
  const errors = {};

  for (const field of fields) {
    const visible = evaluateFieldVisibility(field, values);
    const error = await validateEnterpriseField({
      field,
      value: values[field.id],
      values,
      visible,
    });

    if (error) errors[field.id] = error;
  }

  for (const field of fields) {
    if (typeof field.crossValidate === "function") {
      const result = await field.crossValidate(values, field);
      if (result !== true && result) {
        errors[field.id] = String(result);
      }
    }
  }

  return errors;
};