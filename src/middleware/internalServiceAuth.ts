import type { FastifyReply, FastifyRequest } from "fastify";

export async function requireInternalServiceAuth(request: FastifyRequest, reply: FastifyReply) {
    const expectedToken = process.env["INTERNAL_SERVICE_TOKEN"];
    if (!expectedToken) {
        return reply.code(503).send({ error: "Internal service authentication is not configured" });
    }

    const headerToken = request.headers["x-internal-service-token"];
    const authorization = request.headers["authorization"];
    const suppliedToken = typeof headerToken === "string"
        ? headerToken
        : typeof authorization === "string" && authorization.startsWith("Bearer ")
            ? authorization.slice("Bearer ".length)
            : undefined;
    if (typeof suppliedToken !== "string" || suppliedToken !== expectedToken) {
        return reply.code(401).send({ error: "Unauthorized internal service request" });
    }
}
