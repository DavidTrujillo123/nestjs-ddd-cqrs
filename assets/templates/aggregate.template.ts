// src/modules/{{module-name}}s/domain/aggregates/{{kebab-case}}.aggregate.ts
//
// Pure domain. FORBIDDEN to import `typeorm`, `@nestjs/typeorm`, Kafka
// clients, or anything from infrastructure here.
import { AggregateRoot } from "@nestjs/cqrs";
import { {{PascalCase}}CreatedEvent } from "../events/{{kebab-case}}-created.event";

export class {{PascalCase}}Aggregate extends AggregateRoot {
  constructor(
    private readonly id: string,
    // TODO: add the aggregate's real attributes here, using the ubiquitous
    // language agreed on with the business.
    private exampleField: string,
    private readonly createdAt: Date,
    private updatedAt: Date,
  ) {
    super();
  }

  // Domain behavior: validates business invariants and registers the
  // corresponding event via this.apply(...). Does not persist anything here.
  create() {
    this.apply(
      new {{PascalCase}}CreatedEvent(
        this.id,
        this.exampleField,
        this.createdAt,
        this.updatedAt,
      ),
    );
  }

  getId(): string { return this.id; }
  getExampleField(): string { return this.exampleField; }
  getCreatedAt(): Date { return this.createdAt; }
  getUpdatedAt(): Date { return this.updatedAt; }

  setExampleField(value: string) { this.exampleField = value; }
  setUpdatedAt(updatedAt: Date) { this.updatedAt = updatedAt; }
}
