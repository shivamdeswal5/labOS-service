import type { PanelParameter } from 'src/modules/panels/domain/panel/panel-parameter.entity';
import type { TestPanel } from 'src/modules/panels/domain/panel/test-panel.entity';

/** A test panel as it is printed on a report. */
export interface PrintedPanel extends Pick<TestPanel, 'id' | 'name' | 'category' | 'specimenType'> {
  sections: {
    id: string;
    name: string;
    sortOrder: number;
    parameters: PrintedParameter[];
  }[];
}

export type PrintedParameter = Pick<
  PanelParameter,
  'id' | 'name' | 'nameLocal' | 'unit' | 'inputType' | 'options' | 'method' | 'normalRange' | 'sortOrder'
>;

const bySortOrder = (a: { sortOrder: number }, b: { sortOrder: number }) => a.sortOrder - b.sortOrder;

/** Copies the fields that appear on a report, so later edits to the panel cannot change it. */
export function toPrintedPanel(panel: TestPanel): PrintedPanel {
  return {
    id: panel.id,
    name: panel.name,
    category: panel.category,
    specimenType: panel.specimenType,
    sections: [...(panel.sections ?? [])].sort(bySortOrder).map((section) => ({
      id: section.id,
      name: section.name,
      sortOrder: section.sortOrder,
      parameters: [...(section.parameters ?? [])].sort(bySortOrder).map((parameter) => ({
        id: parameter.id,
        name: parameter.name,
        nameLocal: parameter.nameLocal,
        unit: parameter.unit,
        inputType: parameter.inputType,
        options: parameter.options,
        method: parameter.method,
        normalRange: parameter.normalRange,
        sortOrder: parameter.sortOrder,
      })),
    })),
  };
}
