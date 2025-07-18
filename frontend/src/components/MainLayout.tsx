import { useContext } from "react";
import { Outlet } from "react-router-dom";
import { AuthContext } from '../context';
import { FriendList } from "./FriendList"; // Import FriendList


const LeftSidebar = () => {
    return (
        <div className="left-sidebar">
            <h2>Left Sidebar</h2>
        </div>
    );
};

const RightSidebar = () => {
    const auth = useContext(AuthContext);

    // サンプルフレンドリスト
    const friends = ["いっちょん", "ゆった", "きたごうです", "oshuhei", "シュッ"];

    return (
        <div className="right-sidebar">
            <h2>Right Sidebar</h2>
            {auth?.isAuthenticated ? (
                <>
                    {/* TODO: ニックネームが設定されたらそれを表示する */}
                    <p>おす！ {auth.user?.nickname}!</p>
                    {/* TODO: フレンドリストをAPIから取得する処理を追加 */}
                    <FriendList title="Friends" friends={friends} />
                </>
            ) : (
                <p>ログインしてね</p>
            )}
        </div>
    );
};

export const MainLayout = () => {
    return (
        <div className = "flex">
            <aside className="bg-blue-200 w-64">
                <LeftSidebar />
            </aside>
            <main className="bg-pink-200 flex-1 p-4">
                <h1>Main Content Area</h1>
                <Outlet />
            </main>
            <aside className="bg-green-200 w-64">
                <RightSidebar />
            </aside>
        </div>
    )
}