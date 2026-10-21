import grpc from "@grpc/grpc-js";
import protoLoader from "@grpc/proto-loader";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);

export type FavoriteProductDetails = {
    id: string;
    name: string;
    rating: number;
    reviewCount: number;
    storeName: string;
    storeId: string;
    image: string;
};

type ProductGrpcResponse = {
    productId: string;
    name: string;
    image: string;
    rating: number;
    reviewCount: number;
    storeName: string;
    storeId: string;
};

type GetProductsResponse = {
    products: ProductGrpcResponse[];
};

type ProductServiceClient = grpc.Client & {
    GetProducts(
        request: { productIds: string[] },
        callback: (
            error: grpc.ServiceError | null,
            response: GetProductsResponse,
        ) => void,
    ): grpc.ClientUnaryCall;
};

const protoPath = require.resolve(
    "@Fiandriananaprime/nova_grpc/proto/product.proto",
);
const packageDefinition = await protoLoader.load(protoPath);
const grpcObject = grpc.loadPackageDefinition(packageDefinition);
const productPackage = grpcObject["product"] as unknown as {
    ProductService: new (
        address: string,
        credentials: grpc.ChannelCredentials,
    ) => ProductServiceClient;
};

const host = process.env["PRODUCT_GRPC_HOST"] ?? "localhost";
const port = Number(process.env["PRODUCT_GRPC_PORT"]) || 50051;
const client = new productPackage.ProductService(
    `${host}:${port}`,
    grpc.credentials.createInsecure(),
);

export const getFavoriteProductDetails = (
    productIds: string[],
): Promise<FavoriteProductDetails[]> =>
    new Promise((resolve, reject) => {
        client.GetProducts({ productIds }, (error, response) => {
            if (error) {
                reject(error);
                return;
            }
            resolve(response.products.map((product) => ({
                id: product.productId,
                name: product.name,
                rating: product.rating,
                reviewCount: product.reviewCount,
                storeName: product.storeName,
                storeId: product.storeId,
                image: product.image,
            })));
        });
    });
