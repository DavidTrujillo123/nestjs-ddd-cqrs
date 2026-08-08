// src/modules/{{module-name}}s/application/query/get-{{kebab-case}}-by-id/get-{{kebab-case}}-by-id.query.ts
export class Get{{PascalCase}}ByIdQuery {
  constructor(public readonly id: string) {}
}

// src/modules/{{module-name}}s/application/query/get-{{kebab-case}}-by-id/get-{{kebab-case}}-by-id.handler.ts
import { IQueryHandler, QueryHandler } from "@nestjs/cqrs";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { {{PascalCase}} } from "../../../infrastructure/entities/{{kebab-case}}.entity";
import { Get{{PascalCase}}ByIdQuery } from "./get-{{kebab-case}}-by-id.query";

@QueryHandler(Get{{PascalCase}}ByIdQuery)
export class Get{{PascalCase}}ByIdHandler implements IQueryHandler<Get{{PascalCase}}ByIdQuery> {
  constructor(
    // NOTE: repository for the 'read' connection, NEVER the write one.
    @InjectRepository({{PascalCase}}, 'read')
    private readonly {{camelCase}}ReadRepository: Repository<{{PascalCase}}>,
  ) {}

  async execute(query: Get{{PascalCase}}ByIdQuery): Promise<{{PascalCase}} | null> {
    // Direct read from the optimized model. The Aggregate is not rebuilt and
    // no events are fired: this is a pure query.
    return this.{{camelCase}}ReadRepository.findOne({ where: { id: query.id } });
  }
}
