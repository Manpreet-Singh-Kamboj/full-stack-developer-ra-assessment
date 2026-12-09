import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import { env } from "./config/env";
import { errorHandler, notFound } from "./middleware/error.middleware";
import { routes } from "./routes";

export const app = express();

app.use(cors({ origin: env.CLIENT_URL, credentials: true }));
app.use(express.json());
app.use(cookieParser());

app.use(routes);

app.use(notFound);
app.use(errorHandler);

app.listen(env.PORT, () => {
    console.log(`Server running on http://localhost:${env.PORT}`);
});