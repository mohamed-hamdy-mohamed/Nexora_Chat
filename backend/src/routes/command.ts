import express from "express";
import isAuth from "../middleware/auth.middleware.js";
import { listAvailableCommands } from "../controller/command.controller.js";

const router = express.Router();

router.get("/", isAuth, listAvailableCommands);

export default router;
