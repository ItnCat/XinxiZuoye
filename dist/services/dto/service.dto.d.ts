import { BillingCycle, ServiceStatus } from '@prisma/client';
export declare class CreateServiceDto {
    name: string;
    description?: string;
    billingCycle: BillingCycle;
    intervalDays?: number;
    price: number;
    currency?: string;
    trialDays?: number;
    autoRenewSupported?: boolean;
    maxDevices?: number;
}
export declare class UpdateServiceDto extends CreateServiceDto {
    status?: ServiceStatus;
}
