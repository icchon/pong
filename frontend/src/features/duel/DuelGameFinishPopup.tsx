import { useNavigate } from "react-router-dom";
import { Popup } from "../../components/organisms/Popup";

export const DuelGameFinishPopup = () => {
    const navigate = useNavigate();

    return (
        <Popup 
            title="ゲーム終了"
            message="ゲームが終了しました。"
            onClose={() => {}}
            buttons={[
                {
                    label: "ホームに戻る",
                    onClick: () => navigate("/home")
                }
            ]}
        />
    );
};
