import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { ValidationPipe } from '@nestjs/common'
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { NestExpressApplication } from '@nestjs/platform-express';
import { join } from 'path';

async function bootstrap() {
    const app = await NestFactory.create<NestExpressApplication>(AppModule)

    app.setGlobalPrefix('api/v1')
    
    app.useGlobalPipes(new ValidationPipe({
        whitelist:true,
        transform:true,
        forbidNonWhitelisted: true
    }))

    const config = new DocumentBuilder()
        .setTitle('Educational Center ERP API')
        .setDescription('Multi-tenant educational center management system')
        .setVersion('1.0')
        .addBearerAuth()
        .build()

    const document = SwaggerModule.createDocument(app, config)
    SwaggerModule.setup('api/docs', app, document,{swaggerOptions: {
        persistAuthorization: true
    }})

    app.useStaticAssets(join(process.cwd(),'uploads'), {prefix : '/uploads/'})

    await app.listen(process.env.PORT || 3000);
}
    await bootstrap();
