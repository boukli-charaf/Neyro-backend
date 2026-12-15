"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "MonitoringModule", {
    enumerable: true,
    get: function() {
        return MonitoringModule;
    }
});
const _common = require("@nestjs/common");
const _schedule = require("@nestjs/schedule");
const _browserscannermodule = require("../browser-scanner/browser-scanner.module");
const _scansmodule = require("../scans/scans.module");
const _monitoringcontroller = require("./monitoring.controller");
const _findingstateservice = require("./services/finding-state.service");
const _snapshotservice = require("./services/snapshot.service");
const _notificationservice = require("./services/notification.service");
const _monitoringservice = require("./services/monitoring.service");
const _scanschedulerservice = require("./services/scan-scheduler.service");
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
let MonitoringModule = class MonitoringModule {
};
MonitoringModule = _ts_decorate([
    (0, _common.Module)({
        imports: [
            _schedule.ScheduleModule.forRoot(),
            (0, _common.forwardRef)(()=>_browserscannermodule.BrowserScannerModule),
            _scansmodule.ScansModule
        ],
        controllers: [
            _monitoringcontroller.MonitoringController
        ],
        providers: [
            _findingstateservice.FindingStateService,
            _snapshotservice.SnapshotService,
            _notificationservice.NotificationService,
            _monitoringservice.MonitoringService,
            _scanschedulerservice.ScanSchedulerService
        ],
        exports: [
            _monitoringservice.MonitoringService
        ]
    })
], MonitoringModule);

//# sourceMappingURL=monitoring.module.js.map