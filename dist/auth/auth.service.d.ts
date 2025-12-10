import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import { RegisterDto, LoginDto } from './dto/auth.dto';
export declare class AuthService {
    private prisma;
    private jwtService;
    private config;
    constructor(prisma: PrismaService, jwtService: JwtService, config: ConfigService);
    register(dto: RegisterDto): Promise<{
        user: any;
        token: string;
    }>;
    validateUser(email: string, password: string): Promise<any>;
    login(dto: LoginDto): Promise<{
        user: any;
        token: string;
    }>;
    private signToken;
}
