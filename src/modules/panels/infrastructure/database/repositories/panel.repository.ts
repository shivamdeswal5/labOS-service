import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { randomUUID } from 'crypto';
import { DataSource, EntityManager, In, Repository } from 'typeorm';
import { TestPanel } from 'src/modules/panels/domain/panel/test-panel.entity';
import { PanelSection } from 'src/modules/panels/domain/panel/panel-section.entity';
import { PanelParameter } from 'src/modules/panels/domain/panel/panel-parameter.entity';
import {
  IPanelRepository,
  type PanelFigures,
  type PanelSectionUpdate,
  type PanelStructureUpdate,
} from 'src/modules/panels/domain/panel/interfaces/panel.repository.interface';
import { PanelParameterInUseException } from 'src/modules/panels/domain/panel/exceptions/panel-parameter-in-use.exception';
import { ReportPanel } from 'src/modules/reports/domain/report/report-panel.entity';
import { Report } from 'src/modules/reports/domain/report/report.entity';
import { ReportValue } from 'src/modules/reports/domain/report/report-value.entity';

@Injectable()
export class PanelRepository implements IPanelRepository {
  constructor(
    @InjectRepository(TestPanel)
    private readonly panelRepo: Repository<TestPanel>,
    private readonly dataSource: DataSource,
  ) { }

  async findById(id: string, labId: string): Promise<TestPanel | null> {
    return this.panelRepo.findOne({
      where: { id, labId },
      relations: {
        sections: {
          parameters: true,
        },
      },
      order: {
        sections: {
          sortOrder: 'ASC',
          parameters: {
            sortOrder: 'ASC',
          },
        },
      },
    });
  }

  async findByLabId(labId: string, category?: string): Promise<TestPanel[]> {
    const query = this.panelRepo
      .createQueryBuilder('panel')
      .leftJoinAndSelect('panel.sections', 'section')
      .leftJoinAndSelect('section.parameters', 'parameter')
      .where('panel.lab_id = :labId', { labId });

    if (category) {
      query.andWhere('panel.category = :category', { category });
    }

    query
      .orderBy('panel.sort_order', 'ASC')
      .addOrderBy('panel.created_at', 'DESC')
      .addOrderBy('section.sort_order', 'ASC')
      .addOrderBy('parameter.sort_order', 'ASC');

    return query.getMany();
  }

  async findFigures(labId: string, since: Date): Promise<PanelFigures[]> {
    const rows = await this.panelRepo
      .createQueryBuilder('panel')
      .leftJoin(ReportPanel, 'done', 'done.panel_id = panel.id')
      .leftJoin(Report, 'report', 'report.id = done.report_id AND report.created_at >= :since', { since })
      .select('panel.id', 'panelId')
      .addSelect('panel.cost', 'cost')
      .addSelect('COUNT(report.id)', 'doneCount')
      .where('panel.lab_id = :labId', { labId })
      .groupBy('panel.id')
      .getRawMany<{ panelId: string; cost: string | null; doneCount: string }>();
    return rows.map(({ panelId, cost, doneCount }) => ({ panelId, cost: cost === null ? null : Number(cost), doneCount: Number(doneCount) }));
  }

  async saveWithStructure(
    panelData: Partial<TestPanel>,
    sectionsData: any[],
  ): Promise<TestPanel> {
    return this.dataSource.transaction(async (manager) => {
      const panel = manager.create(TestPanel, panelData);
      const savedPanel = await manager.save(panel);

      if (sectionsData && sectionsData.length > 0) {
        for (const secData of sectionsData) {
          const section = manager.create(PanelSection, {
            panelId: savedPanel.id,
            name: secData.name,
            sortOrder: secData.sortOrder ?? 0,
          });
          const savedSection = await manager.save(section);

          if (secData.parameters && secData.parameters.length > 0) {
            for (const paramData of secData.parameters) {
              const parameter = manager.create(PanelParameter, {
                sectionId: savedSection.id,
                name: paramData.name,
                nameLocal: paramData.nameLocal ?? null,
                unit: paramData.unit ?? null,
                inputType: paramData.inputType,
                options: paramData.options ?? null,
                method: paramData.method ?? null,
                normalRange: paramData.normalRange ?? null,
                sortOrder: paramData.sortOrder ?? 0,
              });
              await manager.save(parameter);
            }
          }
        }
      }

      return manager.findOneOrFail(TestPanel, {
        where: { id: savedPanel.id },
        relations: {
          sections: {
            parameters: true,
          },
        },
      });
    });
  }

