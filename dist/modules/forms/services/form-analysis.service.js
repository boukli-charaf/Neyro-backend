"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "FormAnalysisService", {
    enumerable: true,
    get: function() {
        return FormAnalysisService;
    }
});
const _common = require("@nestjs/common");
const _prismaservice = require("../../../shared/prisma/prisma.service");
const _formobservationrepository = require("../repositories/form-observation.repository");
const _scanrepository = require("../../scans/repositories/scan.repository");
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
let FormAnalysisService = class FormAnalysisService {
    async analyzeScan(scanId) {
        const scan = await this.scanRepo.findById(scanId);
        if (!scan) return [];
        const events = await this.prisma.scanEvent.findMany({
            where: {
                scanId,
                type: 'PAGE_LOADED'
            }
        });
        const forms = [];
        for (const ev of events){
            const pageUrl = ev.metadata?.url;
            if (!pageUrl) continue;
            const fields = await this.extractFormFields(pageUrl);
            if (fields.length === 0) continue;
            const consent = await this.detectConsentMechanism(pageUrl);
            forms.push({
                url: pageUrl,
                fields,
                hasConsentMechanism: consent.hasMechanism,
                consentSelector: consent.selector,
                consentLabel: consent.label,
                consentCheckedByDefault: consent.checkedByDefault,
                consentRequired: consent.required,
                policyLinked: consent.policyLinked
            });
        }
        return forms;
    }
    async persistFormObservations(scanId, forms) {
        await this.formRepo.deleteByScanId(scanId);
        for (const form of forms){
            for (const field of form.fields){
                await this.formRepo.create({
                    scanId,
                    formUrl: form.url,
                    formSelector: form.selector,
                    fieldName: field.name,
                    fieldType: field.type,
                    required: field.required,
                    label: field.label,
                    placeholder: field.placeholder,
                    hasConsentMechanism: form.hasConsentMechanism,
                    consentSelector: form.consentSelector,
                    consentLabel: form.consentLabel,
                    consentCheckedByDefault: form.consentCheckedByDefault,
                    consentRequired: form.consentRequired,
                    policyLinked: form.policyLinked
                });
            }
        }
    }
    async getFormsForScan(scanId) {
        const observations = await this.formRepo.findByScanId(scanId);
        const formsMap = new Map();
        for (const obs of observations){
            const existing = formsMap.get(obs.formUrl);
            if (existing) {
                existing.fields.push({
                    name: obs.fieldName,
                    type: obs.fieldType,
                    required: obs.required,
                    label: obs.label ?? undefined,
                    placeholder: obs.placeholder ?? undefined
                });
                if (obs.hasConsentMechanism) {
                    existing.hasConsentMechanism = true;
                    existing.consentSelector = obs.consentSelector ?? existing.consentSelector;
                    existing.consentLabel = obs.consentLabel ?? existing.consentLabel;
                    existing.consentCheckedByDefault = obs.consentCheckedByDefault;
                    existing.consentRequired = obs.consentRequired;
                    existing.policyLinked = obs.policyLinked;
                }
            } else {
                formsMap.set(obs.formUrl, {
                    url: obs.formUrl,
                    selector: obs.formSelector ?? undefined,
                    fields: [
                        {
                            name: obs.fieldName,
                            type: obs.fieldType,
                            required: obs.required,
                            label: obs.label ?? undefined,
                            placeholder: obs.placeholder ?? undefined
                        }
                    ],
                    hasConsentMechanism: obs.hasConsentMechanism,
                    consentSelector: obs.consentSelector ?? undefined,
                    consentLabel: obs.consentLabel ?? undefined,
                    consentCheckedByDefault: obs.consentCheckedByDefault,
                    consentRequired: obs.consentRequired,
                    policyLinked: obs.policyLinked
                });
            }
        }
        return Array.from(formsMap.values());
    }
    async extractFormFields(url) {
        const fields = [];
        try {
            const controller = new AbortController();
            const timeout = setTimeout(()=>controller.abort(), 15000);
            const response = await fetch(url, {
                signal: controller.signal
            });
            clearTimeout(timeout);
            if (!response.ok) return fields;
            const html = await response.text();
            const formMatches = html.match(/<form[\s\S]*?<\/form>/gi) ?? [];
            const fieldPatterns = [
                {
                    regex: /<input[^>]+type=["']?text["']?[^>]*name=["']?([^"'\s>]+)["']?[^>]*>/gi,
                    type: 'text'
                },
                {
                    regex: /<input[^>]+type=["']?email["']?[^>]*name=["']?([^"'\s>]+)["']?[^>]*>/gi,
                    type: 'email'
                },
                {
                    regex: /<input[^>]+type=["']?tel["']?[^>]*name=["']?([^"'\s>]+)["']?[^>]*>/gi,
                    type: 'tel'
                },
                {
                    regex: /<input[^>]+type=["']?number["']?[^>]*name=["']?([^"'\s>]+)["']?[^>]*>/gi,
                    type: 'number'
                },
                {
                    regex: /<textarea[^>]+name=["']?([^"'\s>]+)["']?[^>]*>/gi,
                    type: 'textarea'
                },
                {
                    regex: /<select[^>]+name=["']?([^"'\s>]+)["']?[^>]*>/gi,
                    type: 'select'
                }
            ];
            for (const { regex, type } of fieldPatterns){
                let match;
                while((match = regex.exec(html)) !== null){
                    const name = match[1]?.toLowerCase() ?? '';
                    const required = /\brequired\b/i.test(match[0] ?? '');
                    const placeholderMatch = (match[0] ?? '').match(/placeholder=["']?([^"'\s>]+)["']?/i);
                    const labelMatch = html.match(new RegExp(`<label[^>]+for=["']?${name}["']?[^>]*>([\\s\\S]*?)<\\/label>`, 'i'));
                    fields.push({
                        name,
                        type,
                        required,
                        label: labelMatch ? labelMatch[1].replace(/<[^>]+>/g, '').trim() : undefined,
                        placeholder: placeholderMatch ? placeholderMatch[1] : undefined
                    });
                }
            }
        } catch (err) {
            this.logger.warn(`Form extraction failed for ${url}: ${err.message}`);
        }
        return fields;
    }
    async detectConsentMechanism(url) {
        const result = {
            hasMechanism: false,
            selector: undefined,
            label: undefined,
            checkedByDefault: false,
            required: false,
            policyLinked: false
        };
        try {
            const controller = new AbortController();
            const timeout = setTimeout(()=>controller.abort(), 15000);
            const response = await fetch(url, {
                signal: controller.signal
            });
            clearTimeout(timeout);
            if (!response.ok) return result;
            const html = await response.text();
            const checkboxPattern = /<input[^>]+type=["']?checkbox["']?[^>]*>/gi;
            const checkboxMatches = html.match(checkboxPattern) ?? [];
            for (const match of checkboxMatches){
                const lowerMatch = match.toLowerCase();
                const isConsentRelated = lowerMatch.includes('consent') || lowerMatch.includes('privacy') || lowerMatch.includes('gdpr') || lowerMatch.includes('agree') || lowerMatch.includes('terms');
                if (isConsentRelated) {
                    result.hasMechanism = true;
                    result.checkedByDefault = /\bchecked\b/i.test(match);
                    result.required = /\brequired\b/i.test(match);
                    const idMatch = match.match(/id=["']?([^"'\s>]+)["']?/i);
                    if (idMatch) {
                        result.selector = `#${idMatch[1]}`;
                    }
                    const nameMatch = match.match(/name=["']?([^"'\s>]+)["']?/i);
                    if (nameMatch) {
                        result.label = nameMatch[1];
                    }
                    const policyLinkPattern = /<a[^>]+href=["']?([^"']+privacy[^"']*)["']?[^>]*>([\s\S]*?)<\/a>/i;
                    const policyLinkMatch = html.match(policyLinkPattern);
                    if (policyLinkMatch) {
                        result.policyLinked = true;
                    }
                    break;
                }
            }
        } catch (err) {
            this.logger.warn(`Consent detection failed for ${url}: ${err.message}`);
        }
        return result;
    }
    constructor(prisma, formRepo, scanRepo){
        this.prisma = prisma;
        this.formRepo = formRepo;
        this.scanRepo = scanRepo;
        this.logger = new _common.Logger(FormAnalysisService.name);
    }
};
FormAnalysisService = _ts_decorate([
    (0, _common.Injectable)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _prismaservice.PrismaService === "undefined" ? Object : _prismaservice.PrismaService,
        typeof _formobservationrepository.FormObservationRepository === "undefined" ? Object : _formobservationrepository.FormObservationRepository,
        typeof _scanrepository.ScanRepository === "undefined" ? Object : _scanrepository.ScanRepository
    ])
], FormAnalysisService);

//# sourceMappingURL=form-analysis.service.js.map