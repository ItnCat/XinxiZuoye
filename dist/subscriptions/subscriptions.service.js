"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.SubscriptionsService = void 0;
const common_1 = require("@nestjs/common");
const client_1 = require("@prisma/client");
const prisma_service_1 = require("../prisma/prisma.service");
const notifications_service_1 = require("../notifications/notifications.service");
const schedule_1 = require("@nestjs/schedule");
let SubscriptionsService = class SubscriptionsService {
    prisma;
    notifications;
    constructor(prisma, notifications) {
        this.prisma = prisma;
        this.notifications = notifications;
    }
    computeNextBillingDate(billingCycle, intervalDays, from) {
        const base = from ? new Date(from) : new Date();
        switch (billingCycle) {
            case client_1.BillingCycle.MONTHLY:
                base.setMonth(base.getMonth() + 1);
                break;
            case client_1.BillingCycle.QUARTERLY:
                base.setMonth(base.getMonth() + 3);
                break;
            case client_1.BillingCycle.YEARLY:
                base.setFullYear(base.getFullYear() + 1);
                break;
            case client_1.BillingCycle.CUSTOM:
                base.setDate(base.getDate() + (intervalDays ?? 30));
                break;
            default:
                base.setMonth(base.getMonth() + 1);
        }
        return base;
    }
    async create(userId, dto) {
        const service = await this.prisma.service.findUnique({
            where: { id: dto.serviceId },
        });
        if (!service || service.status !== 'ACTIVE') {
            throw new common_1.NotFoundException('Service not found or inactive');
        }
        const start = new Date();
        const trialEnd = service.trialDays && service.trialDays > 0
            ? new Date(start.getTime() + service.trialDays * 24 * 60 * 60 * 1000)
            : null;
        const nextBillingAt = trialEnd
            ? trialEnd
            : this.computeNextBillingDate(service.billingCycle, service.intervalDays, start);
        return this.prisma.userSubscription.create({
            data: {
                userId,
                serviceId: dto.serviceId,
                autoRenew: dto.autoRenew ?? service.autoRenewSupported,
                cancelAtPeriodEnd: dto.cancelAtPeriodEnd ?? false,
                paymentMethodId: dto.paymentMethodId,
                status: trialEnd ? client_1.SubscriptionStatus.TRIALING : client_1.SubscriptionStatus.ACTIVE,
                startAt: start,
                trialEndAt: trialEnd ?? undefined,
                nextBillingAt,
            },
        });
    }
    findAllForUser(userId) {
        return this.prisma.userSubscription.findMany({
            where: { userId },
            include: { service: true },
            orderBy: { createdAt: 'desc' },
        });
    }
    findAllAdmin() {
        return this.prisma.userSubscription.findMany({
            include: { service: true, user: true },
            orderBy: { createdAt: 'desc' },
        });
    }
    async update(userId, id, dto) {
        const sub = await this.prisma.userSubscription.findUnique({ where: { id } });
        if (!sub || sub.userId !== userId) {
            throw new common_1.NotFoundException('Subscription not found');
        }
        return this.prisma.userSubscription.update({
            where: { id },
            data: dto,
        });
    }
    async cancel(userId, id, dto) {
        const sub = await this.prisma.userSubscription.findUnique({ where: { id } });
        if (!sub || sub.userId !== userId) {
            throw new common_1.NotFoundException('Subscription not found');
        }
        if (dto.immediate) {
            return this.prisma.userSubscription.update({
                where: { id },
                data: {
                    status: client_1.SubscriptionStatus.CANCELED,
                    endAt: new Date(),
                    autoRenew: false,
                },
            });
        }
        return this.prisma.userSubscription.update({
            where: { id },
            data: { cancelAtPeriodEnd: true, autoRenew: false },
        });
    }
    async performMockPayment(subId) {
        await new Promise((r) => setTimeout(r, 50));
        await this.notifications.createReminder((await this.prisma.userSubscription.findUnique({ where: { id: subId } }))
            ?.userId ?? 0, client_1.NotificationType.RENEW_SUCCESS, { subscriptionId: subId });
    }
    async renewalJob() {
        const now = new Date();
        const dueSubs = await this.prisma.userSubscription.findMany({
            where: {
                autoRenew: true,
                status: client_1.SubscriptionStatus.ACTIVE,
                nextBillingAt: { lte: now },
            },
            include: { service: true },
        });
        for (const sub of dueSubs) {
            const next = this.computeNextBillingDate(sub.service.billingCycle, sub.service.intervalDays, sub.nextBillingAt ?? now);
            await this.prisma.$transaction(async (tx) => {
                await tx.invoice.create({
                    data: {
                        userSubscriptionId: sub.id,
                        amount: sub.service.price,
                        currency: sub.service.currency,
                        billingPeriodStart: sub.nextBillingAt ?? now,
                        billingPeriodEnd: next,
                        status: 'PAID',
                        paymentAttempts: 1,
                        lastAttemptAt: new Date(),
                    },
                });
                await tx.userSubscription.update({
                    where: { id: sub.id },
                    data: {
                        nextBillingAt: next,
                        lastPaymentStatus: client_1.PaymentStatus.SUCCESS,
                        status: client_1.SubscriptionStatus.ACTIVE,
                    },
                });
            });
            await this.performMockPayment(sub.id);
        }
    }
    async reminderJob() {
        const now = new Date();
        const soon = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);
        const subs = await this.prisma.userSubscription.findMany({
            where: {
                status: client_1.SubscriptionStatus.ACTIVE,
                nextBillingAt: { gte: now, lte: soon },
            },
            select: { id: true, userId: true, nextBillingAt: true },
        });
        for (const sub of subs) {
            await this.notifications.createReminder(sub.userId, client_1.NotificationType.EXPIRY_REMINDER, { subscriptionId: sub.id, nextBillingAt: sub.nextBillingAt });
        }
    }
};
exports.SubscriptionsService = SubscriptionsService;
__decorate([
    (0, schedule_1.Cron)(schedule_1.CronExpression.EVERY_5_MINUTES),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], SubscriptionsService.prototype, "renewalJob", null);
__decorate([
    (0, schedule_1.Cron)(schedule_1.CronExpression.EVERY_DAY_AT_9AM),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], SubscriptionsService.prototype, "reminderJob", null);
exports.SubscriptionsService = SubscriptionsService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        notifications_service_1.NotificationsService])
], SubscriptionsService);
//# sourceMappingURL=subscriptions.service.js.map