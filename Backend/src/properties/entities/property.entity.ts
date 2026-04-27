import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  OneToMany,
  JoinColumn,DeleteDateColumn,
} from 'typeorm';
import { Unit } from 'src/units/entities/unit.entity';
import { Owner } from 'src/owner/entities/owner.entity';
import { Role } from 'src/shared/enums/role.enum';
import { Tenant } from '../../tenant/entities/tenant.entity';
import { Landlord } from '../../landlord/landlord.entity';
import { Amenity } from 'src/amenity/amenity.entity';  
import { Lease } from '../../leases/lease.entity';
import { Admin } from 'src/admin/entities/admin.entity';
import { Sale } from '../../sales/sales.entity';
import { ListingType } from '../../shared/enums/listing-type.enum'; 

@Entity('properties')
export class Property {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  name: string;

  @Column()
  description: string;

  @Column()
  type: string;

  @Column({
  type: 'enum',
  enum: ListingType,
  default: ListingType.BOTH,
})
listingType: ListingType;

  @Column()
  address: string;

@Column({ type: 'int', nullable: true })
yearBuilt?: number;

  @Column({ type: 'int', default: 6 })
  minLeaseTerm: number;

    @Column({ type: 'decimal', nullable: true })
  monthlyRent?: number;

  @Column({ type: 'decimal', nullable: true })
  salePrice?: number;

  @Column()
  city: string;

  @Column()
  area: string;

  @Column({ nullable: true })
  googleMapLink: string;

  @Column('int')
  totalUnits: number;
  

  @Column('decimal')
  pricePerUnit: number;

   @Column({ nullable: true, default: 60000 })
  deposit: number;

  @Column('int')
  bedrooms: number;

  @Column('int')
  bathrooms: number;

  @Column('decimal', { nullable: true })
  squareMeters: number;

  @Column('simple-array', { nullable: true })
  amenities: string[]; 

  @Column('simple-array', { nullable: true })
  images: string[];

  @Column({ default: false })
  featured: boolean;

  @Column({ default: 'active' })
  status: string;

  @Column({ default: false })
  payForFeatured: boolean;

  @Column({ default: '30' })
  featuredDuration: string;

  @Column({ type: 'enum', enum: Role, default: Role.OWNER })
  role: Role;

 @Column({ nullable: true })
createdByAdminId: number;

@Column({ nullable: true })
ownerId?: number;


@ManyToOne(() => Admin, admin => admin.properties)
admins: Admin;

  @DeleteDateColumn({ nullable: true })
  deletedAt?: Date;

  @ManyToOne(() => Owner, (owner) => owner.properties, { eager: false })
  @JoinColumn({ name: 'ownerId' })
  owner: Owner;


  @OneToMany(() => Unit, (unit) => unit.property, { cascade: true })
  units: Unit[];

  @OneToMany(() => Tenant, (tenant) => tenant.property)
  tenants: Tenant[];

  @OneToMany(() => Sale, (sale) => sale.property)
 sales: Sale[];

  @Column({ nullable: true })
  landlordId?: number;

  @ManyToOne(() => Landlord, (landlord) => landlord.properties, { eager: false })
  @JoinColumn({ name: 'landlordId' })
  landlord?: Landlord;

  @OneToMany(() => Amenity, (amenity) => amenity.property)
  amenitiesEntities: Amenity[];

  @OneToMany(() => Lease, lease => lease.property)
leases: Lease[];

 @Column({
    type: 'enum',
    enum: ['vacant', 'occupied'],
    default: 'vacant',
  })
  availability: 'vacant' | 'occupied';

}
