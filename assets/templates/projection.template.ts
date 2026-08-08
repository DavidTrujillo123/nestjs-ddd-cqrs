// src/modules/{{module-name}}s/infrastructure/projections/{{kebab-case}}-created.projection.ts
//
// Syncs the Read DB from the Domain Event. Best-effort: on failure, log it
// and don't rethrow (must not take down the event consumer).
import { EventsHandler, IEventHandler } from "@nestjs/cqrs";
import { {{PascalCase}}CreatedEvent } from "../../domain/events/{{kebab-case}}-created.event";
import { InjectRepository } from "@nestjs/typeorm";
import { {{PascalCase}} } from "../entities/{{kebab-case}}.entity";
import { Repository } from "typeorm";
import { Logger } from "@nestjs/common";

@EventsHandler({{PascalCase}}CreatedEvent)
export class {{PascalCase}}CreatedProjection implements IEventHandler<{{PascalCase}}CreatedEvent> {
  private readonly log = new Logger({{PascalCase}}CreatedProjection.name);

  constructor(
    @InjectRepository({{PascalCase}}, 'read')
    private readonly {{camelCase}}Repository: Repository<{{PascalCase}}>,
  ) {}

  async handle(event: {{PascalCase}}CreatedEvent) {
    try {
      this.log.log('Starting {{module-name}}-created projection');
      // TODO: if the event's shape doesn't map 1:1 to the read entity, map
      // the fields explicitly instead of saving the raw event.
      await this.{{camelCase}}Repository.save(event);
      this.log.log('Finished {{module-name}}-created projection');
    } catch (error) {
      this.log.error('Error in {{module-name}}-created projection');
      this.log.error(`Error message: ${error.message}`);
    }
  }
}
