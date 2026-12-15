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
    get REQUIRE_AUTH_KEY () {
        return REQUIRE_AUTH_KEY;
    },
    get RequireAuth () {
        return RequireAuth;
    }
});
const _common = require("@nestjs/common");
const REQUIRE_AUTH_KEY = 'requireAuth';
const RequireAuth = ()=>(0, _common.SetMetadata)(REQUIRE_AUTH_KEY, true);

//# sourceMappingURL=require-auth.decorator.js.map