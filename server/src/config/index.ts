export type ColumnControlPluginConfig = {
  /**
   * Component UIDs allowed inside each column’s `blocks` dynamic zone
   * (same items you use on the parent page/article zone, except column-control).
   */
  columnBlocks?: string[];
};

const defaultColumnBlocks = ['atoms.button', 'atoms.headline-text'];

export default {
  default: {
    columnBlocks: defaultColumnBlocks,
  } satisfies ColumnControlPluginConfig,
  validator(config: ColumnControlPluginConfig) {
    if (config.columnBlocks !== undefined && !Array.isArray(config.columnBlocks)) {
      throw new Error('columnBlocks must be an array of component UIDs');
    }
    if (
      config.columnBlocks?.some(
        (uid) => typeof uid !== 'string' || !uid.length
      )
    ) {
      throw new Error('columnBlocks entries must be non-empty strings');
    }
  },
};
