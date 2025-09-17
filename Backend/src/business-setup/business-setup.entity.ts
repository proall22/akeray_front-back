import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, UpdateDateColumn } from 'typeorm';

@Entity('business_setup')
export class BusinessSetup {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  ownerId: number; // linked to the owner/user who owns this business setup

  @Column()
  businessName: string;

  @Column()
  tinNumber: string;

  @Column({ nullable: true })
  businessLicense: string;

  @Column()
  businessAddress: string;

  @Column()
  businessCity: string;

  @Column()
  businessPhone: string;

  @Column()
  businessEmail: string;

  @Column()
  bankName: string;

  @Column()
  bankAccount: string;

  @Column({ default: true })
  vatRegistered: boolean;

  @Column({ nullable: true })
  vatNumber: string;

  @Column({ type: 'text', nullable: true })
  invoiceTerms: string;

  @Column({ nullable: true })
  lateFeeDays: string;

  @Column({ nullable: true })
  lateFeeAmount: string;

  @Column({ type: 'text', nullable: true })
  invoiceFooter: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
