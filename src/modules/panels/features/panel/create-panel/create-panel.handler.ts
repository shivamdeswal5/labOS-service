import { Inject, Injectable } from '@nestjs/common';
import { CreatePanelCommand } from './create-panel.command';
import { TestPanel } from 'src/modules/panels/domain/panel/test-panel.entity';
import {
  IPanelRepository,
  PANEL_REPOSITORY_TOKEN,
} from 'src/modules/panels/domain/panel/interfaces/panel.repository.interface';

@Injectable()
export class CreatePanelHandler {
  constructor(
    @Inject(PANEL_REPOSITORY_TOKEN)
    private readonly panelRepository: IPanelRepository,
  ) {}

  async execute(command: CreatePanelCommand): Promise<TestPanel> {
    const { labId, dto } = command;

    return this.panelRepository.saveWithStructure(
      {
        labId,
        name: dto.name,
        category: dto.category,
        code: dto.code ?? null,
        specimens: dto.specimens ?? [],
        tatMinutes: dto.tatMinutes ?? null,
        price: dto.price,
        cost: dto.cost ?? null,
        isOffered: dto.isOffered ?? true,
        needsFasting: dto.needsFasting ?? false,
        sortOrder: dto.sortOrder,
      },
      dto.sections,
    );
  }
}
