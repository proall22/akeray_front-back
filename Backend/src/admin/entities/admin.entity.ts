import { Column, Entity, PrimaryGeneratedColumn ,OneToMany} from 'typeorm';
import { Property } from 'src/properties/entities/property.entity';

@Entity('admins')
export class Admin {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  firstname: string;

  @Column()
  lastname: string;

  @Column({ unique: true })
  email: string;

  @Column()
  password: string;

  @Column({ nullable: true })
  phone?: string;

  @Column({ nullable: true })
  address?: string;

  @Column({ nullable: true })
  city?: string;

  @Column({ nullable: true })
  bio?: string;

  @Column({ nullable: true })
  department?: string;

  @Column({ nullable: true })
  employeeId?: string;

  @Column({ nullable: true })
  profileImage?: string;

  @Column({ nullable: true })
  refreshToken?: string;

  @OneToMany(() => Property, property => property.admins)
properties: Property[];

  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  createdAt: Date;

  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP', onUpdate: 'CURRENT_TIMESTAMP' })
  updatedAt: Date;
}
