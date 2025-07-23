import { useContext } from "react";
import { Outlet } from "react-router-dom";
import { AuthContext } from '../context';
import { FriendList } from "./organisms/FriendList.tsx"; // Import FriendList
import { UserProfile } from "./organisms/UserProfile"; // Import UserProfile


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
    // const friends = [{ name: "いっちょん" }, { name: "ゆった" }, { name: "きたごうです" }, { name: "oshuhei" }, { name: "シュッ" }];


    return (
        <div className="right-sidebar">
            <h2>Right Sidebar</h2>
            {auth?.user ? <UserProfile name={auth.user.nickname}/> : <p>Please log in</p>}
            {auth?.user ? <FriendList friends={auth.friends} /> : <p>Please log in to see your friends</p>}
        </div>
    );
};

export const MainLayout = () => {
    return (
        <div className = "flex">
            <aside className="bg-blue-200 flex-2 w-64">
                <LeftSidebar />
            </aside>
            <main className="bg-pink-200 flex-4">
                <p>Main Content Area</p>
                <Outlet />
            </main>
            <aside className="bg-green-200 flex-2 w-64">
                <RightSidebar />
            </aside>
        </div>
    )
}