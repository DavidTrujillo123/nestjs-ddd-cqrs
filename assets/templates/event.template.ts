// src/modules/{{module-name}}s/domain/events/{{kebab-case}}-created.event.ts
//
// Plain data structure, no logic and no external dependencies.
export class {{PascalCase}}CreatedEvent {
  constructor(
    public readonly id: string,
    public readonly exampleField: string,
    public readonly createdAt: Date,
    public readonly updatedAt: Date,
  ) {}
}
