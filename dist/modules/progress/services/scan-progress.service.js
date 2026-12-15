"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "ScanProgressService", {
    enumerable: true,
    get: function() {
        return ScanProgressService;
    }
});
const _common = require("@nestjs/common");
const _prismaservice = require("../../../shared/prisma/prisma.service");
const _stageregistry = require("../stage-registry");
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
const TERMINAL = new Set([
    'done',
    'failed',
    'skipped'
]);
let ScanProgressService = class ScanProgressService {
    empty(type) {
        const stages = (0, _stageregistry.registryFor)(type).map((d)=>({
                key: d.key,
                label: d.label,
                section: d.section,
                status: 'pending'
            }));
        return {
            percent: 0,
            currentStage: null,
            startedAt: new Date().toISOString(),
            stages
        };
    }
    async read(scanId) {
        const scan = await this.prisma.scan.findUnique({
            where: {
                id: scanId
            },
            select: {
                progress: true,
                metadata: true
            }
        });
        if (!scan) return null;
        return scan.progress ?? null;
    }
    async write(scanId, data) {
        await this.prisma.scan.update({
            where: {
                id: scanId
            },
            data: {
                progress: data
            }
        });
    }
    /** Recompute percent from stage weights + partial running counts. Monotonic. */ computePercent(data, type) {
        const defs = (0, _stageregistry.registryFor)(type);
        const weightOf = new Map(defs.map((d)=>[
                d.key,
                d.weight
            ]));
        let raw = 0;
        for (const s of data.stages){
            const w = weightOf.get(s.key) ?? 0;
            if (s.status === 'done' || s.status === 'skipped') raw += w;
            else if (s.status === 'running' && s.counts && s.counts.total > 0) {
                raw += w * Math.min(1, s.counts.done / s.counts.total);
            }
        }
        return Math.max(data.percent ?? 0, Math.round(raw));
    }
    async init(scanId, type) {
        try {
            await this.write(scanId, this.empty(type));
        } catch (err) {
            this.logger.debug(`progress init failed ${scanId}: ${err.message}`);
        }
    }
    async start(scanId, key, type) {
        const data = await this.read(scanId);
        if (!data) return;
        const stage = data.stages.find((s)=>s.key === key);
        if (!stage || stage.status === 'done' || stage.status === 'skipped') return;
        stage.status = 'running';
        stage.startedAt = new Date().toISOString();
        data.currentStage = key;
        data.percent = this.computePercent(data, type);
        await this.write(scanId, data);
    }
    async complete(scanId, key, type, opts = {}) {
        const data = await this.read(scanId);
        if (!data) return;
        const stage = data.stages.find((s)=>s.key === key);
        if (!stage) return;
        const startedMs = stage.startedAt ? Date.parse(stage.startedAt) : 0;
        stage.status = 'done';
        stage.finishedAt = new Date().toISOString();
        if (opts.detail !== undefined) stage.detail = opts.detail;
        if (opts.severity !== undefined) stage.severity = opts.severity;
        if (opts.counts) stage.counts = opts.counts;
        data.percent = this.computePercent(data, type);
        this.logger.log(`stage ${key} done in ${startedMs ? Date.now() - startedMs : '?'}ms`);
        await this.write(scanId, data);
    }
    async skip(scanId, key, type, reason) {
        const data = await this.read(scanId);
        if (!data) return;
        const stage = data.stages.find((s)=>s.key === key);
        if (!stage || stage.status === 'done') return;
        stage.status = 'skipped';
        stage.finishedAt = new Date().toISOString();
        stage.detail = reason;
        stage.severity = null;
        data.percent = this.computePercent(data, type);
        await this.write(scanId, data);
    }
    async fail(scanId, key, type, reason) {
        const data = await this.read(scanId);
        if (!data) return;
        const stage = data.stages.find((s)=>s.key === key);
        if (!stage) return;
        stage.status = 'failed';
        stage.finishedAt = new Date().toISOString();
        stage.detail = reason;
        stage.severity = 'bad';
        data.percent = this.computePercent(data, type);
        await this.write(scanId, data);
    }
    async counts(scanId, key, type, done, total) {
        const data = await this.read(scanId);
        if (!data) return;
        const stage = data.stages.find((s)=>s.key === key);
        if (!stage || stage.status === 'done') return;
        stage.counts = {
            done,
            total
        };
        data.percent = this.computePercent(data, type);
        await this.write(scanId, data);
    }
    /** Mark the whole scan complete (fills remaining, sets 100%). */ async finish(scanId, type) {
        const data = await this.read(scanId);
        if (!data) return;
        for (const s of data.stages){
            if (s.status === 'pending' || s.status === 'running') {
                s.status = 'done';
                s.finishedAt = s.finishedAt ?? new Date().toISOString();
            }
        }
        data.percent = 100;
        data.currentStage = null;
        await this.write(scanId, data);
    }
    async get(scanId) {
        return this.read(scanId);
    }
    constructor(prisma){
        this.prisma = prisma;
        this.logger = new _common.Logger(ScanProgressService.name);
    }
};
ScanProgressService = _ts_decorate([
    (0, _common.Injectable)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _prismaservice.PrismaService === "undefined" ? Object : _prismaservice.PrismaService
    ])
], ScanProgressService);

//# sourceMappingURL=scan-progress.service.js.map