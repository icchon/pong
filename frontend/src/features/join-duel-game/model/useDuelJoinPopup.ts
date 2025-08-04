import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";

type UseDuelJoinPopupReturn = {
    duelPopupType: "initial" | "random" | "custom";
    setDuelPopupType: (type: "initial" | "random" | "custom") => void;
    handleJoinMatch: () => void;
    handleCreateMatch: () => void;
};

export const useDuelJoinPopup = ({ onClose }: { onClose: () => void }): UseDuelJoinPopupReturn => {
    const [duelPopupType, setDuelPopupType] = useState<"initial" | "random" | "custom">("initial");
    const navigate = useNavigate();

    const handleJoinMatch = () => {
        console.log("Joining match...");
        // TODO: wsでのマッチ参加API呼び出し
        navigate("/duel");
        onClose();
    }

    const handleCreateMatch = () => {
        console.log("Creating match...");
        // TODO: wsでのマッチ作成API呼び出し
        navigate("/duel");
        onClose();
    }

    useEffect(() => {
        // 
        switch (duelPopupType) {
            case "random":
                const timerId = setTimeout(() => {
                    console.log("Match found! Navigating to /duel.");
                    navigate("/duel");
                    onClose();
                }, 3000);

                return () => {
                    console.log("Clearing matchmaking timer.");
                    clearTimeout(timerId);
                };
        }
    }, [duelPopupType, navigate, onClose]);

    return {
        duelPopupType,
        setDuelPopupType,
        handleJoinMatch,
        handleCreateMatch
    };
};