type NamedAttribute = { name: string };

export function findAttribute(
  attributes: NamedAttribute[] | undefined,
  attributeToFind: string
) {
  return attributes?.find(({ name }) => name === attributeToFind);
}
