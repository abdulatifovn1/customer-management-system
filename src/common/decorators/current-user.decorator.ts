import { ExecutionContext } from '@nestjs/common/interfaces/index.js'
import { Role } from '../../generated/prisma/enums.js'
import { createParamDecorator } from '@nestjs/common'

export interface ActiveUserData {
    id : number,
    loginId : number,
    role : Role,
    centerId : number | null,
    branchId : number | null,
    activeBranchId : number | null,
    tokenVersion : number
}

export const CurrentUser = createParamDecorator((data : keyof ActiveUserData | undefined, ctx : ExecutionContext) => {
    const req = ctx.switchToHttp().getRequest()
    const user : ActiveUserData | undefined = req.user

    return data ? user?.[data] : user
})