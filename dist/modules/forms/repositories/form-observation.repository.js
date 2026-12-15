"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "FormObservationRepository", {
    enumerable: true,
    get: function() {
        return FormObservationRepository;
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
let FormObservationRepository = class FormObservationRepository {
    async findByScanId(scanId) {
        return this.prisma.formObservation.findMany({
            where: {
                scanId
            },
            orderBy: {
                discoveredAt: 'desc'
            }
        });
    }
    async findByScanIdAndFormUrl(scanId, formUrl) {
        return this.prisma.formObservation.findMany({
            where: {
                scanId,
                formUrl
            },
            orderBy: {
                discoveredAt: 'desc'
            }
        });
    }
    async create(input) {
        return this.prisma.formObservation.create({
            data: {
                scanId: input.scanId,
                formUrl: input.formUrl,
                formSelector: input.formSelector,
                fieldName: input.fieldName,
                fieldType: input.fieldType,
                required: input.required,
                label: input.label,
                placeholder: input.placeholder,
                hasConsentMechanism: input.hasConsentMechanism ?? false,
                consentSelector: input.consentSelector,
                consentLabel: input.consentLabel,
                consentCheckedByDefault: input.consentCheckedByDefault ?? false,
                consentRequired: input.consentRequired ?? false,
                policyLinked: input.policyLinked ?? false,
                metadata: input.metadata
            }
        });
    }
    async deleteByScanId(scanId) {
        await this.prisma.formObservation.deleteMany({
            where: {
                scanId
            }
        });
    }
    constructor(prisma){
        this.prisma = prisma;
    }
};
FormObservationRepository = _ts_decorate([
    (0, _common.Injectable)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _prismaservice.PrismaService === "undefined" ? Object : _prismaservice.PrismaService
    ])
], FormObservationRepository);

//# sourceMappingURL=form-observation.repository.js.map