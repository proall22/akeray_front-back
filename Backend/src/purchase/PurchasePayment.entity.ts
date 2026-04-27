import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
} from 'typeorm';
import { Sale } from '../sales/sales.entity';

@Entity('purchase_payments')
export class PurchasePayment {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Sale, (sale) => sale.payments, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'saleId' })
  sale: Sale;

  @Column({ type: 'uuid' })
  saleId: string;

  @Column('decimal', { precision: 12, scale: 2 })
  amount: number;

  @Column('decimal', { precision: 12, scale: 2, nullable: true })
  totalCost: number | null;

  @Column()
  paymentMethod: string;

  @Column()
  referenceNumber: string;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @Column({ default: 'pending' })
  status: string;

  @Column({ type: 'timestamp', nullable: true })
  date?: Date;

  @CreateDateColumn()
  createdAt: Date;

  @Column({ type: 'text', nullable: true })
  rejectionReason: string | null;

  @Column({ type: 'simple-array', nullable: true })
  uploadedDocuments?: string[];
}
