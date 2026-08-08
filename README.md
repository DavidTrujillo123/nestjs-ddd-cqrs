# nestjs-ddd-cqrs

An [Agent Skill](https://agentskills.io) that teaches Claude (and other
agents that support the Agent Skills standard) how to scaffold and review
NestJS microservices following Clean Architecture, Domain-Driven Design, and
CQRS with `@nestjs/cqrs`, TypeORM (write/read DB split), and Kafka.

## Install

```bash
npx skills add DavidTrujillo123/nestjs-ddd-cqrs
```

## What's inside

- `SKILL.md` — when to trigger, the 3-layer architecture, the dependency
  rule, the CQRS flow diagram, and a step-by-step checklist for scaffolding
  a new module.
- `references/architecture.md` — the full reference doc with a complete
  worked example (a "Sessions" module) to copy the exact code style.
- `assets/templates/` — parameterized `.ts` templates
  (`{{PascalCase}}` / `{{camelCase}}` / `{{kebab-case}}`) for every layer:
  entity, aggregate, event, factory, command, command handler, query +
  handler, projection, Kafka controller, and the NestJS module wiring.

See the [Agent Skills spec](https://agentskills.io/specification) for how
`SKILL.md` files work across agents.
