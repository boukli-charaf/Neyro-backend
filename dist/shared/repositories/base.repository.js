// src/shared/repositories/base.repository.ts
"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "BaseRepository", {
    enumerable: true,
    get: function() {
        return BaseRepository;
    }
});
let BaseRepository = class BaseRepository {
    async findById(id) {
        return this.delegate.findUnique({
            where: {
                id
            }
        });
    }
    async delete(id) {
        await this.delegate.delete({
            where: {
                id
            }
        });
    }
    constructor(delegate){
        this.delegate = delegate;
    }
};

//# sourceMappingURL=base.repository.js.map