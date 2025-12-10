import { PrismaService } from '../prisma/prisma.service';
export declare class UsersService {
    private prisma;
    constructor(prisma: PrismaService);
    findAll(): any;
    findById(id: number): any;
    ensureAdminSeed(): Promise<void>;
}
