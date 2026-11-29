import express from "express";
import cookieParser from "cookie-parser";
const app = express();


// middlewares .......
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());


import authRouter from "./routes/auth.routes.js";

app.use("/api/auth", authRouter);

export default app;
