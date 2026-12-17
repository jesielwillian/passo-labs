const REQUIRED_ENV = ["CORREIOS_USER", "CORREIOS_ACCESS_CODE", "CORREIOS_TOKEN"];
export function getCorreiosStatus(env = process.env) {
    const configured = REQUIRED_ENV.every((key) => Boolean(String(env[key] || "").trim()));
    return {
        configured,
        available: false,
        integrationReady: false,
        message: "Aguardando contrato, credenciais e homologação dos endpoints oficiais.",
    };
}
function notReady(operation) {
    const error = new Error(`Operação ${operation} dos Correios indisponível: adaptador aguardando homologação oficial.`);
    error.code = "CORREIOS_ADAPTER_NOT_READY";
    throw error;
}
export const correiosProvider = Object.freeze({
    id: "correios",
    getStatus: getCorreiosStatus,
    quote: async () => notReady("cotação"),
    createShipment: async () => notReady("pré-postagem/etiqueta"),
    track: async () => notReady("rastreamento automático"),
});

