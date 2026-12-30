import { Inject, Injectable } from '@nestjs/common';
import { ListPanelsQuery } from './list-panels.query';
import { startOfLabMonth } from 'src/modules/shared/domain/lab-day';
import type { PanelListItem } from './list-panels.response';
import {
  IPanelRepository,
  PANEL_REPOSITORY_TOKEN,
} from 'src/modules/panels/domain/panel/interfaces/panel.repository.interface';

@Injectable()
export class ListPanelsHandler {
  constructor(
    @Inject(PANEL_REPOSITORY_TOKEN)
    private readonly panelRepository: IPanelRepository,
  ) {}

  async execute({ labId, canSeeCost, category }: ListPanelsQuery): Promise<PanelListItem[]> {
    const [panels, figures] = await Promise.all([
      this.panelRepository.findByLabId(labId, category),
      this.panelRepository.findFigures(labId, startOfLabMonth(new Date())),
    ]);
    const figuresById = new Map(figures.map((figure) => [figure.panelId, figure]));
    return panels.map((panel) => {
      const figure = figuresById.get(panel.id);
      return { ...panel, cost: canSeeCost ? (figure?.cost ?? null) : null, doneThisMonth: figure?.doneCount ?? 0 } as PanelListItem;
    });
  }
}
