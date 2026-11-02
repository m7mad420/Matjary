"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const index_js_1 = require("./index.js");
async function main() {
    console.log('Seeding Matjary Development Database...');
    const db = new index_js_1.MatjaryDatabase(true);
    const stores = Array.from(db.stores.values());
    const products = Array.from(db.products.values());
    console.log(`Seed verified! Active stores: ${stores.length} (${stores[0]?.name} @ ${stores[0]?.subdomain}.matjary.com), Products: ${products.length}`);
}
main().catch((e) => {
    console.error(e);
    process.exit(1);
});
//# sourceMappingURL=seed.js.map