import { Router, type Request, type Response, type NextFunction } from "express";
import { z } from "zod";
import { rateLimit } from "../middleware/rateLimit.js";
import { validate } from "../middleware/validate.js";
import { getEmailStatus } from "../services/auth/emailStatus.js";

const router = Router();

const emailStatusBody = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address").max(320),
});

/*
  No sign in is required, the visitor is signed out. The login limiter
  then keys by IP address, which is why trust proxy is set in server.ts.
*/
router.post(
  "/email-status",
  rateLimit("login"),
  validate({ body: emailStatusBody }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { email } = req.body as z.infer<typeof emailStatusBody>;
      res.json(await getEmailStatus(email));
    } catch (err) {
      next(err);
    }
  }
);

export default router;
