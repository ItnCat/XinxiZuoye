import { PrismaService } from '../prisma/prisma.service';
import { CreateSubscriptionDto } from './dto/create-subscription.dto';
import { UpdateSubscriptionDto } from './dto/update-subscription.dto';
import { CancelSubscriptionDto } from './dto/cancel-subscription.dto';
import { NotificationsService } from '../notifications/notifications.service';
export declare class SubscriptionsService {
    private prisma;
    private notifications;
    constructor(prisma: PrismaService, notifications: NotificationsService);
    private computeNextBillingDate;
    create(userId: number, dto: CreateSubscriptionDto): Promise<any>;
    findAllForUser(userId: number): any;
    findAllAdmin(): any;
    update(userId: number, id: number, dto: UpdateSubscriptionDto): Promise<any>;
    cancel(userId: number, id: number, dto: CancelSubscriptionDto): Promise<any>;
    private performMockPayment;
    renewalJob(): Promise<void>;
    reminderJob(): Promise<void>;
}
