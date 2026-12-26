import { z } from "zod";

import { name } from "./authSchemas.js";

export const updateNameSchema = z.object({ name }).strict();