  /**
   * Updates the panel in place. Sections and parameters keep their ids, because report results point at them:
   * recreating them would fail (or lose the link) as soon as one report uses the panel.
   */
  async updateWithStructure(id: string, labId: string, update: PanelStructureUpdate): Promise<TestPanel | null> {
    return this.dataSource.transaction(async (manager) => {
      const panel = await manager.findOne(TestPanel, {
        where: { id, labId },
        relations: { sections: { parameters: true } },
      });
      if (!panel) {
        return null;
      }

      const { sections, ...fields } = update;
      const changedFields = Object.fromEntries(Object.entries(fields).filter(([, value]) => value !== undefined));
      await manager.update(TestPanel, { id }, { ...changedFields, updatedAt: new Date() });

      if (sections) {
        await this.replaceSections(manager, panel, sections);
      }

      return manager.findOneOrFail(TestPanel, {
        where: { id },
        relations: { sections: { parameters: true } },
        order: { sections: { sortOrder: 'ASC', parameters: { sortOrder: 'ASC' } } },
      });
    });
  }

  private async replaceSections(manager: EntityManager, panel: TestPanel, sections: PanelSectionUpdate[]): Promise<void> {
    const existingSectionIds = new Set(panel.sections.map((section) => section.id));
    const existingParameters = panel.sections.flatMap((section) => section.parameters);
    const existingParameterIds = new Set(existingParameters.map((parameter) => parameter.id));
    const keptSectionIds = new Set<string>();
    const keptParameterIds = new Set<string>();

    for (const { id: sectionId, parameters, ...sectionFields } of sections) {
      const section = manager.create(PanelSection, {
        ...sectionFields,
        id: sectionId && existingSectionIds.has(sectionId) ? sectionId : randomUUID(),
        panelId: panel.id,
      });
      await manager.save(section);
      keptSectionIds.add(section.id);

      for (const { id: parameterId, ...parameterFields } of parameters) {
        const parameter = manager.create(PanelParameter, {
          nameLocal: null,
          unit: null,
          options: null,
          method: null,
          normalRange: null,
          ...parameterFields,
          id: parameterId && existingParameterIds.has(parameterId) ? parameterId : randomUUID(),
          sectionId: section.id,
        });
        await manager.save(parameter);
        keptParameterIds.add(parameter.id);
      }
    }

    await this.deleteUnusedParameters(
      manager,
      existingParameters.filter((parameter) => !keptParameterIds.has(parameter.id)),
    );
    const removedSectionIds = [...existingSectionIds].filter((sectionId) => !keptSectionIds.has(sectionId));
    if (removedSectionIds.length > 0) {
      await manager.delete(PanelSection, removedSectionIds);
    }
  }

  private async deleteUnusedParameters(manager: EntityManager, parameters: PanelParameter[]): Promise<void> {
    if (parameters.length === 0) {
      return;
    }
    const parameterIds = parameters.map((parameter) => parameter.id);
    const used = await manager.findOne(ReportValue, { where: { parameterId: In(parameterIds) }, loadEagerRelations: false });
    if (used) {
      const name = parameters.find((parameter) => parameter.id === used.parameterId)?.name;
      throw new PanelParameterInUseException(name ?? 'This parameter');
    }
    await manager.delete(PanelParameter, parameterIds);
  }

  async delete(id: string, labId: string): Promise<boolean> {
    const result = await this.panelRepo.softDelete({ id, labId });
    return (result.affected ?? 0) > 0;
  }
}
