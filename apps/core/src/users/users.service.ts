import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { randomUUID } from 'node:crypto';
import { Repository } from 'typeorm';
import { User } from '../database/entities/user.entity';
import { UpdateUserDto } from './dto/update-user.dto';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
  ) {}

  async requireAdmin(actorId: string): Promise<void> {
    const actor = await this.findOne(actorId);
    if (actor.role !== 'Admin')
      throw new ForbiddenException('Admin role required');
  }

  create(): Promise<User> {
    return this.users.save(
      this.users.create({
        id: randomUUID(),
        role: 'User',
        disabled: false,
        createdById: null,
        updatedById: null,
      }),
    );
  }

  findAll(): Promise<User[]> {
    return this.users.find({ order: { createdAt: 'DESC' }, take: 50 });
  }

  async findOne(id: string): Promise<User> {
    const user = await this.users.findOneBy({ id });
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async update(id: string, dto: UpdateUserDto): Promise<User> {
    const user = await this.findOne(id);
    user.disabled = dto.disabled;
    return this.users.save(user);
  }

  async remove(id: string): Promise<void> {
    const user = await this.findOne(id);
    try {
      await this.users.remove(user);
    } catch (error) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === '23503'
      ) {
        throw new ConflictException('User is referenced by other records');
      }
      throw error;
    }
  }
}
