import { OAuth2Client } from "google-auth-library";
import { IAuthProvider, AuthProviderPayloadDTO } from "./IAuthProvider";
import logger from "../logging/logging";
import { VaultClient } from "../vault/VaultClient"; // Vaultクライアントをインポート

export class GoogleAuthProvider implements IAuthProvider {
    private client: OAuth2Client | null = null;
    private clientId: string | null = null;

    constructor(private vaultClient: VaultClient) {} // VaultClientを注入

    private async initialize(): Promise<void> {
        if (!this.client) {
            this.clientId = await this.vaultClient.getSecret<string>('secret/data/transcendence', 'google_client_id');
            if (!this.clientId) {
                throw new Error("Google Client ID not found in Vault");
            }
            this.client = new OAuth2Client(this.clientId);
        }
    }

    async verify(token: string): Promise<AuthProviderPayloadDTO | null> {
        await this.initialize();
        if (!this.client || !this.clientId) {
            throw new Error("GoogleAuthProvider not initialized");
        }

        logger.debug("Using Google Client ID:", this.clientId);

        const ticket = await this.client.verifyIdToken({
            idToken: token,
            audience: this.clientId,
        });

        const payload = ticket.getPayload();
        if (!payload) {
            return null;
        }

        logger.debug("Google Payload:", payload);

        return {
            provider: "google",
            identifier: payload.sub || "",
            displayName: payload.name || "",
        };
    }
}
