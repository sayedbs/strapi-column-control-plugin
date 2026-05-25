import * as React from 'react';
import { Field, NumberInput, Typography } from '@strapi/design-system';
import { useField } from '@strapi/strapi/admin';
import { useIntl } from 'react-intl';

import {
  adminLabelFieldPath,
  columnIndexFromFieldPath,
  formatColumnAdminLabel,
} from '../utils/column-admin-label';

type ColumnColMdInputProps = {
  attribute: { min?: number; max?: number };
  disabled?: boolean;
  intlLabel: { id?: string; defaultMessage?: string };
  name: string;
  onChange: (event: { target: { name: string; value: number | null; type: string } }) => void;
  value?: number | null;
  required?: boolean;
  description?: { id?: string; defaultMessage?: string };
};

const ColumnColMdInput = ({
  attribute,
  disabled,
  intlLabel,
  name,
  onChange,
  value,
  required,
  description,
}: ColumnColMdInputProps) => {
  const { formatMessage } = useIntl();
  const field = useField(name);
  const adminLabelName = adminLabelFieldPath(name);
  const adminLabelField = useField(adminLabelName);

  const colMd = value ?? field.value ?? 6;
  const min = attribute.min ?? 1;
  const max = attribute.max ?? 12;

  const syncAdminLabel = React.useCallback(
    (nextColMd: number | null | undefined) => {
      const label = formatColumnAdminLabel(columnIndexFromFieldPath(name), nextColMd);
      adminLabelField.onChange(label);
    },
    [adminLabelField, adminLabelName, name]
  );

  React.useEffect(() => {
    syncAdminLabel(colMd);
  }, [colMd, syncAdminLabel]);

  const handleValueChange = (next: number | undefined) => {
    const parsed =
      next === undefined || Number.isNaN(next)
        ? null
        : Math.min(max, Math.max(min, next));

    onChange({
      target: {
        name,
        value: parsed,
        type: 'integer',
      },
    });
    syncAdminLabel(parsed);
  };

  const label = intlLabel?.id
    ? formatMessage(intlLabel)
    : intlLabel?.defaultMessage ?? 'Column width (md)';

  const hint = description?.id
    ? formatMessage(description)
    : description?.defaultMessage;

  return (
    <Field.Root name={name} required={required}>
      <Field.Label>{label}</Field.Label>
      <NumberInput
        disabled={disabled}
        value={colMd ?? ''}
        onValueChange={handleValueChange}
        min={min}
        max={max}
      />
      {hint ? (
        <Typography variant="pi" textColor="neutral600">
          {hint}
        </Typography>
      ) : null}
    </Field.Root>
  );
};

export default ColumnColMdInput;
export { ColumnColMdInput };
