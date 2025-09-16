import axios from 'axios';

export class VaultClient {
    private vaultAddr: string;
    private vaultToken: string;

    constructor() {
        this.vaultAddr = process.env.VAULT_ADDR || '';
        this.vaultToken = process.env.VAULT_TOKEN || '';
    }

    public async getSecret<T>(path: string, key: string): Promise<T | null> {
        try {
            const response = await axios.get(`${this.vaultAddr}/v1/${path}`, {
                headers: {
                    'X-Vault-Token': this.vaultToken,
                },
            });
            return response.data.data.data[key];
        } catch (error) {
            console.error(`Error fetching secret from Vault: ${error}`);
            return null;
        }
    }
}
