import { useCallback, useContext, useState } from "react";
import { AuthContext } from "../../../app";
import { updateNickname } from "./nicknameApi";

export function useNicknameChange() {
    const auth = useContext(AuthContext);
    const { authFetch, setUser, refreshMe } = auth;
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const saveNickname = useCallback(
        async (nickname: string, mfaToken: string): Promise<string> => {
            setError(null);
            setLoading(true);
            try {
                const newNickname = await updateNickname(authFetch, mfaToken, nickname);
                if (typeof setUser === "function") {
                    setUser((prev: { nickname?: string } | null ) => prev ? { ...prev, nickname: newNickname } : prev);
                } else if (typeof refreshMe === "function") {
                    await refreshMe();
                }
                return newNickname;
            } catch (e) {
                const msg = e instanceof Error ? e.message : String(e);
                setError(msg);
                throw e;
            } finally {
                setLoading(false);
            }
        },
        [authFetch, setUser, refreshMe]
    );
    return { saveNickname, loading, error};
}
