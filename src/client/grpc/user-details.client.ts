import grpc from "@grpc/grpc-js";
import protoLoader from "@grpc/proto-loader";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);

type BuyerDetailsResponse = {
    orderCount: number;
    totalSpent: number;
    preferedCategories: string[];
};

type SellerStoreDetailResponse = {
    storeName: string;
    storeDescription: string;
    productCount: number;
    totalSales: number;
    rating: number;
    totalReviews: number;
    createdAt: string;
};

type SellerDetailsResponse = {
    stores: SellerStoreDetailResponse[];
};

type DeliveryDetailsResponse = {
    deliveryZone: string;
    totalDeliveries: number;
    successfulDeliveries: number;
    failedDeliveries: number;
    rating: number;
    totalReviews: number;
};

type DetailsClient = grpc.Client & {
    GetBuyerDetails(
        request: { userId: string },
        callback: (error: grpc.ServiceError | null, response: BuyerDetailsResponse) => void,
    ): grpc.ClientUnaryCall;
    GetSellerDetails(
        request: { userId: string },
        callback: (error: grpc.ServiceError | null, response: SellerDetailsResponse) => void,
    ): grpc.ClientUnaryCall;
    GetDeliveryDetails(
        request: { userId: string },
        callback: (error: grpc.ServiceError | null, response: DeliveryDetailsResponse) => void,
    ): grpc.ClientUnaryCall;
};

const packageDefinition = await protoLoader.load(
    require.resolve("@Fiandriananaprime/nova_grpc/proto/user-details.proto"),
);
const grpcObject = grpc.loadPackageDefinition(packageDefinition);
const detailsPackage = grpcObject["userdetails"] as unknown as {
    BuyerDetailsService: new (address: string, credentials: grpc.ChannelCredentials) => DetailsClient;
    SellerDetailsService: new (address: string, credentials: grpc.ChannelCredentials) => DetailsClient;
    DeliveryDetailsService: new (address: string, credentials: grpc.ChannelCredentials) => DetailsClient;
};

const credentials = grpc.credentials.createInsecure();
const orderClient = new detailsPackage.BuyerDetailsService(
    process.env["ORDER_GRPC_ADDRESS"] ?? "localhost:9094",
    credentials,
);
const storeClient = new detailsPackage.SellerDetailsService(
    process.env["STORE_GRPC_ADDRESS"] ?? "localhost:9095",
    credentials,
);
const deliveryClient = new detailsPackage.DeliveryDetailsService(
    process.env["DELIVERY_GRPC_ADDRESS"] ?? "localhost:9096",
    credentials,
);

const call = <T>(
    client: grpc.Client,
    method: (request: { userId: string }, callback: (error: grpc.ServiceError | null, response: T) => void) => grpc.ClientUnaryCall,
    userId: string,
) => new Promise<T>((resolve, reject) => {
    method.call(client, { userId }, (error, response) => {
        if (error) {
            reject(error);
            return;
        }
        resolve(response);
    });
});

export const getBuyerDetails = (userId: string) =>
    call(orderClient, orderClient.GetBuyerDetails, userId);

export const getSellerDetails = (userId: string) =>
    call(storeClient, storeClient.GetSellerDetails, userId);

export const getDeliveryDetails = (userId: string) =>
    call(deliveryClient, deliveryClient.GetDeliveryDetails, userId);
