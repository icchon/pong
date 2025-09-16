import axios from 'axios';
import * as fs from 'fs/promises';

export class VaultClient {
    private vaultAddr: string;
    private roleIdPath: string;
    private secretIdPath: string;
    private clientToken: string | null = null;
    private tokenExpiry: Date | null = null;

    constructor() {
        this.vaultAddr = process.env.VAULT_ADDR || '';
        this.roleIdPath = process.env.APPROLE_ROLE_ID_PATH || '';
        this.secretIdPath = process.env.APPROLE_SECRET_ID_PATH || '';
    }

    private async authenticate(): Promise<void> {
        // トークンが有効な場合は何もしない
        if (this.clientToken && this.tokenExpiry && this.tokenExpiry > new Date()) {
            return;
        }

        try {
            const roleId = await fs.readFile(this.roleIdPath, 'utf-8');
            const secretId = await fs.readFile(this.secretIdPath, 'utf-8');

            const response = await axios.post(`${this.vaultAddr}/v1/auth/approle/login`, {
                role_id: roleId.trim(),
                secret_id: secretId.trim(),
            });
            
            const { auth } = response.data;
            this.clientToken = auth.client_token;
            // 有効期限の5秒前に更新するように設定
            this.tokenExpiry = new Date(Date.now() + (auth.lease_duration - 5) * 1000);

            console.log('Successfully authenticated with Vault using AppRole.');
        } catch (error) {
            console.error('Vault AppRole authentication failed:', error);
            this.clientToken = null;
            this.tokenExpiry = null;
            throw new Error('Could not authenticate with Vault');
        }
    }

    public async getSecret<T>(path: string, key: string): Promise<T | null> {
        try {
            await this.authenticate(); // API呼び出しの前に必ず認証

            if (!this.clientToken) {
                throw new Error("Vault client token is not available.");
            }

            const response = await axios.get(`${this.vaultAddr}/v1/${path}`, {
                headers: {
                    'X-Vault-Token': this.clientToken,
                },
            });
            // KV-V2エンジンのレスポンス形式に合わせる
            return response.data.data.data[key];
        } catch (error) {
            console.error(`Error fetching secret from Vault: ${error}`);
            // エラー時にトークンをクリアして再認証を促す
            this.clientToken = null;
            this.tokenExpiry = null;
            return null;
        }
    }
}