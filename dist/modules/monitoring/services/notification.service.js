"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "NotificationService", {
    enumerable: true,
    get: function() {
        return NotificationService;
    }
});
const _common = require("@nestjs/common");
const _prismaservice = require("../../../shared/prisma/prisma.service");
function _ts_decorate(decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") {
        r = Reflect.decorate(decorators, target, key, desc);
    } else {
        for(var i = decorators.length - 1; i >= 0; i--){
            if (d = decorators[i]) {
                r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
            }
        }
    }
    return c > 3 && r && Object.defineProperty(target, key, r), r;
}
function _ts_metadata(metadataKey, metadataValue) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") {
        return Reflect.metadata(metadataKey, metadataValue);
    }
}
let NotificationService = class NotificationService {
    async create(userId, websiteId, scanId, input) {
        await this.prisma.notification.create({
            data: {
                userId,
                websiteId,
                scanId,
                type: input.type,
                severity: input.severity,
                title: input.title,
                message: input.message
            }
        });
    }
    async list(userId, unreadOnly = false) {
        const rows = await this.prisma.notification.findMany({
            where: {
                userId,
                ...unreadOnly ? {
                    read: false
                } : {}
            },
            orderBy: {
                createdAt: 'desc'
            },
            take: 100
        });
        return rows;
    }
    async unreadCount(userId) {
        return this.prisma.notification.count({
            where: {
                userId,
                read: false
            }
        });
    }
    async markRead(userId, id) {
        await this.prisma.notification.updateMany({
            where: {
                id,
                userId
            },
            data: {
                read: true
            }
        });
    }
    async markAllRead(userId) {
        await this.prisma.notification.updateMany({
            where: {
                userId,
                read: false
            },
            data: {
                read: true
            }
        });
    }
    constructor(prisma){
        this.prisma = prisma;
    }
};
NotificationService = _ts_decorate([
    (0, _common.Injectable)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _prismaservice.PrismaService === "undefined" ? Object : _prismaservice.PrismaService
    ])
], NotificationService);

//# sourceMappingURL=notification.service.js.map