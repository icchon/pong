import { useState, useContext, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../context';
import { NicknamePopup } from '../components/NicknamePopup';
import { MenuButton } from '../components/MenuButton';
import { Title } from '../components/Title';
import { Popup } from '../components/Popup';

const OnlineMain = () => {
    const auth = useContext(AuthContext);
    const navigate = useNavigate();
    const [showNicknamePopup, setShowNicknamePopup] = useState(false);
    const [showDuelPopup, setShowDuelPopup] = useState(false);
    const [showTournamentPopup, setShowTournamentPopup] = useState(false);

    // 認証されていない場合はホームにリダイレクト
    useEffect(() => {
        if (!auth?.isAuthenticated) {
            navigate('/');
        }
    }, [auth?.isAuthenticated, navigate]);

    useEffect(() => {
        if (auth?.isAuthenticated && (!auth.user || auth.user.nickname === '')) {
            setShowNicknamePopup(true);
        }
    }, [auth?.isAuthenticated, auth?.user]);

    const handleSaveNickname = (nickname: string) => {
        // TODO: ニックネームをバックエンドに保存する処理
        console.log('Saving nickname:', nickname);
        if (auth?.user) {
            auth.user.nickname = nickname; // 仮でAuthContextのuserオブジェクトを更新
        }
        setShowNicknamePopup(false);
    };



    const handleDuelClick = () => {
        setShowDuelPopup(true);
    };

    const handleCloseDuelPopup = () => {
        setShowDuelPopup(false);
    };

    const handleTournamentClick = () => {
        setShowTournamentPopup(true);
    };

    const handleCloseTournamentPopup = () => {
        setShowTournamentPopup(false);
    };

    return (
        <div className="flex flex-col justify-center items-center h-screen">
            <Title text="超越Pong"/>
            <div className="flex flex-col space-y-4 mt-8">
                <MenuButton text="1on1" onClick={handleDuelClick}/>
                <MenuButton text="トーナメント" onClick={handleTournamentClick}/>
            </div>

            {showNicknamePopup && (
                <NicknamePopup
                    onClose={() => setShowNicknamePopup(false)}
                    onSave={handleSaveNickname}
                />
            )}

            {showDuelPopup && (
                <Popup
                    title="1on1対戦"
                    message="ランダムマッチかカスタムマッチを選択してください"
                    onClose={handleCloseDuelPopup}
                    buttons={[
                        {
                            label: "ランダムマッチ", onClick: () => { navigate('/duel/'); }
                        },
                        {
                            label: "カスタムマッチ", onClick: () => { navigate('/duel/'); }
                        }
                    ]}
                />
            )}

            {showTournamentPopup && (
                <Popup
                    title="トーナメント"
                    message="トーナメントの詳細を選択してください"
                    onClose={handleCloseTournamentPopup}
                    buttons={[
                        {
                            label: "カスタムマッチ参加", onClick: () => { navigate('/tournament/'); }
                        },
                        {
                            label: "カスタムマッチ作成", onClick: () => { navigate('/tournament/'); }
                        }
                    ]}
                
                />
            )}
        </div>
    );
};

export default OnlineMain;
