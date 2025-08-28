import { Popup } from "../../../shared/ui/Popup";
import { CustomMatchPopup } from "../../../shared/ui/CustomMatchPopup";

type DuelJoinPopupProps = {
	type: "initial" | "random" | "custom";
	onSetPopupType: (type: "initial" | "random" | "custom") => void;
	onJoinMatch: (matchId: string) => Promise<void>;
	onCreateMatch: () => Promise<void>;
	onClose: () => void;
	isLoading: boolean;
	error: string | null;
	resetError: () => void;
    // handleErrorDismiss: () => void;
};

export const DuelJoinPopup = ({
	type,
	onSetPopupType,
	onJoinMatch,
	onCreateMatch,
	onClose,
	isLoading,
	error,
	resetError,
    // handleErrorDismiss,
}: DuelJoinPopupProps) => {
	// エラーがある場合は、種別によらずエラーポップアップを優先的に表示する
	if (error) {
		return (
			<Popup
				title="エラー"
				message={error}
				onClose={resetError} // エラーをリセットして閉じる
				buttons={[{ label: "閉じる", onClick: resetError }]}
			/>
		);
	}

	switch (type) {
		case "initial":
			return (
				<Popup
					title="Duel"
					message="ランダムマッチかカスタムマッチを選択してください"
					onClose={onClose}
					buttons={[
						{
							label: "ランダムマッチ",
							onClick: () => onSetPopupType("random"),
							disabled: isLoading,
						},
						{
							label: "カスタムマッチ",
							onClick: () => onSetPopupType("custom"),
							disabled: isLoading,
						},
					]}
				/>
			);
		case "random":
			return (
				<Popup
					title="ランダムマッチ検索中..."
					message={
						isLoading
							? "サーバーと通信中..."
							: "マッチが見つかるまでお待ちください。"
					}
					onClose={onClose}
					buttons={[{ label: "キャンセル", onClick: onClose, disabled: isLoading }]}
				/>
			);
		case "custom":
			return (
				<CustomMatchPopup
					onClose={onClose}
					onJoin={onJoinMatch}
					onCreate={onCreateMatch}
					isLoading={isLoading}
				/>
			);
		default:
			return null;
	}
};
