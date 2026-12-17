import { Injectable } from '@nestjs/common';
import { randomInt } from 'crypto';
import { Prisma } from '../../generated/prisma/client.js';
import * as argon from 'argon2'

@Injectable()
export class UserCredentialsService {
    generateTemporaryPassword(length: number = 8) {
        const psw_alphabet =
        'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
        
        return Array.from({ length }, () => {
            const index = randomInt(0, psw_alphabet.length);
            return psw_alphabet[index]
        }).join('');
    }

    async generateLoginId(tx : Prisma.TransactionClient) {
        const [{nextval}] = await tx.$queryRaw<[{nextval: BigInt}]>`SELECT nextval('global_login_id_seq')`
        return Number(nextval)
    }

    async generateUserCredentials(tx : Prisma.TransactionClient) {
        const login_id = await this.generateLoginId(tx)
        const temp_psw = this.generateTemporaryPassword()
        const passwordHash = await argon.hash(temp_psw)
        return {login_id, temp_psw, passwordHash}
    }
}

