import type { FastifyInstance } from "fastify";

import { UserRepository } from "./repository/user.repository.js";
import { PrivacyRepository } from "./repository/privacy.repository.js";
import { ConsentRepository } from "./repository/consent.repository.js";

import { AccountService } from "./service/account.service.js";
import { UserService } from "./service/user.service.js";

import { AccountController } from "./controller/account.controller.js";
import { UserController } from "./controller/user.controller.js";
import { InternalController } from "./controller/internal.controller.js";

import { accountRoutes } from "./routes/account.route.js";
import { internalRoutes } from "./routes/internal.route.js";
import { buyerRoutes } from "./routes/buyer.route.js";
import { BuyerRepository } from "./repository/buyer.repository.js";
import { BuyerService } from "./service/buyer.service.js";
import { BuyerController } from "./controller/buyer.controller.js";
import { SellerRepository } from "./repository/seller.repository.js";
import { SellerService } from "./service/seller.service.js";
import { SellerActivationRepository } from "./repository/seller-activation.repository.js";
import { SellerActivationService } from "./service/seller-activation.service.js";
import { SellerActivationController } from "./controller/seller-activation.controller.js";
import { sellerActivationRoute } from "./routes/seller-activation.route.js";
import { SellerController } from "./controller/seller.controller.js";
import { sellerRoutes } from "./routes/seller.route.js";
import { adminRoutes } from "./routes/admin.route.js";

export const routes = (app: FastifyInstance) => {

    // Dependencies
    const userRepository = new UserRepository();
    const privacyRepository = new PrivacyRepository();
    const consentRepository = new ConsentRepository();
    const buyerRepository = new BuyerRepository();
    const sellerRepository = new SellerRepository();

    // Services
    const accountService = new AccountService(userRepository,privacyRepository,consentRepository);
    const userService = new UserService(userRepository, privacyRepository,consentRepository);
    const buyerService = new BuyerService(buyerRepository);
    const sellerService = new SellerService(sellerRepository);
    const sellerActivationRepository = new SellerActivationRepository();
    const sellerActivationService = new SellerActivationService(sellerActivationRepository);

    // Controllers
    const accountController = new AccountController(accountService);
    const userController = new UserController(userService);
    const internalController = new InternalController(userService, accountService);
    const buyerController = new BuyerController(buyerService); 
    const sellerController = new SellerController(sellerService);   
    const sellerActivationController = new SellerActivationController(sellerActivationService);

    // Routes
    accountRoutes(app, accountController, { prefix: "/api" });
    internalRoutes(app, internalController, { prefix: "/internal" });
    buyerRoutes(app, buyerController,userController, { prefix: "/api/buyer" });
    sellerRoutes(app, sellerController, { prefix: "/api/seller" });
    sellerActivationRoute(app, sellerActivationController, { prefix: "/internal" });
    adminRoutes(app, userController, { prefix: "/api/admin" });
};
