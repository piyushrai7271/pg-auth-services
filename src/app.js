import express from "express";
import cookieParser from "cookie-parser";
import {errorMiddleware} from "./middlewares/error.middleware.js";
const app = express();


// middlewares .......
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());


import authRouter from "./routes/auth.routes.js";

app.use("/api/auth", authRouter);

// global error handler
app.use(errorMiddleware);

export default app;
