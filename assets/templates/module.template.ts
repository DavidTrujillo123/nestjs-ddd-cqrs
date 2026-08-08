// src/modules/{{module-name}}s/{{module-name}}.module.ts
import { Module } from "@nestjs/common";
import { CqrsModule } from "@nestjs/cqrs";
import { TypeOrmModule } from "@nestjs/typeorm";
import { {{PascalCase}} } from "./infrastructure/entities/{{kebab-case}}.entity";
import { {{PascalCase}}Controller } from "./infrastructure/controllers/{{kebab-case}}.controller";
import { {{PascalCase}}CreatedProjection } from "./infrastructure/projections/{{kebab-case}}-created.projection";
import { Create{{PascalCase}}Handler } from "./application/command/create-{{kebab-case}}/create-{{kebab-case}}.handler";
import { Get{{PascalCase}}ByIdHandler } from "./application/query/get-{{kebab-case}}-by-id/get-{{kebab-case}}-by-id.handler";
import { {{PascalCase}}CreatedFactory } from "./domain/factories/{{kebab-case}}-created.factory";

const CommandHandlers = [Create{{PascalCase}}Handler];
const QueryHandlers = [Get{{PascalCase}}ByIdHandler];
const EventHandlers = [{{PascalCase}}CreatedProjection];

@Module({
  imports: [
    CqrsModule,
    // Write connection (Write DB)
    TypeOrmModule.forFeature([{{PascalCase}}]),
    // Read connection (Read DB) — same logical repository, different physical connection
    TypeOrmModule.forFeature([{{PascalCase}}], 'read'),
  ],
  controllers: [{{PascalCase}}Controller],
  providers: [
    {{PascalCase}}CreatedFactory,
    ...CommandHandlers,
    ...QueryHandlers,
    ...EventHandlers,
  ],
})
export class {{PascalCase}}Module {}
