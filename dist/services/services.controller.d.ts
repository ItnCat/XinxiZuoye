import { ServicesService } from './services.service';
import { CreateServiceDto, UpdateServiceDto } from './dto/service.dto';
export declare class ServicesController {
    private readonly servicesService;
    constructor(servicesService: ServicesService);
    findAll(): any;
    findAllAdmin(): any;
    create(dto: CreateServiceDto): any;
    update(id: number, dto: UpdateServiceDto): Promise<any>;
}
