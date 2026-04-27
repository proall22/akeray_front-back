import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  ManyToOne,
  JoinColumn,
  OneToMany,
  CreateDateColumn,
  Index,
} from 'typeorm';
import { Tenant } from '../tenant/entities/tenant.entity';
import { Property } from '../properties/entities/property.entity';
import { Unit } from '../units/entities/unit.entity';
import { Owner } from '../owner/entities/owner.entity';
import { Payment } from '../payments/payment.entity';

@Entity()
@Index(['tenantId', 'propertyId', 'unitId', 'invoiceType', 'month', 'year'], {
  unique: true,
}) 
export class Invoice {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Tenant)
  @JoinColumn({ name: 'tenantId' })
  tenant: Tenant;

  @Column()
  tenantId: number;

 @ManyToOne(() => Property, { onDelete: 'CASCADE' })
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

  @ManyToOne(() => Owner, (owner) => owner.invoices)
  @JoinColumn({ name: 'ownerId' })
  owner: Owner;

@Column({ nullable: false })
ownerId: number;


  @Column()
  invoiceType: string;

  @Column('decimal')
  amount: number;

  @Column({ type: 'varchar', default: 'sent' })
  status: 'paid' | 'unpaid' | 'sent';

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

  @OneToMany(() => Payment, (payment) => payment.invoice)
  payments: Payment[];

  @Column({ type: 'int', nullable: true })
  month?: number;

  @Column({ type: 'int', nullable: true })
  year?: number;

}
