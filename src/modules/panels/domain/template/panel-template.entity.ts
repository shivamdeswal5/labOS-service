import { Entity, PrimaryGeneratedColumn, Column, BaseEntity } from 'typeorm';
import type { StructuredNormalRange } from '../panel/value-objects/normal-range.value-object';

export interface TemplateSection {
  name: string;
  sortOrder: number;
  parameters: Array<{
    name: string;
    nameLocal?: string;
    unit?: string;
    inputType: string;
    options?: string[];
    method?: string;
    normalRange?: StructuredNormalRange;
    sortOrder: number;
  }>;
}

@Entity('panel_templates')
export class PanelTemplate extends BaseEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'text', unique: true })
  name: string;

  @Column({ type: 'text' })
  category: string;

  @Column({ type: 'varchar', length: 30, nullable: true })
  code: string | null;

  /** What to collect, e.g. "2.0 mL EDTA whole blood (purple top)". Null when the lab has not set it: never guess one. */
  @Column({ type: 'text', name: 'specimen_type', nullable: true })
  specimenType: string | null;

  /** Turnaround time in minutes. */
  @Column({ type: 'integer', name: 'tat_minutes', nullable: true })
  tatMinutes: number | null;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0, name: 'default_price' })
  defaultPrice: number;

  @Column({ type: 'jsonb', name: 'template_data' })
  templateData: {
    sections: TemplateSection[];
  };
}
