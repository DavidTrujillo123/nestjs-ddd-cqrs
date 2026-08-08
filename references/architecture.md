# Full reference: Clean Architecture + DDD + CQRS in NestJS

This is the team's full reference document. Consult it when you need the exact
detail of a layer, or a complete code example to replicate the style (naming,
method order, error handling) when scaffolding a new module.

## 0. DDD: ubiquitous language

DDD starts with terminology, not code. Before naming classes, files, or
variables, confirm how the business (stakeholders / domain experts) refers to
each domain concept, and use that exact term throughout the code — Aggregate,
Commands, Queries, Events, table names.

> Example: in an education app, if the business calls users "teacher" and
> "student", the code says `Teacher` and `Student` — not `Tutor` and
> `Student`, not `Instructor` and `Learner`. Mixing synonyms across layers or
> modules breaks the coherence of the domain model and confuses anyone
> reading the code later.

If the ubiquitous-language glossary for the module you're building hasn't
been defined yet, ask the user (or use your best judgment based on the rest
of the codebase) before generating class names.

## 1. Layered architecture and the dependency rule

The microservice is organized under **Clean Architecture** and **DDD**, in
three layers:

```mermaid
graph TD
    subgraph Infrastructure [Infrastructure Layer]
        API[Controllers / Kafka]
        Repo[Repositories / TypeORM]
        Proj[Projections / Event Handlers]
        DB_W[(Write DB)]
        DB_R[(Read DB)]
    end

    subgraph Application [Application Layer]
        Command[Commands]
        Query[Queries]
        CmdHandler[Command Handlers]
        QueryHandler[Query Handlers]
    end

    subgraph Domain [Domain Layer]
        Factory[Factories]
        Aggregate[Aggregate Root]
        DomainEvent[Domain Events]
    end

    API -->|Dispatches| Command
    API -->|Dispatches| Query

    Command --> CmdHandler
    CmdHandler -->|Uses| Factory
    Factory -->|Creates/Maps| Aggregate
    CmdHandler -->|Persists entity| Repo
    Repo --> DB_W
    Aggregate -.->|Generates| DomainEvent

    DomainEvent -.->|Listened to by| Proj
    Proj -->|Saves optimized model| DB_R

    Query --> QueryHandler
    QueryHandler -->|Reads directly| DB_R

    style Infrastructure fill:#e8f5e9,stroke:#2e7d32,stroke-width:2px,color:#000
    style Application fill:#e3f2fd,stroke:#1565c0,stroke-width:2px,color:#000
    style Domain fill:#f3e5f5,stroke:#6a1b9a,stroke-width:2px,color:#000
    style DB_W fill:#ffcc80,stroke:#e65100,stroke-width:1px,color:#000
    style DB_R fill:#a5d6a7,stroke:#1b5e20,stroke-width:1px,color:#000
```

### Domain layer (`domain/`)

The core of the system: pure business logic, domain entities, aggregates,
value objects, and events. **Strict rule**: fully independent and
technology-agnostic — cannot import frameworks (`@nestjs/...`), ORMs
(`typeorm`), or messaging clients. Example: `session.aggregate.ts`.

### Application layer (`application/`)

Defines use cases and orchestrates execution flow: commands, queries,
handlers, and DTOs. **Strict rule**: no direct physical database queries, no
network protocol handling; depends on the domain and on persistence
ports/interfaces. Example: `create-session.handler.ts`.

### Infrastructure layer (`infrastructure/`)

Technology details: physical entities with TypeORM decorators, Kafka
controllers (`@MessagePattern`), concrete repositories, and sync projections.
Example: `session-created.controller.ts`.

## 2. Why layers must not mix

1. **The domain is sacred**: if the Domain imports Infrastructure (`@Entity()`
   classes, DB access), it becomes coupled to the physical database design —
   a schema change breaks business logic that has no real relationship to it.
2. **Cheap unit tests**: domain logic must be testable in isolation and
   instantly, by instantiating plain TypeScript classes. If it requires
   framework decorators or modules, tests become expensive to maintain.
