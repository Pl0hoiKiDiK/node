import { Column, Entity, JoinColumn, ManyToOne, type Relation } from 'typeorm';
import { IdTimestamps } from './id-timestamps.base';

@Entity({ schema: 'auth', name: 'users' })
export class User extends IdTimestamps {
  @Column({ type: 'varchar', length: 20, default: 'User' })
  role!: string;

  @Column({ type: 'boolean', default: false })
  disabled!: boolean;

  @Column({ name: 'created_by', type: 'varchar', length: 36, nullable: true })
  createdById!: string | null;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'created_by' })
  createdBy!: Relation<User> | null;

  @Column({ name: 'updated_by', type: 'varchar', length: 36, nullable: true })
  updatedById!: string | null;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'updated_by' })
  updatedBy!: Relation<User> | null;
}
