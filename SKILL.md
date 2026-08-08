---
name: nestjs-ddd-cqrs
description: Generates and reviews NestJS microservice code that follows Clean Architecture, DDD (Domain-Driven Design), and CQRS (@nestjs/cqrs) with TypeORM (Write DB + Read DB) and Kafka controllers. Use ALWAYS when asked to create/modify a NestJS module, entity, aggregate, command, query, domain event, or projection; to review whether a module respects the domain/application/infrastructure layer separation; or to generate code following this team's architectural convention (layers, CQRS patterns, ubiquitous language). Also applies when the user mentions "clean architecture", "aggregate root", "command handler", "event handler", or "read/write database" inside a NestJS project.
---

# NestJS · DDD + CQRS (Clean Architecture)

## Tech stack this skill covers

- **Framework**: NestJS (TypeScript)
- **Application pattern**: CQRS via `@nestjs/cqrs` (`CommandBus`, `QueryBus`, `EventBus`, `AggregateRoot`)
- **Persistence**: TypeORM, with **two connections**: the write connection (`default`) and the read connection (`'read'`)
- **Messaging**: Kafka (controllers with `@MessagePattern`, though the same pattern applies to a REST controller)
- **Methodology**: Domain-Driven Design (DDD) — the code's vocabulary must be the ubiquitous language that defines the business, not generic technical terms

When generating code with this skill, use these technologies as-is — don't swap TypeORM for Prisma, or `@nestjs/cqrs` for a hand-rolled bus implementation, unless the user explicitly asks for it.

## Core idea: 3 layers, dependency flows one way

```
infrastructure/  →  application/  →  domain/
(knows everything)  (knows only        (knows nothing
                      the domain)        external)
```

| Layer | Folder | Contains | May import |
| --- | --- | --- | --- |
| **Domain** | `domain/` | Aggregate Root, Domain Events, Factories, Value Objects, pure business rules | Only plain TypeScript and other `domain/` classes. **Never** `@nestjs/typeorm`, `typeorm`, `@Entity()` decorators, Kafka clients, etc. |
| **Application** | `application/` | Commands, Queries, Command/Query Handlers, DTOs | `domain/` and persistence ports/interfaces. Never runs direct SQL queries or handles network protocols. |
| **Infrastructure** | `infrastructure/` | Physical TypeORM entities, Kafka/REST controllers, concrete repositories, projections (event handlers that write to the Read DB) | Everything: `application/`, `domain/`, frameworks, ORMs, brokers. |