3. **Maintainability**: changing the physical implementation (e.g. Postgres →
   another engine, TypeORM → Prisma) should only touch Infrastructure. Domain
   and Application stay untouched.

The dependency rule is one-directional, always inward: Infrastructure knows
Application and Domain; Application knows only Domain; Domain knows no
external layer.

## 3. Pattern table (example module: Sessions)

| Pattern | Location | Purpose | Reference file |
| --- | --- | --- | --- |
| Aggregate Root | Domain | Self-contained business entity, encapsulates consistency rules | `session.aggregate.ts` |
| Factory | Domain | Encapsulates Aggregate creation and conversions to/from infrastructure Entities | `session-created.factory.ts` |
| Domain Events | Domain | Explicitly express a significant change in domain state | `session-created.event.ts` |
| CQRS | Application | Separates write commands from read queries | `@nestjs/cqrs` (`CommandBus`, `QueryBus`) |
| Repository Pattern | Infrastructure | Abstracts physical storage details | `Repository<Session>` from TypeORM |
| Projections | Infrastructure | Event handlers that update the read database | `session-created.projection.ts` |

## 4. Full end-to-end example: Sessions module

Separate databases: **Write DB** (default, physical transactions) and
**Read DB** ('read', exclusively for queries and projections).

### A. Infrastructure — physical entity

```ts
// src/modules/sessions/infrastructure/entities/session.entity.ts
import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn } from 'typeorm';

@Entity('sessions')
export class Session {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'user_id', type: 'uuid' })
  userId: string;

  @Column({ name: 'device_name', type: 'varchar', length: 255 })
  deviceName: string;

  @Column({ name: 'ip_address', type: 'varchar', length: 45 })
  ipAddress: string;

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive: boolean;

  @CreateDateColumn({ name: 'created_at', type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamp', default: () => 'CURRENT_TIMESTAMP', onUpdate: 'CURRENT_TIMESTAMP' })
  updatedAt: Date;
}
```

### B. Domain — Aggregate Root

```ts
// src/modules/sessions/domain/aggregates/session.aggregate.ts
import { AggregateRoot } from "@nestjs/cqrs";
import { SessionCreatedEvent } from "../events/session-created.event";

export class SessionAggregate extends AggregateRoot {
  constructor(
    private readonly id: string,
    private userId: string,
    private deviceName: string,
    private ipAddress: string,
    private isActive: boolean,
    private readonly createdAt: Date,
    private updatedAt: Date,
  ) {
    super();
  }

  create() {
    this.apply(
      new SessionCreatedEvent(
        this.id, this.userId, this.deviceName, this.ipAddress,
        this.isActive, this.createdAt, this.updatedAt,
      ),
    );
  }

  getId(): string { return this.id; }
  getUserId(): string { return this.userId; }
  getDeviceName(): string { return this.deviceName; }
  getIpAddress(): string { return this.ipAddress; }
  getIsActive(): boolean { return this.isActive; }
  getCreatedAt(): Date { return this.createdAt; }
  getUpdatedAt(): Date { return this.updatedAt; }

  setIsActive(isActive: boolean) { this.isActive = isActive; }
  setIpAddress(ipAddress: string) { this.ipAddress = ipAddress; }
  setUpdatedAt(updatedAt: Date) { this.updatedAt = updatedAt; }
}
```

### C. Domain — Domain Event

```ts
// src/modules/sessions/domain/events/session-created.event.ts
export class SessionCreatedEvent {
  constructor(
    public readonly id: string,
    public readonly userId: string,
    public readonly deviceName: string,
    public readonly ipAddress: string,
    public readonly isActive: boolean,
    public readonly createdAt: Date,
    public readonly updatedAt: Date,
  ) {}
}
```

### D. Domain — Factory

