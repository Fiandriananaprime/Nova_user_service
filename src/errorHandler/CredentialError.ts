import { AppError } from "./AppError.js";

export class UnauthorizedError extends AppError {
    constructor(){
        super(
            "USER_UNAUTHORIZED",
            401,
            "User unauthorized"
        )
    }
}

export class Forbidden extends AppError {
    constructor(message?: string){
        super(
            "FORBIDDEN",
            403,
            message || "User does not have permission to perform this action"
        )
    }
}