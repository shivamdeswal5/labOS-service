import type { PanelParameter } from '../panel-parameter.entity';
import { TestPanel } from '../test-panel.entity';

export const PANEL_REPOSITORY_TOKEN = Symbol('IPanelRepository');

type ParameterFields = Pick<PanelParameter, 'name' | 'inputType' | 'sortOrder'> &
  Partial<Pick<PanelParameter, 'nameLocal' | 'unit' | 'options' | 'method' | 'normalRange'>>;

/** `id` is set for an existing section or parameter; without it a new one is added. */
export interface PanelSectionUpdate {
  id?: string;
  name: string;
  sortOrder: number;
  parameters: (ParameterFields & { id?: string })[];
}

/** Only the given fields change. `sections`, when given, is the full new structure. */
export type PanelStructureUpdate = Partial<
  Pick<TestPanel, 'name' | 'category' | 'code' | 'specimens' | 'tatMinutes' | 'price' | 'cost' | 'isOffered' | 'needsFasting' | 'sortOrder'>
> & { sections?: PanelSectionUpdate[] };

export interface PanelFigures {
  panelId: string;
  cost: number | null;
  doneCount: number;
}

export interface IPanelRepository {
  findById(id: string, labId: string): Promise<TestPanel | null>;
  findByLabId(labId: string, category?: string): Promise<TestPanel[]>;
  /** What each test costs the lab, and how many samples had it since `since`. */
  findFigures(labId: string, since: Date): Promise<PanelFigures[]>;
  saveWithStructure(panelData: Partial<TestPanel>, sectionsData: any[]): Promise<TestPanel>;
  updateWithStructure(id: string, labId: string, update: PanelStructureUpdate): Promise<TestPanel | null>;
  delete(id: string, labId: string): Promise<boolean>;
}
