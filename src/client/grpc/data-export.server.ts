import grpc from "@grpc/grpc-js";
import protoLoader from "@grpc/proto-loader";
import { timingSafeEqual } from "node:crypto";
import { createRequire } from "node:module";
import { dataExportDatasetService, UnsupportedExportDatasetError } from "../../service/data-export-dataset.service.js";

interface GetDatasetPageRequest {
    role: string;
    userId: string;
    datasetKey: string;
    pageSize: number;
    cursor?: string;
}

interface GetDatasetPageResponse {
    records: string[];
    nextCursor: string;
}

interface DataExportGrpcService {
    getDatasetPage(
        call: grpc.ServerUnaryCall<GetDatasetPageRequest, GetDatasetPageResponse>,
        callback: grpc.sendUnaryData<GetDatasetPageResponse>,
    ): void;
}

const require = createRequire(import.meta.url);
const MAX_PAGE_BYTES = Number(process.env["DATA_EXPORT_MAX_PAGE_BYTES"] ?? 16 * 1024 * 1024);
const GRPC_MESSAGE_OVERHEAD_BYTES = 64 * 1024;
const MAX_PAGE_SIZE = 500;
const MAX_CURSOR_LENGTH = 4096;

function serviceError(code: number, message: string): grpc.ServiceError {
    return Object.assign(new Error(message), {
        code,
        details: message,
        metadata: new grpc.Metadata(),
    });
}

function isInternalServiceAuthorized(metadata: grpc.Metadata): boolean {
    const expectedToken = process.env["INTERNAL_SERVICE_TOKEN"];
    if (!expectedToken) return false;
    const suppliedValue = metadata.get("x-internal-service-token")[0];
    if (typeof suppliedValue !== "string") return false;

    const expected = Buffer.from(expectedToken);
    const supplied = Buffer.from(suppliedValue);
    return expected.length === supplied.length && timingSafeEqual(expected, supplied);
}

function requireMetadata(call: grpc.ServerUnaryCall<GetDatasetPageRequest, GetDatasetPageResponse>): boolean {
    return call.metadata.get("x-export-id").length > 0
        && call.metadata.get("x-event-id").length > 0;
}

function createHandler(): DataExportGrpcService {
    return {
        getDatasetPage(call, callback) {
            const request = call.request;
            if (!isInternalServiceAuthorized(call.metadata)) {
                callback(serviceError(grpc.status.UNAUTHENTICATED, "Unauthorized internal service request"), null);
                return;
            }
            if (!requireMetadata(call)) {
                callback(serviceError(grpc.status.INVALID_ARGUMENT, "Export and event metadata are required"), null);
                return;
            }
            if (request.role !== "BUYER" && request.role !== "SELLER") {
                callback(serviceError(grpc.status.INVALID_ARGUMENT, "Role must be BUYER or SELLER"), null);
                return;
            }
            if (!request.userId || !request.datasetKey || !Number.isInteger(request.pageSize)
                || request.pageSize < 1 || request.pageSize > MAX_PAGE_SIZE) {
                callback(serviceError(grpc.status.INVALID_ARGUMENT, "Invalid data-export page request"), null);
                return;
            }
            const cursor = request.cursor ?? "";
            if (cursor.length > MAX_CURSOR_LENGTH) {
                callback(serviceError(grpc.status.INVALID_ARGUMENT, "Pagination cursor is too large"), null);
                return;
            }

            void dataExportDatasetService.getDatasetPage(
                request.role.toLowerCase() as "buyer" | "seller",
                request.userId,
                request.datasetKey,
                request.pageSize,
                cursor || undefined,
            ).then((page) => {
                if (page.items.length > request.pageSize) {
                    callback(serviceError(grpc.status.INTERNAL, "Dataset query exceeded the requested page size"), null);
                    return;
                }

                const records = page.items.map((item) => {
                    const record = JSON.stringify(item);
                    if (record === undefined) throw new Error("Dataset record is not JSON serializable");
                    return record;
                });
                const pageBytes = records.reduce((total, record) => total + Buffer.byteLength(record, "utf8"), 0);
                if (pageBytes > MAX_PAGE_BYTES) {
                    callback(serviceError(grpc.status.RESOURCE_EXHAUSTED, "Dataset page exceeded the configured byte limit"), null);
                    return;
                }
                callback(null, { records, nextCursor: page.nextCursor ?? "" });
            }).catch((error: unknown) => {
                if (error instanceof UnsupportedExportDatasetError) {
                    callback(serviceError(grpc.status.NOT_FOUND, error.message), null);
                    return;
                }
                callback(serviceError(grpc.status.INTERNAL, "Unable to retrieve export dataset"), null);
            });
        },
    };
}

export async function startDataExportGrpcServer(): Promise<grpc.Server> {
    const rawPort = Number(process.env["DATA_EXPORT_GRPC_PORT"] ?? 50052);
    if (!Number.isSafeInteger(rawPort) || rawPort < 1 || rawPort > 65535) {
        throw new Error("DATA_EXPORT_GRPC_PORT must be a valid TCP port");
    }
    if (!Number.isSafeInteger(MAX_PAGE_BYTES) || MAX_PAGE_BYTES < 1024 || MAX_PAGE_BYTES > 128 * 1024 * 1024) {
        throw new Error("DATA_EXPORT_MAX_PAGE_BYTES must be an integer between 1024 and 134217728");
    }

    const protoPath = require.resolve("@Fiandriananaprime/nova_grpc/proto/data-export.proto");
    const packageDefinition = protoLoader.loadSync(protoPath, { defaults: true, arrays: true });
    const grpcObject = grpc.loadPackageDefinition(packageDefinition);
    const dataExportPackage = grpcObject["dataexport"] as unknown as {
        DataExportService: { service: grpc.ServiceDefinition };
    };
    const server = new grpc.Server({
        "grpc.max_send_message_length": MAX_PAGE_BYTES + GRPC_MESSAGE_OVERHEAD_BYTES,
    });
    server.addService(
        dataExportPackage.DataExportService.service,
        createHandler() as unknown as grpc.UntypedServiceImplementation,
    );

    const host = process.env["DATA_EXPORT_GRPC_HOST"] ?? "0.0.0.0";
    return new Promise((resolve, reject) => {
        server.bindAsync(`${host}:${rawPort}`, grpc.ServerCredentials.createInsecure(), (error) => {
            if (error) {
                reject(error);
                return;
            }
            server.start();
            resolve(server);
        });
    });
}

export function stopDataExportGrpcServer(server: grpc.Server): Promise<void> {
    return new Promise((resolve, reject) => {
        server.tryShutdown((error) => {
            if (error) {
                server.forceShutdown();
                reject(error);
                return;
            }
            resolve();
        });
    });
}
