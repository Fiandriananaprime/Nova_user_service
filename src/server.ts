import "dotenv/config";

import { app } from "./app.js";
import { startDataExportGrpcServer, stopDataExportGrpcServer } from "./client/grpc/data-export.server.js";

const PORT = Number(process.env["PORT"]) || 3001;
let grpcServer: Awaited<ReturnType<typeof startDataExportGrpcServer>> | undefined;
let shutdownStarted = false;

const start = async () => {
    try {
        grpcServer = await startDataExportGrpcServer();
        const address = await app.listen({
            port: PORT,
            host: "0.0.0.0",
        });

        console.log("Service running at: " + address);
    } catch (error) {
        console.error(`Service failed to start on port ${PORT}:`, error);
        app.log.error(error);
        if (grpcServer) await stopDataExportGrpcServer(grpcServer);
        process.exit(1);
    }
};

async function shutdown(signal: string): Promise<void> {
    if (shutdownStarted) return;
    shutdownStarted = true;
    app.log.info({ signal }, "Service shutdown requested");
    try {
        await app.close();
        if (grpcServer) await stopDataExportGrpcServer(grpcServer);
    } catch (error) {
        app.log.error(error, "Service shutdown failed");
        process.exitCode = 1;
    }
}

process.once("SIGINT", () => { void shutdown("SIGINT"); });
process.once("SIGTERM", () => { void shutdown("SIGTERM"); });

process.on("unhandledRejection", (error) => {
    app.log.error(error);
    process.exit(1);
});

process.on("uncaughtException", (error) => {
    app.log.error(error);
    process.exit(1);
});

start();