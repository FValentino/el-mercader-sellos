
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from "typeorm";

import { UserRole } from "./user-role";

@Entity({
  name: "profiles",
  schema: "public",
})
export class Profile {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({
    type: "text",
    unique: true,
  })
  email!: string;

  @Column({
    name: "password_hash",
    type: "text",
    select: false,
  })
  passwordHash!: string;

  @Column({
    type: "text",
  })
  name!: string;

  @Column({
    type: "enum",
    enum: UserRole,
    enumName: "user_role",
  })
  role!: UserRole;

  @Column({
    name: "library_id",
    type: "uuid",
    nullable: true,
  })
  libraryId!: string | null;

  @Column({
    type: "text",
    nullable: true,
  })
  phone!: string | null;

  @Column({
    name: "is_active",
    type: "boolean",
    default: true,
  })
  isActive!: boolean;

  @Column({
    name: "session_version",
    type: "integer",
    default: 1,
  })
  sessionVersion!: number;

  @CreateDateColumn({
    name: "created_at",
    type: "timestamptz",
  })
  createdAt!: Date;

  @UpdateDateColumn({
    name: "updated_at",
    type: "timestamptz",
  })
  updatedAt!: Date;
}
