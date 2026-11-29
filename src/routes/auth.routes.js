import express from "express"; 
import {
    registerUser,
    loginUser,
    logoutUser,
    refreshTokens
} from "../controllers/auth.controller.js";
import {verifyRefreshToken} from "../middlewares/auth.middleware.js";

const router = express.Router();

// routes for auth ...
router.post("/register",registerUser);
router.post("/login",loginUser);

// protected routes ......
router.post("/logout",verifyRefreshToken,logoutUser);
router.post("/refresh-token", verifyRefreshToken,refreshTokens);
export default router;