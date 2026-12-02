import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ChatParticipant } from '../database/entities/chat-participant.entity';
import { Chat } from '../database/entities/chat.entity';
import { MessageAsset } from '../database/entities/message-asset.entity';
import { Message } from '../database/entities/message.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Chat, ChatParticipant, Message, MessageAsset]),
  ],
  exports: [TypeOrmModule],
})
export class ChatsModule {}
