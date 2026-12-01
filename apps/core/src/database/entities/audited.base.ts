import { Column, JoinColumn, ManyToOne, type Relation } from 'typeorm';
import { IdTimestamps } from './id-timestamps.base';
import { User } from './user.entity';

export abstract class AuditedEntity extends IdTimestamps {
  @Column({ name: 'created_by', type: 'varchar', length: 36 })
  createdById!: string;

  @ManyToOne(() => User, { nullable: false })
  @JoinColumn({ name: 'created_by' })
  createdBy!: Relation<User>;

  @Column({ name: 'updated_by', type: 'varchar', length: 36, nullable: true })
  updatedById!: string | null;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'updated_by' })
  updatedBy!: Relation<User> | null;
}
