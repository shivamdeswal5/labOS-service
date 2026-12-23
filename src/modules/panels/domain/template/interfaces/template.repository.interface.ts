import { PanelTemplate } from '../panel-template.entity';
import { TestPanel } from '../../panel/test-panel.entity';

export const TEMPLATE_REPOSITORY_TOKEN = Symbol('ITemplateRepository');

export interface ITemplateRepository {
  findAll(category?: string): Promise<PanelTemplate[]>;
  findByIds(ids: string[]): Promise<PanelTemplate[]>;
  /** Copies templates into the lab's catalogue. A panel the lab already has under that name is left as it is. */
  seedTemplatesForLab(labId: string, templateIds: string[], prices: Map<string, number>): Promise<TestPanel[]>;
}
