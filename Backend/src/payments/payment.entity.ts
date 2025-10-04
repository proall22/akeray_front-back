import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  CreateDateColumn,
} from 'typeorm';
import { Tenant } from '../tenant/entities/tenant.entity';
import { Lease } from 'src/leases/lease.entity';
import { Invoice } from 'src/invoice/invoice.entity';
import { Property } from '../properties/entities/property.entity';
@Entity()
export class Payment {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Tenant, { eager: true })
  tenant: Tenant;

  @ManyToOne(() => Lease, (lease) => lease.payments)
  lease: Lease;

  @ManyToOne(() => Invoice, (invoice) => invoice.payments, { nullable: true })
invoice: Invoice;

@ManyToOne(() => Property, { nullable: true })
property: Property;

  @Column('decimal')
  amount: number;

   @Column({ type: 'decimal', nullable: true })
  MonthlyRent?: number;

  @Column()
  paymentMethod: string;

 @Column({ default: 'unpaid' })
status: 'paid' | 'unpaid' | 'verified' | 'rejected' | 'overdue' |'pending';

  @Column({ nullable: true })
  referenceNumber?: string;

  @Column({ nullable: true })
  notes?: string;

  @Column({ nullable: true, type: 'date' })
  dueDate?: Date;

  @Column({ nullable: true, type: 'date' })
  paidDate?: Date;

  @Column({ nullable: true })
  month?: string; 

  @CreateDateColumn()
  createdAt: Date;

  @Column()
  date: Date;

   @Column({ type: 'text', nullable: true })
  rejectionReason: string | null;

}
