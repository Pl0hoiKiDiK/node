import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { randomUUID } from 'node:crypto';
import { Repository } from 'typeorm';
import { Profile } from '../database/entities/profile.entity';
import { User } from '../database/entities/user.entity';
import { CreateProfileDto } from './dto/create-profile.dto';

@Injectable()
export class ProfilesService {
  constructor(
    @InjectRepository(Profile) private readonly profiles: Repository<Profile>,
    @InjectRepository(User) private readonly users: Repository<User>,
  ) {}

  async create(dto: CreateProfileDto): Promise<Profile> {
    const user = await this.users.findOneBy({ id: dto.userId });
    if (!user) throw new NotFoundException('User not found');
    if (await this.profiles.existsBy({ username: dto.username })) {
      throw new ConflictException('Username already exists');
    }

    const profile = this.profiles.create({
      id: randomUUID(),
      userId: user.id,
      createdById: user.id,
      updatedById: null,
      username: dto.username,
      displayName: dto.displayName,
      birthday: dto.birthday,
      bio: dto.bio ?? null,
      avatarUrl: dto.avatarUrl ?? null,
      isPublic: dto.isPublic ?? true,
      deleted: false,
    });
    try {
      return await this.profiles.save(profile);
    } catch (error) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === '23505'
      ) {
        throw new ConflictException('Username already exists');
      }
      throw error;
    }
  }

  async findOne(id: string): Promise<Profile> {
    const profile = await this.profiles.findOneBy({ id, deleted: false });
    if (!profile) throw new NotFoundException('Profile not found');
    return profile;
  }
}
