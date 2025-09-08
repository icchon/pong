import { useContext } from "react";
import { Outlet } from "react-router-dom";
import { AuthContext } from "../../app/index";
import { FriendList } from "../friend-list/index"; // Import FriendList
import { UserProfile } from "../user-profile/index"; // Import UserProfile

const LeftSidebar = () => {
	return (
		<div className="left-sidebar">
			<h2>Left Sidebar</h2>
		</div>
	);
};

const RightSidebar = () => {
	const auth = useContext(AuthContext);

	return (
		<div className="right-sidebar">
			<h2>Right Sidebar</h2>
			{auth?.user ? <UserProfile name={auth.user.name} /> : <p>Please log in</p>}
			{auth?.user ? <FriendList friends={[]} /> : <p>Please log in to see your friends</p>}
		</div>
	);
};

export const Layout = () => {
	return (
		<div className="bg-[#0A0A18]">
            <div className="flex p-4">
                <aside className="flex-2 w-64">
                    <LeftSidebar />
                </aside>
                <main className="flex-4">
                    <Outlet />
                </main>
                <aside className="flex-2 w-64">
                    <RightSidebar />
                </aside>
            </div>
		</div>
	);
};