```ts
// src/modules/sessions/domain/factories/session-created.factory.ts
import { Injectable } from "@nestjs/common";
import { randomUUID } from "crypto";
import { SessionAggregate } from "../aggregates/session.aggregate";
import { Session } from "src/modules/sessions/infrastructure/entities/session.entity";

@Injectable()
export class SessionCreatedFactory {
  create(userId: string, deviceName: string, ipAddress: string): SessionAggregate {
    return new SessionAggregate(randomUUID(), userId, deviceName, ipAddress, true, new Date(), new Date());
  }

  public toEntity(aggregate: SessionAggregate): Session {
    const entity = new Session();
    entity.id = aggregate.getId();
    entity.userId = aggregate.getUserId();
    entity.deviceName = aggregate.getDeviceName();
    entity.ipAddress = aggregate.getIpAddress();
    entity.isActive = aggregate.getIsActive();
    entity.createdAt = aggregate.getCreatedAt();
    entity.updatedAt = aggregate.getUpdatedAt();
    return entity;
  }

  public fromEntity(entity: Session): SessionAggregate {
    return new SessionAggregate(
      entity.id, entity.userId, entity.deviceName, entity.ipAddress,
      entity.isActive, entity.createdAt, entity.updatedAt,
    );
  }
}
```

### E. Application — Command

```ts
// src/modules/sessions/application/command/create-session/create-session.command.ts
export class CreateSessionCommand {
  constructor(
    public readonly userId: string,
    public readonly deviceName: string,
    public readonly ipAddress: string,
  ) {}
}
```

### F. Application — Command Handler

```ts
// src/modules/sessions/application/command/create-session/create-session.handler.ts
import { CommandHandler, EventPublisher, ICommandHandler } from "@nestjs/cqrs";
import { CreateSessionCommand } from "./create-session.command";
import { SessionCreatedFactory } from "../../../domain/factories/session-created.factory";
import { InjectRepository } from "@nestjs/typeorm";
import { Session } from "../../../infrastructure/entities/session.entity";
import { Repository } from "typeorm";

@CommandHandler(CreateSessionCommand)
export class CreateSessionHandler implements ICommandHandler<CreateSessionCommand> {
  constructor(
    private readonly sessionFactory: SessionCreatedFactory,
    private readonly publisher: EventPublisher,
    @InjectRepository(Session)
    private readonly sessionRepository: Repository<Session>,
  ) {}

  async execute(command: CreateSessionCommand): Promise<void> {
    const { userId, deviceName, ipAddress } = command;

    const sessionAggregate = this.sessionFactory.create(userId, deviceName, ipAddress);
    sessionAggregate.create();

    const sessionEntity = this.sessionFactory.toEntity(sessionAggregate);
    await this.sessionRepository.save(sessionEntity);

    const activatedAggregate = this.publisher.mergeObjectContext(sessionAggregate);
    activatedAggregate.commit();
  }
}
```

### G. Infrastructure — Projection (Event Handler)

```ts
// src/modules/sessions/infrastructure/projections/session-created.projection.ts
import { EventsHandler, IEventHandler } from "@nestjs/cqrs";
import { SessionCreatedEvent } from "../../domain/events/session-created.event";
import { InjectRepository } from "@nestjs/typeorm";
import { Session } from "../entities/session.entity";
import { Repository } from "typeorm";
import { Logger } from "@nestjs/common";

@EventsHandler(SessionCreatedEvent)
export class SessionCreatedProjection implements IEventHandler<SessionCreatedEvent> {
  private readonly log = new Logger(SessionCreatedProjection.name);
  constructor(
    @InjectRepository(Session, 'read')
    private readonly sessionRepository: Repository<Session>,
  ) {}

  async handle(event: SessionCreatedEvent) {
    try {
      this.log.log('Starting session-created projection');
      await this.sessionRepository.save(event);
      this.log.log('Finished session-created projection');
    } catch (error) {
      this.log.error('Error in session-created projection');
      this.log.error(`Error message: ${error.message}`);
    }
  }
}
```

Note: in this example, `sessionRepository.save(event)` saves the event
itself because its shape happens to match the read entity. In modules where
the Domain Event doesn't map 1:1 to the read entity, map the fields you need
explicitly before saving — don't assume they're always identical.
