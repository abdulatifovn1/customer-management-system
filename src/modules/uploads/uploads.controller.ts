import { BadRequestException, Controller, Post, UploadedFile, UseInterceptors } from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import { diskStorage } from 'multer'
import { extname, join } from 'path';
import { randomUUID } from 'crypto';
import { FileInterceptor } from '@nestjs/platform-express';
import { mkdirSync } from 'fs';


const UPLOAD_DIR = join(process.cwd(), 'uploads');
const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg', 'image/svg'];

@ApiTags('Uploads')
@ApiBearerAuth()
@Controller('uploads')
export class UploadsController {
    
    @Post('image')
    @ApiOperation({ summary: `Allowed roles✅: All authenticated users` })
    @ApiConsumes('multipart/form-data')
    @ApiBody({
        schema : {
            type : 'object',
            required : ['file'],
            properties : {
                file : {
                    type : 'string',
                    format : 'binary'
                }
            }
        }
    })
    @UseInterceptors(
        FileInterceptor('file', {
            storage: diskStorage({
                destination: (_req, _file, cb) => {
                    mkdirSync(UPLOAD_DIR, { recursive: true });
                    cb(null, UPLOAD_DIR);
                },
                filename: (_req, file, cb) => {
                    const ext = extname(file.originalname).toLowerCase();
                    cb(null, `${Date.now()}-${randomUUID()}${ext}`);
                },
            }),
            limits: { fileSize: 10 * 1024 * 1024 },
            fileFilter: (_req, file, cb) => {
                if (!ALLOWED_MIME_TYPES.includes(file.mimetype.toLowerCase())) {
                return cb(
                    new BadRequestException('Only JPEG, PNG, and WEBP images are allowed'),
                    false,
                );
                }
                cb(null, true);
            },
            }),
    )
    uploadFile(@UploadedFile() file : Express.Multer.File){
        if (!file){
            throw new BadRequestException("Image file is mandatory!")
        }
        return {
            url : `/uploads/${file.filename}`,
            filename : file.filename,
            mimetype : file.mimetype,
            size : file.size,
        }
    }
}
