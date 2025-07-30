import { OAuth2Client } from "google-auth-library";
import { IAuthProvider, AuthProviderPayloadDTO } from "./IAuthProvider";
// import { AuthServiceOutputDTO } from "../../application/services/dto/AuthServiceOutPut.dto";


const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID;

export class GoogleAuthProvider implements IAuthProvider {
    private client: OAuth2Client;

    constructor() {
        this.client = new OAuth2Client(GOOGLE_CLIENT_ID);
    }

    async verify(token: string): Promise<AuthProviderPayloadDTO | null> {
        const ticket = await this.client.verifyIdToken({
            idToken: token,
            audience: GOOGLE_CLIENT_ID,
        });

        const payload = ticket.getPayload();
        if (!payload) {
            return null;
        }

        console.log("Google Payload:", payload);

        return {
            provider: "google",
            identifier: payload.sub || "",
            displayName: payload.name || "",
            // avatarUrl: payload.picture || null,
        };
    }
}
