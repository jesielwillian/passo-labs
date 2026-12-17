import { correiosProvider } from "./providers/correios.js";
const providers = Object.freeze({ correios: correiosProvider });
export function getShippingProviderStatus() {
    return {
        own: { configured: true, available: true },
        manual: { configured: true, available: true },
        correios: providers.correios.getStatus(),
    };
}
export function getShippingProvider(id) {
    return providers[id] || null;
}
export function assertShippingProviderAvailable(id) {
    const provider = getShippingProvider(id);
    if (id === "correios") {
        const error = new Error("A integração oficial dos Correios está preparada em arquitetura, mas ainda não foi homologada. Ela será habilitada após contrato, credenciais e implementação dos endpoints oficiais.");
        error.code = "SHIPPING_PROVIDER_NOT_READY";
        throw error;
    }
    if (!provider && !["own", "manual"].includes(id)) {
        throw new Error("Provedor logístico inválido.");
    }
    return true;
}

