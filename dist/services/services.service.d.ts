import { PrismaService } from '../prisma/prisma.service';
import { CreateServiceDto, UpdateServiceDto } from './dto/service.dto';
export declare class ServicesService {
    private prisma;
    constructor(prisma: PrismaService);
    create(dto: CreateServiceDto): any;
    findAll(): any;
    findAllAdmin(): any;
    update(id: number, dto: UpdateServiceDto): Promise<any>;
}
