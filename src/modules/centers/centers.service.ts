import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { UserCredentialsService } from '../../common/utils/credentials.utils.js';
import { PrismaService } from '../../core/database/prisma.service.js';
import { CreateCenterDto } from './dto/create-center.dto.js';
import * as argon from 'argon2'
import { Role, Status } from '../../generated/prisma/enums.js';
import { UpdateCenterDto } from './dto/update-center.dto.js';

@Injectable()
export class CentersService {
    constructor(
        private userCredentials : UserCredentialsService,
        private prisma : PrismaService,
    ){}

    async createCenter(payload : CreateCenterDto){
        
        const centerName = payload.name.trim()
        const branchName = payload.branchName.trim()
        const branchAddress = payload.branchAddress.trim()
        const ownerName = payload.ownerFullName.trim()
        
        const centerNameExists = await this.prisma.center.findFirst({
            where: { name: centerName, deleted_at: null },
        })
        if (centerNameExists) {
            throw new ConflictException(`Center "${centerName}" already exists`);
        }
        
        try {
            return await this.prisma.$transaction(async tx => {

                const center = await tx.center.create({
                    data : {
                        name : centerName,
                        phone : payload.phone,
                        description : payload.description
                    },
                })

                const branch = await tx.branch.create({
                    data : {
                        center_id : center.id,
                        name : branchName,
                        phone : payload.branchPhone,
                        address : branchAddress
                    }
                })

                const credentials = await this.userCredentials.generateUserCredentials(tx)
                const passwordHash = await argon.hash(credentials.temp_psw)
                const center_owner = await tx.user.create({
                    data : {
                        login_id : credentials.login_id,
                        role : Role.center_owner,
                        password_hash : passwordHash,
                        center_id : center.id,
                        branch_id : null,
                        adminProfile : {
                            create : {
                                center_id : center.id,
                                branch_id : null,
                                fullname : ownerName,
                                phone : payload.ownerPhone,
                                telegram : payload.ownerTelegram,
                                gender : payload.ownerGender,
                                email : payload.ownerEmail,
                                birth_date : new Date(payload.ownerBirthDate),
                            }
                        },
                    }, 
                    include : {
                        adminProfile : true
                    }
                })

                return {
                    center,
                    branch,
                    center_owner : {
                        id : center_owner.id,
                        login_id : center_owner.login_id,
                        password : credentials.temp_psw,
                        role : center_owner.role,
                    },
                    ownerProfile : center_owner.adminProfile
                }
            })
        } catch (error : any) {
            throw new BadRequestException(error.message)
        }
    }

    async getAllCenters(){
        return await this.prisma.center.findMany({
            include : {
                branches : {
                    where : {deleted_at : null},
                    orderBy : {created_at : 'desc'},
                },
                _count : {
                    select : {
                        users : {where : {deleted_at : null}},
                        courses : {where : {deleted_at : null}},
                    }
                } 
            }
        })
    }

    async getOneCenter(centerId : number){
        const center = await this.prisma.center.findFirst({
            where : {id : centerId},
            include : {
                branches : {
                    where : {deleted_at : null},
                    orderBy : {created_at : 'desc'},
                },
                _count : {
                    select : {
                        users : {where : {deleted_at : null}},
                        courses : {where : {deleted_at : null}},
                    }
                }
            },
        })

        if (!center){
            throw new NotFoundException(`Center ${centerId} id not found`)
        }

        return center
    }

    async updateCenter(centerId : number, payload : UpdateCenterDto){
        const CenterExists = await this.prisma.center.findFirst({
            where : {
                id : centerId,
                deleted_at :null,
            }
        })

        if (!CenterExists){
            throw new NotFoundException(`Center ${centerId} not found!`)
        }

        try {
            const name = payload.name ? payload.name.trim() : undefined
            const description = payload.description ? payload.description.trim() : undefined
            return await this.prisma.center.update({
                where : {
                    id : centerId,
                },
                data : {
                    name : name,
                    phone : payload.phone,
                    description : description,
                    logo : payload.logo
                }
            })
        } catch (error : any) {
            throw new ConflictException(error.message)
        }
    }

    async deleteCenter(centerId : number){
        const CenterExists = await this.prisma.center.findFirst({
            where : {
                id : centerId,
                deleted_at :null,
            }
        })

        if (!CenterExists){
            throw new NotFoundException(`Center ${centerId} not found!`)
        }

        const now = new Date()

        await this.prisma.$transaction([
            this.prisma.center.update({
                where : {id : centerId},
                data : {
                    deleted_at : now,
                    status : Status.deleted,
                }
            }),

            this.prisma.branch.updateMany({
                where : {center_id : centerId, deleted_at : null},
                data : {
                    deleted_at : now,
                    status : Status.deleted,
                }
            }),

            this.prisma.user.updateMany({
                where : {center_id :  centerId, deleted_at : null},
                data : {
                    deleted_at : now,
                    status : Status.deleted,
                    token_version : {increment: 1}
                }
            })
        ])

        return { message: `Center ${centerId} deleted successfully` };
    }
}
