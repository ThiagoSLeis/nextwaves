import { AppError } from "../utils/appError.js";

/**
 * validate({ body, params, query })
 * Cada parte é opcional. Os dados validados e normalizados ficam em
 * req.valid.body, req.valid.params e req.valid.query.
 * (Não reatribuímos req.query: no Express 5 ele é somente leitura.)
 */
export function validate(schemas) {
  return (req, res, next) => {
    const valid = {};
    const details = [];

    for (const part of ["params", "query", "body"]) {
      const schema = schemas[part];
      if (!schema) continue;

      const result = schema.safeParse(req[part] ?? {});

      if (result.success) {
        valid[part] = result.data;
      } else {
        details.push(
          ...result.error.issues.map((issue) => ({
            field: issue.path.join("."),
            message: issue.message,
          }))
        );
      }
    }

    if (details.length > 0) {
      return next(
        new AppError(400, "VALIDATION_ERROR", "Verifique os dados enviados.", details)
      );
    }

    req.valid = valid;
    next();
  };
}