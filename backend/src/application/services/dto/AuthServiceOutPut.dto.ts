export interface AuthServiceOutputDTO {
    provider: "google"; // | "github" | "42";
    identifier: string;
    displayName: string; // display name
    credentials: string;
    // avatarUrl: string | null;
}
