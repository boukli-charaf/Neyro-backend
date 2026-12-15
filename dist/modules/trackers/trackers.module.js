"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "TrackersModule", {
    enumerable: true,
    get: function() {
        return TrackersModule;
    }
});
const _common = require("@nestjs/common");
const _trackerservice = require("./services/tracker.service");
const _trackercontroller = require("./controller/tracker.controller");
const _trackerrepository = require("./repositories/tracker.repository");
const _scansmodule = require("../scans/scans.module");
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
let TrackersModule = class TrackersModule {
};
TrackersModule = _ts_decorate([
    (0, _common.Module)({
        imports: [
            (0, _common.forwardRef)(()=>_scansmodule.ScansModule)
        ],
        controllers: [
            _trackercontroller.TrackerController
        ],
        providers: [
            _trackerservice.TrackerService,
            _trackerrepository.TrackerRepository
        ],
        exports: [
            _trackerservice.TrackerService
        ]
    })
], TrackersModule);

//# sourceMappingURL=trackers.module.js.map