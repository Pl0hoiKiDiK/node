import { Column, Entity } from 'typeorm';
import { AuditedEntity } from './audited.base';

@Entity({ schema: 'main', name: 'assets' })
export class Asset extends AuditedEntity {
  @Column({ name: 'file_name', type: 'varchar', length: 255 })
  fileName!: string;

  @Column({ name: 'file_path', type: 'varchar', length: 500 })
  filePath!: string;

  @Column({ name: 'file_type', type: 'varchar', length: 100 })
  fileType!: string;

  @Column({ name: 'file_size', type: 'integer' })
  fileSize!: number;

  @Column({ name: 'order_index', type: 'integer', default: 0 })
  orderIndex!: number;
}
