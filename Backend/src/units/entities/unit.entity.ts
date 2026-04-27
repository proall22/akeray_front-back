import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  OneToMany,
  JoinColumn,
  Unique,DeleteDateColumn
} from 'typeorm';
import { Property } from 'src/properties/entities/property.entity';
import { Lease } from 'src/leases/lease.entity';
import { Owner } from '../../owner/entities/owner.entity'; 
import { Sale } from '../../sales/sales.entity';

@Entity()
@Unique(['unitNumber', 'property'])
export class Unit {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  unitNumber: string;

 @Column({ type: 'varchar', default: 'rent' }) 
  listingType: string;


  @Column()
  unitType: string;

  @Column({ nullable: true })
  size: number;

  @Column({ nullable: true })
  bedrooms: number;

  @Column({ nullable: true })
  bathrooms: number;

  @Column({ nullable: true })
  monthlyRent: number;

    @Column({ nullable: true })
  salePrice: number;

  @Column({ nullable: true, default: 60000 })
  deposit: number;

  @Column({ nullable: true })
  status: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column('simple-array', { nullable: true })
  images: string[];

  @ManyToOne(() => Property, (property) => property.units, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'propertyId' })
  property: Property;

  @OneToMany(() => Lease, (lease) => lease.unit)
  leases: Lease[];

  @OneToMany(() => Sale, (sale) => sale.unit)
 sales: Sale[];


    @Column({ type: 'date', nullable: false, default: () => 'CURRENT_DATE' })
  availableFrom: string;


  @ManyToOne(() => Owner, (owner) => owner.units, { nullable: true })
@JoinColumn({ name: 'ownerId' })
owner: Owner;

@Column({ nullable: true })
ownerId: number;

  @DeleteDateColumn({ nullable: true })
  deletedAt?: Date; 
  @Column({ type: 'varchar', default: 'vacant' })
   availability: string;


}