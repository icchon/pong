import { useDuelJoinPopup } from "../model/useDuelJoinPopup";
import { DuelJoinPopup } from "./DuelJoinPopup";

type DuelJoinPopupFeatureProps = {
	onClose: () => void;
};

export const DuelJoinPopupFeature = ({ onClose }: DuelJoinPopupFeatureProps) => {
	const {
		duelPopupType,
		setDuelPopupType,
		handleJoinMatch,
		handleCreateMatch,
		isLoading,
		error,
		resetError,
        // handleErrorDismiss,
	} = useDuelJoinPopup({
			onClose,
		});

	return (
		<DuelJoinPopup
			type={duelPopupType}
			onSetPopupType={setDuelPopupType}
			onJoinMatch={handleJoinMatch}
			onCreateMatch={handleCreateMatch}
			onClose={onClose}
			isLoading={isLoading}
			error={error}
			resetError={resetError}
            // handleErrorDismiss={handleErrorDismiss}
		/>
	);
};
