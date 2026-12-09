import { Injectable, Logger, OnModuleInit } from "@nestjs/common";
import { PrismaService } from "../database/prisma.service.js";
import * as argon from 'argon2'
import { UserCredentialsService } from "../../common/utils/credentials.utils.js";

@Injectable()
export class UserSeederService implements OnModuleInit {
    private readonly logger = new Logger(UserSeederService.name)
    constructor(
        private prisma : PrismaService,
        private credentials : UserCredentialsService
    ){}

    async onModuleInit() {
        try {

            const superAdminExists = await this.prisma.user.findFirst({
                where: {
                    role: 'superadmin',
                    deleted_at: null,
                },
                select: {
                    id:true,
                    login_id:true
                }
            })

            if (superAdminExists){
                this.logger.log(`✅ Superadmin already exists (login_id: ${superAdminExists.login_id})`)
                return
            }

                const password = process.env.SUPERADMIN_PSW || "123456"
                const hashPassword = await argon.hash(password)

                const superadmin = this.prisma.$transaction(async tx => {
                    const login_id = await this.credentials.generateLoginId(tx)

                    return tx.user.create({
                        data: {
                            login_id,
                            role: "superadmin",
                            branch_id: null,
                            center_id: null,
                            password_hash: hashPassword
                        },
                        select: {login_id: true}
                    })
                });     
                
                this.logger.log(`✅ Superadmin created (login_id: ${(await superadmin).login_id})`)
        } catch (error) {
            this.logger.error('❌',error)
            throw error
        }
    }
}