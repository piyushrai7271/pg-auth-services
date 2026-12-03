import express from "express"; 
import {
    registerUser,
    loginUser,
    logoutUser,
    refreshTokens,
    updateProfile,
    getCurrentUser,
    changePassword
} from "../controllers/auth.controller.js";
import {verifyRefreshToken,verifyAccessToken} from "../middlewares/auth.middleware.js";

const router = express.Router();

// routes for auth ...
router.post("/register",registerUser);
router.post("/login",loginUser);

// protected routes ......
router.post("/logout",verifyRefreshToken,logoutUser);
router.post("/refresh-token", verifyRefreshToken,refreshTokens);
router.patch("/profile", verifyAccessToken, updateProfile);
router.get("/me",verifyAccessToken,getCurrentUser);
router.patch("/change-password",verifyAccessToken, changePassword);

export default router;