import { Column, Entity } from 'typeorm';
import { AuditedEntity } from './audited.base';

@Entity({ schema: 'main', name: 'profile_configurations' })
export class ProfileConfiguration extends AuditedEntity {
  @Column({ name: 'config_key', type: 'varchar', length: 100, unique: true })
  configKey!: string;

  @Column({ name: 'is_admin_accessible_only', type: 'boolean', default: false })
  isAdminAccessibleOnly!: boolean;
}
