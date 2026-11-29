import bcrypt from "bcrypt";
import ApiError from "../utils/apiError.js";
import ApiResponse from "../utils/apiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";
import { comparePassword } from "../utils/password.js";
import { generateAccessToken, generateRefreshToken } from "../utils/token.js";
import {
  createUser,
  findUserByEmail,
  findUserById,
  saveRefreshToken,
  rotateRefreshToken,
  clearRefreshToken
} from "../models/auth.model.js";


// controllers
const registerUser = asyncHandler(async (req, res) => {
  const { fullName, email, mobileNumber, bio, password } = req.body;

  if (!fullName || !email || !mobileNumber || !password) {
    throw new ApiError(400, "All required fields must be provided");
  }

  const normalizedEmail = email.trim().toLowerCase();

  const existingUser = await findUserByEmail(normalizedEmail);
  if (existingUser) {
    throw new ApiError(409, "Email is already registered");
  }

  const passwordHash = await bcrypt.hash(password, 10);

  const user = await createUser({
    fullName: fullName.trim(),
    email: normalizedEmail,
    mobileNumber: mobileNumber.trim(),
    bio: bio?.trim() || null,
    passwordHash,
  });

  const response = new ApiResponse(
    201,
    { user },
    "User registered successfully",
  );

  return res.status(response.statusCode).json(response);
});
const loginUser = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    throw new ApiError(400, "Email and password are required");
  }

  const user = await findUserByEmail(email.trim().toLowerCase());

  if (!user || !(await comparePassword(password, user.password_hash))) {
    throw new ApiError(401, "Invalid email or password");
  }

  const accessToken = generateAccessToken(user);
  const refreshToken = generateRefreshToken(user);

  await saveRefreshToken(user.id, refreshToken);

  const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
  };

  res.cookie("accessToken", accessToken, {
    ...cookieOptions,
    maxAge: 15 * 60 * 1000, // 15 minutes
  });

  res.cookie("refreshToken", refreshToken, {
    ...cookieOptions,
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  });

  const safeUser = {
    id: user.id,
    full_name: user.full_name,
    email: user.email,
    mobile_number: user.mobile_number,
    bio: user.bio,
  };

  return res
    .status(200)
    .json(new ApiResponse(200, { user: safeUser }, "Login successful"));
});
const logoutUser = asyncHandler(async (req, res) => {
  await clearRefreshToken(req.userId);

  const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
  };

  res.clearCookie("accessToken", cookieOptions);
  res.clearCookie("refreshToken", cookieOptions);

  return res
    .status(200)
    .json(new ApiResponse(200, null, "Logout successful"));
});
const refreshTokens = asyncHandler(async (req, res) => {
  const currentRefreshToken = req.cookies?.refreshToken;

  // The middleware also checks this, but the controller needs the token
  // to atomically replace its stored hash.
  if (!currentRefreshToken) {
    throw new ApiError(401, "Refresh token is missing");
  }

  const user = await findUserById(req.userId);

  if (!user) {
    throw new ApiError(401, "User not found");
  }

  const accessToken = generateAccessToken(user);
  const newRefreshToken = generateRefreshToken(user);

  const rotated = await rotateRefreshToken(
    user.id,
    currentRefreshToken,
    newRefreshToken,
  );

  if (!rotated) {
    throw new ApiError(401, "Refresh token is invalid or already used");
  }

  const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
  };

  res.cookie("accessToken", accessToken, {
    ...cookieOptions,
    maxAge: 15 * 60 * 1000,
  });

  res.cookie("refreshToken", newRefreshToken, {
    ...cookieOptions,
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  const safeUser = {
    id: user.id,
    full_name: user.full_name,
    email: user.email,
    mobile_number: user.mobile_number,
    bio: user.bio,
  };

  return res
    .status(200)
    .json(new ApiResponse(200, { user: safeUser }, "Tokens refreshed successfully"));
});

export { 
  registerUser,
  loginUser,
  logoutUser,
  refreshTokens
};
