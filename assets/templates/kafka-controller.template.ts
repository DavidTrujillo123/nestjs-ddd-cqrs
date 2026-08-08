// src/modules/{{module-name}}s/infrastructure/controllers/{{kebab-case}}.controller.ts
//
// The controller ONLY dispatches Commands/Queries. Zero business logic here.
import { Controller } from "@nestjs/common";
import { MessagePattern, Payload } from "@nestjs/microservices";
import { CommandBus, QueryBus } from "@nestjs/cqrs";
import { Create{{PascalCase}}Command } from "../../application/command/create-{{kebab-case}}/create-{{kebab-case}}.command";
import { Get{{PascalCase}}ByIdQuery } from "../../application/query/get-{{kebab-case}}-by-id/get-{{kebab-case}}-by-id.query";

@Controller()
export class {{PascalCase}}Controller {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
  ) {}

  @MessagePattern('{{module-name}}.create')
  async create(@Payload() payload: { exampleField: string }) {
    return this.commandBus.execute(new Create{{PascalCase}}Command(payload.exampleField));
  }

  @MessagePattern('{{module-name}}.get-by-id')
  async getById(@Payload() payload: { id: string }) {
    return this.queryBus.execute(new Get{{PascalCase}}ByIdQuery(payload.id));
  }
}
