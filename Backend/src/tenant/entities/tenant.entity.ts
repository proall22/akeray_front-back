import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  OneToMany,
  JoinColumn,
} from 'typeorm';
import { AccountStatus } from 'src/iam/users/enums/account-status.enum';
import { Property } from '../../properties/entities/property.entity';
import { Payment } from '../../payments/payment.entity';
import { MaintenanceRequest } from '../maintenance/maintenance.entity';
import { Lease } from '../../leases/lease.entity'; 
import { CreateDateColumn, UpdateDateColumn } from 'typeorm'
import { Notification } from '../../notifications/notification.entity';
import { Sale } from '../../sales/sales.entity';
@Entity()
export class Tenant {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar', unique: true })
  email: string;

  @Column({ type: 'varchar' })
  password: string;

  @Column({ type: 'varchar', nullable: true })
  firstname: string | null;

  @Column({ type: 'varchar', nullable: true })
  lastname: string | null;

  @Column({ type: 'varchar', nullable: true })
  idNumber: string | null;

  @Column({ type: 'varchar', nullable: true })
  phone: string | null;

  @Column({ type: 'varchar', nullable: true })
  occupation: string | null;

  @Column({ type: 'varchar', nullable: true })
  city: string | null;

  @Column({ type: 'varchar', nullable: true })
  emergencyContact: string | null;

  @Column({ type: 'varchar', nullable: true })
  emergencyPhone: string | null;

  @Column({ type: 'boolean', default: false })
  verified: boolean;

  @Column({ type: 'varchar', nullable: true })
  role: string | null;

  @Column({ type: 'varchar', length: 6, nullable: true })
  otp: string | null;

  @Column({ type: 'timestamp', nullable: true })
  otpExpiresAt: Date | null;

  @Column({ type: 'varchar', nullable: true })
  refreshToken: string | null;

  @Column({ type: 'varchar', nullable: true })
  unit: string | null;

  @Column({ type: 'date', nullable: true })
  leaseStart: Date | null;

  @Column({ type: 'date', nullable: true })
  leaseEnd: Date | null;

  @Column({ type: 'decimal', nullable: true })
  monthlyRent: number | null;

  @Column({ type: 'decimal', nullable: true })
  deposit: number | null;

  @Column({ type: 'varchar', nullable: true })
  rejectionReason: string | null;

 @Column({ type: 'enum', enum: AccountStatus, default: AccountStatus.PENDING })
  status: AccountStatus;

  @ManyToOne(() => Property, (property) => property.tenants, {
    onDelete: 'CASCADE',
    nullable: true,
  })

  @JoinColumn({ name: 'propertyId' })
  property?: Property;

  @Column({ type: 'int', nullable: true })
  propertyId?: number | null;

   @OneToMany(() => Notification, notification => notification.tenant)
  notifications: Notification[];

  @OneToMany(() => Payment, (payment) => payment.tenant)
  payments: Payment[];


  @OneToMany(() => MaintenanceRequest, (maintenance) => maintenance.tenant)
  maintenanceRequests: MaintenanceRequest[];

   @OneToMany(() => Lease, (lease) => lease.tenant)
  leases: Lease[];

  @OneToMany(() => Sale, (sale) => sale.tenant)
sales: Sale[];

  @CreateDateColumn({ type: 'timestamp' })
createdAt: Date;

@UpdateDateColumn({ type: 'timestamp' })
updatedAt: Date; 

@Column({ type: 'varchar', nullable: true })
profileImage: string | null;

@Column({ type: 'text', nullable: true })
bio: string | null;

@Column({ type: 'varchar', nullable: true })
emergencyContactName: string | null;

@Column({ type: 'varchar', nullable: true })
emergencyContactPhone: string | null;

@Column({ type: 'varchar', nullable: true })
emergencyContactRelation: string | null;


}

