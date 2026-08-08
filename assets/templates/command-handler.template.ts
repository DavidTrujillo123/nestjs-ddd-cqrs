// src/modules/{{module-name}}s/application/command/create-{{kebab-case}}/create-{{kebab-case}}.handler.ts
import { CommandHandler, EventPublisher, ICommandHandler } from "@nestjs/cqrs";
import { Create{{PascalCase}}Command } from "./create-{{kebab-case}}.command";
import { {{PascalCase}}CreatedFactory } from "../../../domain/factories/{{kebab-case}}-created.factory";
import { InjectRepository } from "@nestjs/typeorm";
import { {{PascalCase}} } from "../../../infrastructure/entities/{{kebab-case}}.entity";
import { Repository } from "typeorm";

@CommandHandler(Create{{PascalCase}}Command)
export class Create{{PascalCase}}Handler implements ICommandHandler<Create{{PascalCase}}Command> {
  constructor(
    private readonly {{camelCase}}Factory: {{PascalCase}}CreatedFactory,
    private readonly publisher: EventPublisher,
    @InjectRepository({{PascalCase}})
    private readonly {{camelCase}}Repository: Repository<{{PascalCase}}>,
  ) {}

  async execute(command: Create{{PascalCase}}Command): Promise<void> {
    const { exampleField } = command;

    // A. Create the Domain Aggregate via the Factory
    const aggregate = this.{{camelCase}}Factory.create(exampleField);

    // B. Run the business logic (registers the event internally)
    aggregate.create();

    // C. Convert the Aggregate to a physical Entity and persist to the Write DB
    const entity = this.{{camelCase}}Factory.toEntity(aggregate);
    await this.{{camelCase}}Repository.save(entity);

    // D. Activate and publish the accumulated events out to the Projections
    const activatedAggregate = this.publisher.mergeObjectContext(aggregate);
    activatedAggregate.commit();
  }
}
