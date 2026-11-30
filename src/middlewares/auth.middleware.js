import jwt from "jsonwebtoken";
import { createHash } from "node:crypto";
import ApiError from "../utils/apiError.js";
import {asyncHandler} from "./error.middleware.js";
import { findUserRefreshTokenById } from "../models/auth.model.js";

const verifyRefreshToken = asyncHandler(async (req, res, next) => {
  const refreshToken = req.cookies?.refreshToken;

  if (!refreshToken) {
    throw new ApiError(401, "Refresh token is missing");
  }

  let decoded;
  try {
    decoded = jwt.verify(refreshToken, process.env.REFRESH_TOKEN_SECRET);
  } catch {
    throw new ApiError(401, "Refresh token is invalid or expired");
  }

  const storedUser = await findUserRefreshTokenById(decoded.id);

  if (!storedUser?.refresh_token) {
    throw new ApiError(401, "Refresh session not found");
  }

  const refreshTokenHash = createHash("sha256")
    .update(refreshToken)
    .digest("hex");

  if (refreshTokenHash !== storedUser.refresh_token) {
    throw new ApiError(401, "Refresh token does not match");
  }

  req.userId = storedUser.id;
  next();
});

const verifyAccessToken = asyncHandler(async (req, res, next) => {
  const accessToken = req.cookies?.accessToken;

  if (!accessToken) {
    throw new ApiError(401, "Access token is missing");
  }

  let decoded;
  try {
    decoded = jwt.verify(accessToken, process.env.ACCESS_TOKEN_SECRET);
  } catch {
    throw new ApiError(401, "Access token is invalid or expired");
  }

  if (!decoded || !decoded.id) {
    throw new ApiError(401, "Access token payload is invalid");
  }

  req.userId = decoded.id;
  next();
});

export { verifyRefreshToken,verifyAccessToken };
