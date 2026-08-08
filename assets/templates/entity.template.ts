// src/modules/{{module-name}}s/infrastructure/entities/{{kebab-case}}.entity.ts
//
// Physical TypeORM entity. Lives ONLY in infrastructure/. Never import it
// directly from domain/ or application/: always go through the Factory.
import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn } from 'typeorm';

@Entity('{{table_name}}')
export class {{PascalCase}} {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  // TODO: replace these fields with the aggregate's real attributes.
  // Use snake_case for `name` (physical column) and camelCase for the property.
  @Column({ name: 'example_field', type: 'varchar', length: 255 })
  exampleField: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamp', default: () => 'CURRENT_TIMESTAMP', onUpdate: 'CURRENT_TIMESTAMP' })
  updatedAt: Date;
}
