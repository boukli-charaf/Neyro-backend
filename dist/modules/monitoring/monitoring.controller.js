"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "MonitoringController", {
    enumerable: true,
    get: function() {
        return MonitoringController;
    }
});
const _common = require("@nestjs/common");
const _prismaservice = require("../../shared/prisma/prisma.service");
const _requireauthdecorator = require("../../shared/decorators/require-auth.decorator");
const _currentuserdecorator = require("../../shared/decorators/current-user.decorator");
const _snapshotservice = require("./services/snapshot.service");
const _notificationservice = require("./services/notification.service");
const _monitoringservice = require("./services/monitoring.service");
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
function _ts_param(paramIndex, decorator) {
    return function(target, key) {
        decorator(target, key, paramIndex);
    };
}
let MonitoringController = class MonitoringController {
    async resolveOwned(hostname, userId) {
        const normalized = hostname.trim().toLowerCase().replace(/\/+$/, '');
        const candidates = [
            normalized
        ];
        if (normalized.startsWith('www.')) candidates.push(normalized.slice(4));
        else candidates.push(`www.${normalized}`);
        for (const domain of candidates){
            const website = await this.prisma.website.findUnique({
                where: {
                    domain
                }
            });
            if (website) {
                if (website.ownerId !== userId) throw new _common.ForbiddenException();
                return website;
            }
        }
        throw new _common.NotFoundException(`Website '${hostname}' not found`);
    }
    async loadSnapshots(websiteId) {
        const rows = await this.prisma.scanSnapshot.findMany({
            where: {
                websiteId
            },
            orderBy: {
                createdAt: 'desc'
            },
            take: 60
        });
        return rows.map((r)=>r.data);
    }
    async changes(userId, hostname) {
        const website = await this.resolveOwned(hostname, userId);
        await this.monitoring.ensureSnapshots(website.id);
        const snaps = await this.loadSnapshots(website.id);
        const diffs = [];
        for(let i = 0; i < snaps.length - 1; i++){
            const curr = snaps[i];
            const prev = snaps[i + 1];
            diffs.push({
                ...this.snapshots.computeDiff(prev, curr),
                createdAt: curr.createdAt
            });
        }
        return {
            changes: diffs
        };
    }
    async timeline(userId, hostname) {
        const website = await this.resolveOwned(hostname, userId);
        await this.monitoring.ensureSnapshots(website.id);
        const snaps = await this.loadSnapshots(website.id);
        return {
            timeline: snaps.map((s)=>({
                    scanId: s.scanId,
                    createdAt: s.createdAt,
                    score: s.scores.overall,
                    grade: s.scores.grade,
                    consentVerdict: s.consentVerdict
                }))
        };
    }
    async trends(userId, hostname) {
        const website = await this.resolveOwned(hostname, userId);
        await this.monitoring.ensureSnapshots(website.id);
        const snaps = await this.loadSnapshots(website.id);
        const series = snaps.slice().reverse().map((s)=>({
                scanId: s.scanId,
                createdAt: s.createdAt,
                overall: s.scores.overall,
                consent: s.consentVerdict,
                trustFound: Object.values(s.trust).filter(Boolean).length,
                seoScore: s.seo?.score ?? null
            }));
        return {
            series
        };
    }
    async listNotifications(userId, unread) {
        const rows = await this.notifications.list(userId, unread === 'true');
        return {
            notifications: rows,
            unreadCount: await this.notifications.unreadCount(userId)
        };
    }
    async markRead(userId, id) {
        await this.notifications.markRead(userId, id);
        return {
            success: true
        };
    }
    async markAllRead(userId) {
        await this.notifications.markAllRead(userId);
        return {
            success: true
        };
    }
    async setSchedule(userId, hostname, body) {
        const website = await this.resolveOwned(hostname, userId);
        const frequency = (body.frequency ?? 'OFF').toUpperCase();
        if (![
            'OFF',
            'DAILY',
            'WEEKLY'
        ].includes(frequency)) {
            throw new _common.NotFoundException('Invalid frequency');
        }
        await this.prisma.website.update({
            where: {
                id: website.id
            },
            data: {
                scanFrequency: frequency
            }
        });
        return {
            success: true,
            frequency
        };
    }
    constructor(prisma, snapshots, notifications, monitoring){
        this.prisma = prisma;
        this.snapshots = snapshots;
        this.notifications = notifications;
        this.monitoring = monitoring;
    }
};
_ts_decorate([
    (0, _common.Get)('websites/:hostname/changes'),
    (0, _requireauthdecorator.RequireAuth)(),
    _ts_param(0, (0, _currentuserdecorator.CurrentUser)('id')),
    _ts_param(1, (0, _common.Param)('hostname')),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String,
        String
    ]),
    _ts_metadata("design:returntype", Promise)
], MonitoringController.prototype, "changes", null);
_ts_decorate([
    (0, _common.Get)('websites/:hostname/timeline'),
    (0, _requireauthdecorator.RequireAuth)(),
    _ts_param(0, (0, _currentuserdecorator.CurrentUser)('id')),
    _ts_param(1, (0, _common.Param)('hostname')),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String,
        String
    ]),
    _ts_metadata("design:returntype", Promise)
], MonitoringController.prototype, "timeline", null);
_ts_decorate([
    (0, _common.Get)('websites/:hostname/trends'),
    (0, _requireauthdecorator.RequireAuth)(),
    _ts_param(0, (0, _currentuserdecorator.CurrentUser)('id')),
    _ts_param(1, (0, _common.Param)('hostname')),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String,
        String
    ]),
    _ts_metadata("design:returntype", Promise)
], MonitoringController.prototype, "trends", null);
_ts_decorate([
    (0, _common.Get)('notifications'),
    (0, _requireauthdecorator.RequireAuth)(),
    _ts_param(0, (0, _currentuserdecorator.CurrentUser)('id')),
    _ts_param(1, (0, _common.Query)('unread')),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String,
        String
    ]),
    _ts_metadata("design:returntype", Promise)
], MonitoringController.prototype, "listNotifications", null);
_ts_decorate([
    (0, _common.Post)('notifications/:id/read'),
    (0, _requireauthdecorator.RequireAuth)(),
    _ts_param(0, (0, _currentuserdecorator.CurrentUser)('id')),
    _ts_param(1, (0, _common.Param)('id')),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String,
        String
    ]),
    _ts_metadata("design:returntype", Promise)
], MonitoringController.prototype, "markRead", null);
_ts_decorate([
    (0, _common.Post)('notifications/read-all'),
    (0, _requireauthdecorator.RequireAuth)(),
    _ts_param(0, (0, _currentuserdecorator.CurrentUser)('id')),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String
    ]),
    _ts_metadata("design:returntype", Promise)
], MonitoringController.prototype, "markAllRead", null);
_ts_decorate([
    (0, _common.Put)('websites/:hostname/schedule'),
    (0, _requireauthdecorator.RequireAuth)(),
    _ts_param(0, (0, _currentuserdecorator.CurrentUser)('id')),
    _ts_param(1, (0, _common.Param)('hostname')),
    _ts_param(2, (0, _common.Body)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String,
        String,
        Object
    ]),
    _ts_metadata("design:returntype", Promise)
], MonitoringController.prototype, "setSchedule", null);
MonitoringController = _ts_decorate([
    (0, _common.Controller)({
        path: 'dashboard',
        version: '1'
    }),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _prismaservice.PrismaService === "undefined" ? Object : _prismaservice.PrismaService,
        typeof _snapshotservice.SnapshotService === "undefined" ? Object : _snapshotservice.SnapshotService,
        typeof _notificationservice.NotificationService === "undefined" ? Object : _notificationservice.NotificationService,
        typeof _monitoringservice.MonitoringService === "undefined" ? Object : _monitoringservice.MonitoringService
    ])
], MonitoringController);

//# sourceMappingURL=monitoring.controller.js.map