import {
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpException,
  Param,
  ParseUUIDPipe,
  Post,
  Req,
  Res,
  StreamableFile,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBody,
  ApiConsumes,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { Response } from 'express';
import { AccessGuard, type AuthenticatedRequest } from '../auth/access.guard';
import { AssetResponseDto } from '../http/response.dto';
import { AssetsService, type AssetView } from './assets.service';

@ApiTags('assets')
@Controller('assets')
@UseGuards(AccessGuard)
export class AssetsController {
  constructor(private readonly assets: AssetsService) {}

  @Post()
  @UseInterceptors(FileInterceptor('file'))
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file'],
      properties: { file: { type: 'string', format: 'binary' } },
    },
  })
  @ApiCreatedResponse({ type: AssetResponseDto })
  upload(
    @UploadedFile() file: Express.Multer.File | undefined,
    @Req() request: AuthenticatedRequest,
  ): Promise<AssetView> {
    return this.assets.upload(file, request.authUser!.userId);
  }

  @Get(':id')
  @ApiOkResponse({ type: AssetResponseDto })
  getMetadata(
    @Param('id', ParseUUIDPipe) id: string,
    @Req() request: AuthenticatedRequest,
  ): Promise<AssetView> {
    return this.assets.getMetadata(id, request.authUser!.userId);
  }

  @Get(':id/file')
  async getFile(
    @Param('id', ParseUUIDPipe) id: string,
    @Req() request: AuthenticatedRequest,
    @Res({ passthrough: true }) response: Response,
  ): Promise<StreamableFile> {
    response.setHeader('Cache-Control', 'no-store');
    const result = await this.assets.getFile(
      id,
      request.authUser!.userId,
      request.header('range'),
    );
    response.setHeader('Accept-Ranges', 'bytes');
    if (!result.file) {
      response.setHeader('Content-Range', `bytes */${result.size}`);
      throw new HttpException('Requested range not satisfiable', 416);
    }
    if (result.start !== undefined && result.end !== undefined) {
      response.status(206);
      response.setHeader(
        'Content-Range',
        `bytes ${result.start}-${result.end}/${result.size}`,
      );
    }
    return result.file;
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiNoContentResponse()
  remove(
    @Param('id', ParseUUIDPipe) id: string,
    @Req() request: AuthenticatedRequest,
  ): Promise<void> {
    return this.assets.remove(id, request.authUser!.userId);
  }
}
