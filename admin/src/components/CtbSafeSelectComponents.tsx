import { useMemo } from 'react';
import { Alert, Field, MultiSelectNested, Typography } from '@strapi/design-system';
import { useIntl } from 'react-intl';
import { useSelector } from 'react-redux';

import { PLUGIN_ID } from '../pluginId';
import { findAttribute } from '../utils/findAttribute';

type CtbComponent = {
  uid: string;
  category?: string;
  info?: { displayName?: string };
  plugin?: string;
};

type SchemaLike = {
  attributes?: Array<{ name: string; type?: string; components?: string[] }>;
};

type CtbDataManagerSlice = {
  current?: {
    components?: Record<string, CtbComponent & SchemaLike>;
    contentTypes?: Record<string, SchemaLike & { info?: { displayName?: string } }>;
  };
};

const PLUGIN_UID_PREFIX = `plugin::${PLUGIN_ID}`;

function groupComponentsByCategory(
  all: Record<string, CtbComponent> | undefined
): Record<string, Array<{ uid: string; info: { displayName: string } }>> {
  const grouped: Record<string, Array<{ uid: string; info: { displayName: string } }>> = {};
  for (const comp of Object.values(all ?? {})) {
    if (!comp?.uid || comp.uid.startsWith(PLUGIN_UID_PREFIX)) {
      continue;
    }
    const category = comp.category ?? 'default';
    if (!grouped[category]) {
      grouped[category] = [];
    }
    grouped[category].push({
      uid: comp.uid,
      info: {
        displayName: comp.info?.displayName ?? comp.uid,
      },
    });
  }
  return grouped;
}

type SelectComponentsProps = {
  dynamicZoneTarget: string;
  intlLabel: { id: string; defaultMessage: string };
  name: string;
  onChange: (event: {
    target: { name: string; value: string[]; type: string };
  }) => void;
  value?: string[];
  targetUid: string;
  forTarget?: 'contentType' | 'component' | null;
};

const selectDataManager = (state: {
  'content-type-builder_dataManagerProvider'?: CtbDataManagerSlice;
}) => state['content-type-builder_dataManagerProvider']?.current;

function resolveTargetSchema(
  forTarget: SelectComponentsProps['forTarget'],
  targetUid: string,
  components: Record<string, SchemaLike> | undefined,
  contentTypes: Record<string, SchemaLike> | undefined
): SchemaLike | undefined {
  if (!targetUid) {
    return undefined;
  }
  if (forTarget === 'component') {
    return components?.[targetUid] ?? contentTypes?.[targetUid];
  }
  return contentTypes?.[targetUid] ?? components?.[targetUid];
}

/**
 * CTB SelectComponents assumes targetUid is always a content-type. When editing
 * a component dynamic zone (e.g. nested blocks), forTarget is "component" and the
 * stock control crashes. This drop-in resolves the schema from either map.
 */
export function CtbSafeSelectComponents({
  dynamicZoneTarget,
  intlLabel,
  name,
  onChange,
  value,
  targetUid,
  forTarget = 'contentType',
}: SelectComponentsProps) {
  const { formatMessage } = useIntl();
  const dm = useSelector(selectDataManager);
  const components = dm?.components ?? {};
  const contentTypes = dm?.contentTypes ?? {};
  const componentsGroupedByCategory = useMemo(
    () => groupComponentsByCategory(components),
    [components]
  );

  if (targetUid.startsWith(PLUGIN_UID_PREFIX) && dynamicZoneTarget === 'blocks') {
    return (
      <Alert
        closeLabel={formatMessage({ id: 'close', defaultMessage: 'Close' })}
        title="Column blocks are read-only here"
        variant="warning"
      >
        <Typography>
          Add or remove block types on the Article or Page dynamic zone (include Column control and
          your atoms), then click Save in the Content-Type Builder header and wait for Strapi to
          restart.
        </Typography>
      </Alert>
    );
  }

  const targetSchema = resolveTargetSchema(
    forTarget,
    targetUid,
    components,
    contentTypes
  );

  const dzSchema = findAttribute(targetSchema?.attributes, dynamicZoneTarget);
  if (!dzSchema) {
    return null;
  }

  const alreadyUsedComponents =
    'components' in dzSchema && Array.isArray(dzSchema.components)
      ? dzSchema.components
      : [];

  const filteredComponentsGroupedByCategory = Object.keys(
    componentsGroupedByCategory
  ).reduce<typeof componentsGroupedByCategory>((acc, current) => {
    const filteredComponents = componentsGroupedByCategory[current].filter(
      ({ uid }) => !alreadyUsedComponents.includes(uid)
    );
    if (filteredComponents.length > 0) {
      acc[current] = filteredComponents;
    }
    return acc;
  }, {});

  const options = Object.entries(filteredComponentsGroupedByCategory).map(
    ([categoryName, categoryComponents]) => ({
      label: categoryName,
      children: categoryComponents.map(({ uid, info: { displayName } }) => ({
        label: displayName,
        value: uid,
      })),
    })
  );

  const displayedValue = formatMessage(
    {
      id: 'content-type-builder.components.SelectComponents.displayed-value',
      defaultMessage:
        '{number, plural, =0 {# components} one {# component} other {# components}} selected',
    },
    { number: value?.length ?? 0 }
  );

  return (
    <Field.Root name={name}>
      <Field.Label>{formatMessage(intlLabel)}</Field.Label>
      <MultiSelectNested
        id="select1"
        customizeContent={() => displayedValue}
        onChange={(values: string[]) => {
          onChange({
            target: {
              name,
              value: values,
              type: 'select-components',
            },
          });
        }}
        options={options}
        value={value || []}
      />
    </Field.Root>
  );
}
