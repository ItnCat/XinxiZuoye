import { SubscriptionsService } from './subscriptions.service';
import { CreateSubscriptionDto } from './dto/create-subscription.dto';
import { UpdateSubscriptionDto } from './dto/update-subscription.dto';
import { CancelSubscriptionDto } from './dto/cancel-subscription.dto';
export declare class SubscriptionsController {
    private readonly subscriptionsService;
    constructor(subscriptionsService: SubscriptionsService);
    findMine(req: any): any;
    findAllAdmin(): any;
    create(req: any, dto: CreateSubscriptionDto): Promise<any>;
    update(req: any, id: number, dto: UpdateSubscriptionDto): Promise<any>;
    cancel(req: any, id: number, dto: CancelSubscriptionDto): Promise<any>;
}
