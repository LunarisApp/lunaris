import { defineRailway } from "railway/iac";
import { lunarisProject } from "./stack.ts";

export default defineRailway(() => lunarisProject("unified"));
