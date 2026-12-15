// src/modules/scans/scan.constants.ts
"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
function _export(target, all) {
    for(var name in all)Object.defineProperty(target, name, {
        enumerable: true,
        get: Object.getOwnPropertyDescriptor(all, name).get
    });
}
_export(exports, {
    get ExtensionEventType () {
        return ExtensionEventType;
    },
    get FREE_SCANS_FOR_NEW_USERS () {
        return FREE_SCANS_FOR_NEW_USERS;
    },
    get FREE_SCANS_PER_WEBSITE () {
        return FREE_SCANS_PER_WEBSITE;
    },
    get MAX_EVENT_BATCH_SIZE () {
        return MAX_EVENT_BATCH_SIZE;
    },
    get SIGNUP_BONUS_SCANS () {
        return SIGNUP_BONUS_SCANS;
    },
    get ScanStatus () {
        return ScanStatus;
    },
    get TERMINAL_SCAN_STATUSES () {
        return TERMINAL_SCAN_STATUSES;
    },
    get defaultScanMetadata () {
        return defaultScanMetadata;
    }
});
var ScanStatus = /*#__PURE__*/ function(ScanStatus) {
    ScanStatus["PENDING"] = "PENDING";
    ScanStatus["RUNNING"] = "RUNNING";
    ScanStatus["PROCESSING"] = "PROCESSING";
    ScanStatus["COMPLETED"] = "COMPLETED";
    ScanStatus["PARTIAL"] = "PARTIAL";
    ScanStatus["FAILED"] = "FAILED";
    return ScanStatus;
}({});
const TERMINAL_SCAN_STATUSES = [
    "COMPLETED",
    "PARTIAL",
    "FAILED"
];
var ExtensionEventType = /*#__PURE__*/ function(ExtensionEventType) {
    ExtensionEventType["PAGE_LOADED"] = "PAGE_LOADED";
    ExtensionEventType["DOM_READY"] = "DOM_READY";
    ExtensionEventType["NETWORK_REQUEST"] = "NETWORK_REQUEST";
    ExtensionEventType["SCRIPT_DETECTED"] = "SCRIPT_DETECTED";
    ExtensionEventType["COOKIE_DETECTED"] = "COOKIE_DETECTED";
    ExtensionEventType["CONSENT_DETECTED"] = "CONSENT_DETECTED";
    ExtensionEventType["CONSENT_CHANGED"] = "CONSENT_CHANGED";
    ExtensionEventType["STORAGE_OBSERVED"] = "STORAGE_OBSERVED";
    return ExtensionEventType;
}({});
const MAX_EVENT_BATCH_SIZE = 100;
const FREE_SCANS_PER_WEBSITE = 999999;
const SIGNUP_BONUS_SCANS = 0;
const FREE_SCANS_FOR_NEW_USERS = FREE_SCANS_PER_WEBSITE + SIGNUP_BONUS_SCANS;
function defaultScanMetadata(partial) {
    return {
        ...partial,
        eventsReceived: 0,
        eventsProcessed: 0,
        eventsFailed: 0,
        lastEventAt: null,
        clientCompletedAt: null,
        errors: []
    };
}

//# sourceMappingURL=scan.constants.js.map