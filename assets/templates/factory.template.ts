// src/modules/{{module-name}}s/domain/factories/{{kebab-case}}-created.factory.ts
//
// The only place where the Aggregate "knows" (through this file) about an
// infrastructure Entity's existence, via explicit conversion.
import { Injectable } from "@nestjs/common";
import { randomUUID } from "crypto";
import { {{PascalCase}}Aggregate } from "../aggregates/{{kebab-case}}.aggregate";
import { {{PascalCase}} } from "src/modules/{{module-name}}s/infrastructure/entities/{{kebab-case}}.entity";

@Injectable()
export class {{PascalCase}}CreatedFactory {
  create(exampleField: string): {{PascalCase}}Aggregate {
    return new {{PascalCase}}Aggregate(randomUUID(), exampleField, new Date(), new Date());
  }

  public toEntity(aggregate: {{PascalCase}}Aggregate): {{PascalCase}} {
    const entity = new {{PascalCase}}();
    entity.id = aggregate.getId();
    entity.exampleField = aggregate.getExampleField();
    entity.createdAt = aggregate.getCreatedAt();
    entity.updatedAt = aggregate.getUpdatedAt();
    return entity;
  }

  public fromEntity(entity: {{PascalCase}}): {{PascalCase}}Aggregate {
    return new {{PascalCase}}Aggregate(entity.id, entity.exampleField, entity.createdAt, entity.updatedAt);
  }
}
