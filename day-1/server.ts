import express, { type Request, type Response } from "express";
import rateLimit from "express-rate-limit";

const app = express();

function generateOTP(): number {
  return Math.floor(100000 + Math.random() * 900000); // Generate a 6-digit OTP
}

// Rate Limiter Middleware
const windowMs = 10 * 1000; // 10 seconds
const limit = 1; // 1 request allowed in window

const otpLimiter = rateLimit({
  identifier: (req: Request) => req.ip ?? "anonymous",
  windowMs,
  max: limit,
  message: {
    success: false,
    message: `Too many requests. Please try again after 10 seconds`,
  },
  standardHeaders: true, // adds RateLimit-* headers
  legacyHeaders: false, // don't send legacy headers
});

app.get("/otp", otpLimiter, (req: Request, res: Response) => {
  const otp = generateOTP();

  return res.json({
    success: true,
    otp,
    message: "OTP generated successfully",
  });
});

app.listen(3000, () => {
  console.log("Server running at http://localhost:3000/otp");
});
