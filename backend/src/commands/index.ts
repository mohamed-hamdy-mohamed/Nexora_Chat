import { coin, help, roll } from "./builtin.js";
import { register } from "./registry.js";

[help, roll, coin].forEach((command) => register(command));
