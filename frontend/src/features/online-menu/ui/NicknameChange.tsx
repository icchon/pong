import { useEffect, useContext } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { NicknamePopup } from "./NicknamePopup";
import { useNicknameChange } from "../model/useNicknameChange";
import { AuthContext } from "../../../app";

type NicknameState = { mfaToken?: string; msg?: string };

export function NicknameChange() {
  const { state } = useLocation() as { state?: NicknameState };
  const mfaToken = state?.mfaToken;
  const infoMsg  = state?.msg;
  const navigate = useNavigate();
  const { saveNickname, loading, error } = useNicknameChange();
  const auth = useContext(AuthContext) as any;

  // mfaTokenが無ければ戻す（リロード直後など）
  useEffect(() => {
    if (!mfaToken) {
      navigate("/settings/security", { replace: true });
    }
  }, [mfaToken, navigate]);

  const handleClose = () => navigate("/settings/security");

  const handleSave = async (nickname: string) => {
    if (!mfaToken) return; // 念のため
    try {
      const newName = await saveNickname(nickname, mfaToken);
      
      navigate("/home", {
        replace: true,
        state: { toast: `ニックネームを「${newName}」に更新しました` },
      });
    } catch {
      // エラーはhook側が保持。必要ならここでトーストなど。
    }
  };

  return (
    <div className="p-6">
      {infoMsg && (
        <div className="text-sm text-[var(--primary)] orbitron-400 p-3 mb-4 bg-[var(--buttonHover)] rounded border border-[var(--secondary)]">
          {infoMsg}
        </div>
      )}

      {/* エラー表示（任意） */}
      {error && (
        <div className="text-sm text-red-500 mb-2">
          {error}
        </div>
      )}

      {/* ローディング中はPopup内のボタンを無効化など、必要に応じて制御 */}
      {mfaToken && (
        <NicknamePopup
          onClose={handleClose}
          onSave={handleSave}
        />
      )}
    </div>
  );
}

