import { useCallback, useContext, useState } from "react";
import { AuthContext } from "../../../app";
import { updateNickname } from "./nicknameApi";
import { useUser } from "../../../app/model/UserContext";

export function useNicknameChange() {
	const { authFetch } = useContext(AuthContext);
	const { setUser, refetchUser } = useUser();
	const [isLoading, setIsLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);

	/**
	 * ニックネームを更新し、UserContextの状態を更新する関数
	 * @param nickname 新しいニックネーム
	 * @param mfaToken MFAトークン（必要な場合）
	 */
	const changeNickname = useCallback(
		async (name: string, mfaToken: string): Promise<void> => {
			setError(null);
			setIsLoading(true);
			try {
				// APIを呼び出してバックエンドのニックネームを更新
				await updateNickname(authFetch, mfaToken, name);

                // UserContextのユーザー情報を更新
                await refetchUser();
			} catch (e) {
				const errorMessage = e instanceof Error ? e.message : String(e);
				setError(errorMessage);
				throw e;
			} finally {
				setIsLoading(false);
			}
		},
		[authFetch, setUser, refetchUser]
	);

	return { changeNickname, isLoading, error };
}