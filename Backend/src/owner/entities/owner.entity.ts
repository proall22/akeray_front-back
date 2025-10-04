import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  OneToMany,
  OneToOne,
  JoinColumn,
} from 'typeorm';
import { AccountStatus } from 'src/iam/users/enums/account-status.enum';
import { Property } from 'src/properties/entities/property.entity';
import { User } from 'src/iam/users/entities/user.entity';
import { Unit } from '../../units/entities/unit.entity';
import { CreateDateColumn, UpdateDateColumn } from 'typeorm'
import { Invoice } from '../../invoice/invoice.entity';  

@Entity('owners')
export class Owner {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ nullable: true })
  firstname: string;

  @Column({ nullable: true })
  lastname: string;

  @Column({ nullable: true })
  idNumber: string;

 @Column({ nullable: true })
phone: string;


  @Column({ unique: true })
  email: string;

  @Column()
  password: string;

@Column({ nullable: true })
  location: string;

  @Column({ nullable: true })
  city: string;

 @Column({ nullable: true })
  googleMapLink: string;

@Column({ nullable: true })
  agreementsAccepted: boolean;

  @Column({ nullable: true })
  ownershipProofUrl?: string;

  @Column({ default: 'owner' })
  role: string;

   @OneToMany(() => Invoice, (invoice) => invoice.owner)
  invoices: Invoice[];

  @Column({ default: false })
  verified: boolean;

  @Column({ nullable: true })
  emergencyContact?: string;

  @Column({ nullable: true })
  emergencyPhone?: string;

  @Column({ nullable: true })
  rejectionReason?: string;

  @Column({
    type: 'enum',
    enum: AccountStatus,
    default: AccountStatus.PENDING,
  })
  status: AccountStatus;

  @Column({ nullable: true })
  refreshToken?: string;

  @OneToMany(() => Property, (property) => property.owner)
  properties: Property[];

  @OneToOne(() => User, { eager: true, nullable: true })
  @JoinColumn({ name: 'userId' })
  user?: User;

  @Column({ nullable: true })
  userId?: number;

   @OneToMany(() => Unit, (unit) => unit.owner)
  units: Unit[];

  @CreateDateColumn({ type: 'timestamp' })
createdAt: Date;

@UpdateDateColumn({ type: 'timestamp' })
updatedAt: Date;

@Column({ type: 'varchar', nullable: true })
profileImage: string | null;


}
