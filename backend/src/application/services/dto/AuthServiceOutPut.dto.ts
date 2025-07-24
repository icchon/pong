export interface AuthServiceOutputDTO {
    provider: "google"; // | "github" | "42";
    identifier: string;
    nickname: string; // desplay name
    // avatarUrl: string | null;
}
    