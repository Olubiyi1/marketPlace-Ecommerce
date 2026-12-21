import * as argon2 from "argon2";
import jwt from "jsonwebtoken";
import type { Role } from "../generated/prisma/enums.js";
import config from "../config/config.js";
import { createHash } from "node:crypto";

export interface UserPayload {
  sub: string;
  role: Role;
}

class Guards {
  static async hashPassword(password: string) {
    return await argon2.hash(password);
  }

  static async verifyPassword(hashPasswrod: string, password: string) {
    return await argon2.verify(hashPasswrod, password);
  }

  static createAccessToken(user: UserPayload): string {
    const token = jwt.sign(
      {
        sub: user.sub,
        role: user.role,
      },
      config.access_token_secret_key,
      { expiresIn: "15m" },
    );
    return token;
  }

  static verifyAccessToken(token: string): UserPayload {
    return jwt.verify(token, config.access_token_secret_key) as UserPayload;
  }

  static createRefreshToken(user: UserPayload) {
    const refreshToken = jwt.sign(
      {
        sub: user.sub,
        role: user.role,
      },
      config.refresh_token_secret_key,
      { expiresIn: "7d" },
    );

    const hashedRefreshToken = createHash("sha256")
      .update(refreshToken)
      .digest("hex");
    return { refreshToken, hashedRefreshToken };
  }

  static verifyRefreshToken(refreshToken: string): UserPayload {
    return jwt.verify(
      refreshToken,
      config.refresh_token_secret_key,
    ) as UserPayload;
  }
}
export default Guards;
