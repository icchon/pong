import { type AuthContextType } from "../../../app";

export async function updateNickname(
    authFetch: AuthContextType["authFetch"],
    mfaToken: string,
    nickname: string
): Promise<string> {
    const value = nickname.trim();
    if (!value) {
        throw new Error("ニックネームを入力してください。");
    }

    const res = await authFetch("/api/users/me/nickname", {
        method: "PATCH",
        headers: {
            "Content-Type": "application/json",
            "X-MFA-Token": mfaToken,
        },
        body: JSON.stringify({ nickname: value }),
    });
    if (!res.ok) {
        const msg = await res.text().catch(() => "");
        throw new Error(msg || `ニックネーム更新に失敗しました（${res.status}）`);
    }
    // サーバーが { ok: true, nickname: "newName" }
    const json = await res.json().catch(() => ({}));
    if (!json?.nickname) {
        throw new Error("更新は成功しましたが、ニックネームを取得できませんでした。");
    }
    return json.nickname as string;
}