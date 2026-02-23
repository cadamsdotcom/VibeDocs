export type VariableDef =
  | { type: 'string'; prompt?: string }
  | { type: 'array'; properties: Record<string, VariableDef>; prompt?: string };

export const DEFAULT_VARIABLE_DEFINITIONS: Record<string, VariableDef> = {
  companyName: { type: 'string' },
  clientName: { type: 'string' },
  date: { type: 'string' },
  projectTitle: { type: 'string' },
  items: {
    type: 'array',
    properties: {
      name: { type: 'string' },
      description: { type: 'string' },
      quantity: { type: 'string' },
      price: { type: 'string' },
    },
  },
};
