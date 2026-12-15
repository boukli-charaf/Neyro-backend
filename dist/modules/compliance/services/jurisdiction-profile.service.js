"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "JurisdictionProfileService", {
    enumerable: true,
    get: function() {
        return JurisdictionProfileService;
    }
});
const _common = require("@nestjs/common");
const _jurisdictionprofilerepository = require("../repositories/jurisdiction-profile.repository");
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
let JurisdictionProfileService = class JurisdictionProfileService {
    async setProfile(input) {
        return this.repository.upsertByWebsiteId(input);
    }
    async getProfile(websiteId) {
        return this.repository.findActiveByWebsiteId(websiteId);
    }
    async listProfiles(websiteId) {
        return this.repository.findByWebsiteId(websiteId);
    }
    async deleteProfile(websiteId) {
        await this.repository.deleteByWebsiteId(websiteId);
    }
    getApplicableRules(websiteId) {
        return [];
    }
    constructor(repository){
        this.repository = repository;
        this.logger = new _common.Logger(JurisdictionProfileService.name);
    }
};
JurisdictionProfileService = _ts_decorate([
    (0, _common.Injectable)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _jurisdictionprofilerepository.JurisdictionProfileRepository === "undefined" ? Object : _jurisdictionprofilerepository.JurisdictionProfileRepository
    ])
], JurisdictionProfileService);

//# sourceMappingURL=jurisdiction-profile.service.js.map