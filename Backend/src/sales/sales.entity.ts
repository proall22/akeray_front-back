import { Entity, PrimaryGeneratedColumn, Column, JoinColumn, ManyToOne, CreateDateColumn, BeforeInsert, OneToMany } from 'typeorm';
import { Property } from '../properties/entities/property.entity';
import { Unit } from '../units/entities/unit.entity';
import { PurchasePayment } from '../purchase/PurchasePayment.entity';
import { Tenant } from '../tenant/entities/tenant.entity'; 

@Entity('sales')
export class Sale {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ nullable: true })
  propertyId: number;

  @Column({ nullable: true })
  unitId: number;

  @ManyToOne(() => Property, (property) => property.sales, { eager: true })
  @JoinColumn({ name: 'propertyId' })
  property: Property;

  @ManyToOne(() => Unit, (unit) => unit.sales, { eager: true })
  @JoinColumn({ name: 'unitId' })
  unit: Unit;

  @Column()
  salePrice: number;

  @Column()
  fullName: string;

  @Column()
  phone: string;

  @Column()
  email: string;

  @Column()
  occupation: string;

  @Column()
  monthlyIncome: string;

  @Column()
  downPayment: string;

  @Column({ default: 'cash' })
  financingType: string;

  @Column({ nullable: true })
  bankName: string;

  @Column({ nullable: true })
  loanAmount: string;

  @Column({ default: 'personal' })
  intendedUse: string;

  @Column({ nullable: true })
  moveInDate: string;

  @Column()
  emergencyContactName: string;

  @Column()
  emergencyContactPhone: string;

  @Column()
  emergencyContactRelation: string;

  @Column({ nullable: true })
  additionalRequests: string;

  @Column({ default: false })
  agreeToTerms: boolean;

  @Column({ default: false })
  agreeToInspection: boolean;

  @Column({ default: 'online' })
  purchaseType: string;

  @Column({ default: 'pending' })
  status: string;

  @CreateDateColumn()
  createdAt: Date;

  @Column('jsonb', { nullable: true })
  agreement: {
    closingDate: string;
    titleTransferFee: number;
    legalFee: number;
    registrationFee: number;
  };

  @OneToMany(() => PurchasePayment, (payment) => payment.sale, { cascade: true })
  payments: PurchasePayment[];

  @BeforeInsert()
  setAgreement() {
    const closingDate = new Date();
    closingDate.setDate(closingDate.getDate() + 20);

    this.agreement = {
      closingDate: closingDate.toISOString().split('T')[0],
      titleTransferFee: 35000,
      legalFee: 25000,
      registrationFee: 15000,
    };
  }

@ManyToOne(() => Tenant, (tenant) => tenant.sales, { onDelete: 'CASCADE', eager: true })
@JoinColumn({ name: 'tenantId' })
tenant: Tenant;

@Column({ type: 'uuid' })
tenantId: string;

}
