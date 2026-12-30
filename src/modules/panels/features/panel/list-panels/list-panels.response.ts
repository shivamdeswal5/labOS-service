import type { TestPanel } from 'src/modules/panels/domain/panel/test-panel.entity';

export type PanelListItem = Omit<TestPanel, 'cost'> & {
  /** Null when it is not set, or when the reader may not see it. */
  cost: number | null;
  doneThisMonth: number;
};
