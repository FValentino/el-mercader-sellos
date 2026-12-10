
import { Repository } from "typeorm";

import { getDataSource } from "@/shared/backend/database";

import { Profile } from "./profile.entity";
import { UserRole } from "./user-role";

// ============================================================
// INPUTS
// ============================================================

export interface CreateProfileInput {
  email: string;
  passwordHash: string;
  name: string;
  role: UserRole;
  libraryId?: string | null;
  phone?: string | null;
}

export type UpdateProfileInput = Partial<
  Pick<
    Profile,
    | "email"
    | "passwordHash"
    | "name"
    | "role"
    | "libraryId"
    | "phone"
    | "isActive"
  >
>;

// ============================================================
// REPOSITORY
// ============================================================

export class ProfileRepository {
  constructor(
    private readonly repository: Repository<Profile>,
  ) {}

  // ----------------------------------------------------------
  // FIND
  // ----------------------------------------------------------

  async findById(id: string): Promise<Profile | null> {
    return this.repository.findOne({
      where: { id },
    });
  }

  async findByEmail(email: string): Promise<Profile | null> {
    return this.repository.findOne({
      where: {
        email: this.normalizeEmail(email),
      },
    });
  }

  async findByEmailForAuthentication(
    email: string,
  ): Promise<Profile | null> {
    return this.repository
      .createQueryBuilder("profile")
      .addSelect("profile.passwordHash")
      .where("profile.email = :email", {
        email: this.normalizeEmail(email),
      })
      .getOne();
  }

  // ----------------------------------------------------------
  // EXISTS
  // ----------------------------------------------------------

  async existsByEmail(email: string): Promise<boolean> {
    return this.repository.exists({
      where: {
        email: this.normalizeEmail(email),
      },
    });
  }

  // ----------------------------------------------------------
  // CREATE
  // ----------------------------------------------------------

  async create(input: CreateProfileInput): Promise<Profile> {
    const profile = this.repository.create({
      ...input,
      email: this.normalizeEmail(input.email),
      libraryId: input.libraryId ?? null,
      phone: input.phone ?? null,
    });

    return this.repository.save(profile);
  }

  // ----------------------------------------------------------
  // UPDATE
  // ----------------------------------------------------------

  async update(
    id: string,
    input: UpdateProfileInput,
  ): Promise<Profile | null> {
    const profile = await this.findById(id);

    if (!profile) {
      return null;
    }

    this.repository.merge(profile, {
      ...input,
      ...(input.email !== undefined
        ? { email: this.normalizeEmail(input.email) }
        : {}),
    });

    return this.repository.save(profile);
  }

  // ----------------------------------------------------------
  // ACCOUNT STATUS
  // ----------------------------------------------------------

  async deactivate(id: string): Promise<boolean> {
    const result = await this.repository.update(
      { id },
      { isActive: false },
    );

    return (result.affected ?? 0) > 0;
  }

  async activate(id: string): Promise<boolean> {
    const result = await this.repository.update(
      { id },
      { isActive: true },
    );

    return (result.affected ?? 0) > 0;
  }

  // ----------------------------------------------------------
  // SESSION VERSION
  // ----------------------------------------------------------

  async incrementSessionVersion(id: string): Promise<boolean> {
    const result = await this.repository.increment(
      { id },
      "sessionVersion",
      1,
    );

    return (result.affected ?? 0) > 0;
  }

  // ----------------------------------------------------------
  // HELPERS
  // ----------------------------------------------------------

  private normalizeEmail(email: string): string {
    return email.trim().toLowerCase();
  }
}

// ============================================================
// FACTORY
// ============================================================

export async function getProfileRepository(): Promise<ProfileRepository> {
  const dataSource = await getDataSource();

  return new ProfileRepository(
    dataSource.getRepository(Profile),
  );
}
