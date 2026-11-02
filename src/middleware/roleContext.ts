import type { FastifyRequest } from "fastify";

export const roleContext = async (request: FastifyRequest) => {
    const userRole = request.headers["x-user-role"];

    request.role = typeof userRole === "string" && userRole.length > 0
        ? userRole
        : null;
};