**Why this matters** (explain it to the user if they ask, don't take it for granted):
1. If the domain imports something from infrastructure (e.g. an `@Entity()` class), the business logic becomes coupled to the physical database schema: a column change breaks business rules that have nothing to do with it.
2. Pure domain logic is tested by instantiating plain TypeScript classes — no NestJS bootstrap, no database. Fast, cheap unit tests.
3. Swapping TypeORM for Prisma, or Postgres for another engine, should only touch `infrastructure/`. If domain and application stay untouched, the migration is safe.

If while writing code you notice you're importing a TypeORM decorator, a Kafka client, or anything from `@nestjs/*` inside `domain/`, stop: that's a sign the logic belongs to another layer, or that a Factory mapping is missing.

## CQRS flow (write vs. read)

```mermaid
graph TD
    subgraph Infrastructure
        API[Controllers / Kafka]
        Repo[Repositories / TypeORM]
        Proj[Projections / Event Handlers]
        DB_W[(Write DB)]
        DB_R[(Read DB)]
    end
    subgraph Application
        Command[Commands]
        Query[Queries]
        CmdHandler[Command Handlers]
        QueryHandler[Query Handlers]
    end
    subgraph Domain
        Factory[Factories]
        Aggregate[Aggregate Root]
        DomainEvent[Domain Events]
    end

    API -->|Dispatches| Command
    API -->|Dispatches| Query
    Command --> CmdHandler
    CmdHandler -->|Uses| Factory
    Factory -->|Creates/Maps| Aggregate
    CmdHandler -->|Persists| Repo
    Repo --> DB_W
    Aggregate -.->|Generates| DomainEvent
    DomainEvent -.->|Listened to by| Proj
    Proj -->|Saves read model| DB_R
    Query --> QueryHandler
    QueryHandler -->|Reads directly| DB_R
```

**Write flow**: Controller → `Command` → `CommandHandler` → `Factory.create()` → `AggregateRoot` (applies business rules and registers the event via `apply()`) → `Factory.toEntity()` → `Repository.save()` on the Write DB → `publisher.mergeObjectContext(aggregate).commit()` to fire the event out to the Event Handlers.

**Read flow**: Controller → `Query` → `QueryHandler` → reads directly from the Read DB (never rebuilds the Aggregate; it's an optimized read model, not the business model).

Projections (`infrastructure/projections/`) listen to Domain Events with `@EventsHandler` and sync the Read DB. They're best-effort: on failure they should log the error and never break the write flow that already committed.

## Patterns and where they live

| Pattern | Layer | Purpose |
| --- | --- | --- |
| Aggregate Root | Domain | Self-contained business entity that encapsulates its own consistency rules |
| Factory | Domain | Creates the Aggregate and converts Aggregate ↔ infrastructure Entity (`toEntity` / `fromEntity`) |
| Domain Event | Domain | Represents a significant state change that already happened |
| CQRS (Command/Query) | Application | Separates write intent (Command) from read intent (Query) |
| Repository | Infrastructure | Abstracts physical data access (TypeORM `Repository<Entity>`) |
| Projection | Infrastructure | Event handler that updates the Read DB from a Domain Event |

## How to scaffold a new module, step by step

Use `references/architecture.md` for the full reference (includes a complete worked example — a "Session" module) and the templates in `assets/templates/` as a starting point — replace the `{{PascalCase}}`, `{{camelCase}}`, and `{{kebab-case}}` placeholders with the real aggregate name (e.g. `Session`, `session`, `session`).

1. **Nail the ubiquitous language before writing code.** DDD starts with vocabulary: confirm how the business/domain experts name the domain entities, and use that exact name consistently in the Aggregate, Commands, Queries, and events — don't translate or abbreviate it halfway through.
2. **Domain layer** (`domain/`):
   - `aggregates/{{kebab-case}}.aggregate.ts` — extends `AggregateRoot`, typed getters/setters, a business method (`create()`, etc.) that calls `this.apply(new XxxEvent(...))`.
   - `events/{{kebab-case}}-created.event.ts` — plain class with `readonly` properties, no logic.
   - `factories/{{kebab-case}}-created.factory.ts` — `create()`, `toEntity()`, `fromEntity()`.
3. **Application layer** (`application/command/...` and `application/query/...`):
   - `Command` with the operation's parameters.
   - `CommandHandler` (`@CommandHandler`) that orchestrates: Factory → Aggregate → `toEntity()` → `repository.save()` → `publisher.mergeObjectContext(aggregate).commit()`.
   - `Query` and `QueryHandler` (`@QueryHandler`) that read directly from the Read DB — never rebuild the Aggregate for a simple read.
4. **Infrastructure layer** (`infrastructure/`):
   - `entities/{{kebab-case}}.entity.ts` — TypeORM entity with `@Entity()`, mapped columns (`@Column({ name: 'snake_case' })`).
   - `projections/{{kebab-case}}-created.projection.ts` — `@EventsHandler(XxxCreatedEvent)`, injects the repository with `@InjectRepository(Entity, 'read')`, saves to the Read DB inside a `try/catch` with logging.
   - Controller (Kafka `@MessagePattern` or REST) that only dispatches `Command`/`Query` via `CommandBus`/`QueryBus` — no business logic.
5. **NestJS module**: register both TypeORM connections (`TypeOrmModule.forFeature([Entity])` for writes, `TypeOrmModule.forFeature([Entity], 'read')` for reads), `CqrsModule`, the Handlers, the Factory, and the Projections in `providers`.

## Checklist before calling a module done

- [ ] `domain/` doesn't import anything from `@nestjs/typeorm`, `typeorm`, or Kafka clients.
- [ ] The Command Handler doesn't run a direct `SELECT` against the Read DB (that's the Query Handler's job).
- [ ] The Query Handler doesn't rebuild the Aggregate or fire events.
- [ ] Every Domain Event has a matching Projection listening to it via `@EventsHandler`.
- [ ] Class/variable names use the agreed ubiquitous language, consistently across all three layers.
- [ ] The Projection logs errors instead of letting the exception propagate and break the event consumer.

## Full reference

`references/architecture.md` contains the team's original document with the complete diagram and a full end-to-end code example (a Sessions module) to copy the exact style when you need more detail than fits here.
