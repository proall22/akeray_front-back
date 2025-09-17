import { Entity, Column, PrimaryGeneratedColumn, ManyToOne, JoinColumn ,CreateDateColumn} from 'typeorm';
import { Tenant } from '../tenant/entities/tenant.entity';
import { Property } from '../properties/entities/property.entity';
import { Unit } from '../units/entities/unit.entity';
import { Owner } from '../owner/entities/owner.entity'; // Adjust the path if necessary


@Entity()
export class Invoice {
   @PrimaryGeneratedColumn('uuid') 
   id: string;

  @ManyToOne(() => Tenant)
  @JoinColumn({ name: 'tenantId' })
  tenant: Tenant;

  @Column()
  tenantId: number;

  @ManyToOne(() => Property)
  @JoinColumn({ name: 'propertyId' })
  property: Property;

  @Column()
  propertyId: number;

  @ManyToOne(() => Unit, { nullable: true })
  @JoinColumn({ name: 'unitId' })
  unit?: Unit;

  @Column({ nullable: true })
  unitId?: number;

  @Column({ nullable: true })
  unitNumber?: string;

  @Column()
  ownerId: number;

   @ManyToOne(() => Owner, (owner) => owner.invoices)
   @JoinColumn({ name: 'ownerId' })
   owner: Owner;

  @Column()
  invoiceType: string;

@Column({ type: 'varchar', length: 50, nullable: true })
status: string;


  @Column('decimal')
  amount: number;

  @Column('decimal', { nullable: true })
  vatAmount?: number;

  @Column('decimal', { nullable: true })
  totalAmount?: number;

  @Column({ nullable: true })
  description?: string;

  @Column({ nullable: true })
  notes?: string;

  @Column({ default: false })
  sendImmediately: boolean;

  @Column({ type: 'date', nullable: true })
  dueDate?: Date;

    @CreateDateColumn({ type: 'timestamp' })
  createdAt: Date;
}
