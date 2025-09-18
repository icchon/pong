import { FastifyRequest, FastifyReply } from "fastify";

type JwtPayload = { userId: number };
type MfaJwt = {
	sub: string;
	purpose: string;
	exp: number;
	jti?: string;
};

export function requireMfa(
	purpose: string,
	opts?: {
		maxAge?: string;
		clockTolerance?: number;
	}
) {
	return async (req: FastifyRequest, rep: FastifyReply) => {
		const raw = req.headers["x-mfa-token"];
		if (!raw || typeof raw !== "string") {
			return rep.code(401).send({ error: "MFA required" });
		}
		try {
			const payload = req.server.jwt.verify(raw, {
				maxAge: opts?.maxAge ?? "5m",
				clockTolerance: opts?.clockTolerance ?? 5,
			}) as MfaJwt; 
			const user = req.user as JwtPayload | undefined;
			if ( !user?.userId ) {
				return rep.code(401).send({ error: "Unauthorized" });
			}

			if (Number(payload.sub) !== user.userId) {
				return rep.code(403).send({ error: "MFA token subject mismatch" });
			}
			if (payload.purpose !== purpose) {
				return rep.code(403).send({ error: "MFA token purpose mismatch" });
			}
		} catch (error) {
			return rep.code(401).send({ error: "Invalid or expired MFA token" });
		}
	};
}

// export function requireMfa(purpose: string) {
// 	return async (req: FastifyRequest, rep: FastifyReply) => {
// 		const raw = req.headers["x-mfa-token"];
// 		if (!raw || typeof raw !== "string") {
// 			return rep.code(401).send({ error: "MFA required" });
// 		}
// 		try {
// 			const payload = req.server.jwt.verify(raw) as { sub: number; purpose: string };
// 			const user = req.user as JwtPayload | undefined;

// 			if ( !user?.userId ) {
// 				return rep.code(401).send({ error: "Unauthorized" });
// 			}
// 			if ( payload.sub !== user.userId) {
// 				return rep.code(403).send({ error: "MFA token subject mismatch" });
// 			}
// 			if (payload.purpose !== purpose) {
// 				return rep.code(403).send({ error: "MFA token purpose mismatch" });
// 			}
// 		} catch (error) {
// 			return rep.code(401).send({ error: "Invalid or expired MFA token" });
// 		}
// 	};
// }