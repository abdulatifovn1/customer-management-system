import { Injectable } from '@nestjs/common';
import { randomBytes } from 'crypto';
import { Prisma } from '../../generated/prisma/client.js';

@Injectable()
export class UserCredentialsService {
    generateTemporaryPassword(length: number = 8) {
        const psw_alphabet =
        'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
        const bytes = randomBytes(length);
        const tempPsw = Array.from(bytes)
        .map((byte) => {
            psw_alphabet[byte % psw_alphabet.length];
        })
        .join('');

        return tempPsw;
    }

    async generateLoginId(tx : Prisma.TransactionClient) {
        const [{nextval}] = await tx.$queryRaw<[{nextval: BigInt}]>`SELECT nextval('global_login_id_seq')`
        return Number(nextval)
    }

    async generateUserCredentials(tx : Prisma.TransactionClient) {
        const login_id = this.generateLoginId(tx)
        const temp_psw = this.generateTemporaryPassword()
        return {login_id, temp_psw}
    }
}

